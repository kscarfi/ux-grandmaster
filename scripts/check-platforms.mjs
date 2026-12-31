#!/usr/bin/env node
// Runs the checks that directories and marketplaces run on submission, on a clean
// copy of what a commit would contain (tracked and new files, minus ignored ones).
// Every check that could not run is reported as skipped, never as passed, and listed
// again at the end.
//
//   1. Agent Plugins 1.0.0 root manifest: the closed field list the awesome-copilot
//      intake checks.
//   2. vally lint (@microsoft/vally, the linter the awesome-copilot intake runs):
//      Agent Skills spec compliance and file references inside each skill folder.
//      Runs when the development tools are installed (npm run setup:dev).
//   3. claude plugin validate --strict on the full plugin, and
//      --profile directory --strict on the Claude directory edition, after
//      the build has checked its file and text rules.
//
// With --full, also what npm run check needs to be complete:
//
//   4. gitleaks on the files and on the history.
//   5. The browser runtime: without it npm test skips the browser tests.
//
// Usage: node scripts/check-platforms.mjs [--full] [--require-all]   (--require-all: a skipped check fails)

import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadVally } from "../dev/tools.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const results = [];
const record = (name, status, detail = "") => results.push({ name, status, detail });
const walk = (d) =>
  readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));

// Clean copy: exactly the files git would publish, so stray local files
// (.DS_Store, launch notes, build output) never hide or cause a finding.
const work = mkdtempSync(join(tmpdir(), "uxg-platforms-"));
const stage = join(work, "plugin");
mkdirSync(stage);
const ls = spawnSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: ROOT, encoding: "utf8" });
if (ls.status !== 0) {
  console.error("git ls-files failed: run this inside the repository.");
  process.exit(2);
}
for (const f of ls.stdout.split("\0").filter(Boolean)) {
  try {
    cpSync(join(ROOT, f), join(stage, f), { recursive: true });
  } catch {
    // A deleted but still tracked file: not part of the next commit.
  }
}

// 1. Agent Plugins 1.0.0 root manifest
{
  const ALLOWED = new Set(["$schema", "name", "version", "description", "author", "homepage", "repository", "license", "keywords", "extensions"]);
  const m = JSON.parse(readFileSync(join(stage, "plugin.json"), "utf8"));
  const issues = [];
  if (m.$schema !== "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json") issues.push("$schema is not Agent Plugins 1.0.0");
  for (const k of Object.keys(m)) if (!ALLOWED.has(k)) issues.push(`field "${k}" is not part of Agent Plugins 1.0.0`);
  for (const k of ["name", "version", "description"]) if (typeof m[k] !== "string" || !m[k].trim()) issues.push(`"${k}" must be a non-empty string`);
  for (const k of Object.keys(m.author ?? {})) if (!["name", "email", "url"].includes(k)) issues.push(`field "author.${k}" is not allowed`);
  const pkg = JSON.parse(readFileSync(join(stage, "package.json"), "utf8"));
  if (m.version !== pkg.version) issues.push(`version ${m.version} does not match package.json ${pkg.version}`);
  record("Agent Plugins 1.0.0 manifest", issues.length ? "fail" : "pass", issues.join("; "));
}

// 2. vally lint
{
  // Development tools live in dev/, so nobody who installs the plugin downloads them.
  const vally = await loadVally();
  if (!vally) record("vally lint (awesome-copilot)", "skipped", "@microsoft/vally is not installed; run npm run setup:dev");
  if (vally) {
    const result = await vally.runLint({ rootPath: stage });
    let out = "";
    const { Writable } = await import("node:stream");
    const stream = new Writable({ write(c, _e, cb) { out += c.toString(); cb(); } });
    await new vally.LintConsoleReporter({ verbose: false, stream }).report(result);
    const failed = out.split("\n").filter((l) => l.includes("✗") || l.startsWith("❌")).join("\n");
    record("vally lint (awesome-copilot)", result.passed ? "pass" : "fail", failed);
  }
}

// 3. Claude Code validator, full plugin and directory edition
const claude = spawnSync("claude", ["--version"], { encoding: "utf8" });
if (claude.status !== 0) {
  record("claude plugin validate --strict", "skipped", "Claude Code is not installed");
  record("Claude directory edition", "skipped", "Claude Code is not installed");
} else {
  const full = spawnSync("claude", ["plugin", "validate", "--strict", stage], { encoding: "utf8" });
  record("claude plugin validate --strict", full.status === 0 ? "pass" : "fail", full.status === 0 ? "" : full.stdout + full.stderr);

  const build = spawnSync("node", [join(stage, "scripts", "build-submission.mjs"), "claude-directory"], { cwd: stage, encoding: "utf8" });
  if (build.status !== 0) {
    record("Claude directory edition", "fail", build.stdout + build.stderr);
  } else {
    const dir = join(stage, "dist", "claude-directory");
    const v = spawnSync("claude", ["plugin", "validate", "--profile", "directory", "--strict", dir], { encoding: "utf8" });
    // Portal rules for organizations that are not Verified, which the CLI does not
    // check: only text and image files, nothing in .claude-plugin/ but the manifest
    // (1.2.0 was refused for .claude-plugin/commands/ on 2026-12-07), and files
    // only where Claude Code or the listing reads them.
    const files = walk(dir).map((f) => f.slice(dir.length + 1));
    const rules = [];
    for (const f of files) {
      if (f.startsWith(".claude-plugin/") && f !== ".claude-plugin/plugin.json") rules.push(`${f}: only plugin.json may be in .claude-plugin/`);
      if (!/\.(md|txt|json|ya?ml|png|jpe?g|gif|webp|ico)$/i.test(f) && f !== "LICENSE") rules.push(`${f}: file type not accepted from organizations that are not Verified`);
      if (!/^(\.claude-plugin|skills|agents|commands|assets)\//.test(f) && !["README.md", "LICENSE"].includes(f)) rules.push(`${f}: not in a folder Claude Code or the listing reads`);
    }
    const ok = v.status === 0 && rules.length === 0;
    record("Claude directory edition", ok ? "pass" : "fail", ok ? "" : [...rules, v.status === 0 ? "" : v.stdout + v.stderr].join("\n"));
  }
}

if (process.argv.includes("--full")) {
  // 4. Secrets
  if (spawnSync("gitleaks", ["version"]).status !== 0) {
    record("Secret scan (gitleaks)", "skipped", "gitleaks is not installed");
  } else {
    const scans = ["dir", "git"].map((kind) => spawnSync("gitleaks", [kind, ".", "--no-banner"], { cwd: ROOT, encoding: "utf8" }));
    const found = scans.filter((s) => s.status !== 0);
    record("Secret scan (gitleaks)", found.length ? "fail" : "pass", found.map((s) => s.stdout + s.stderr).join("\n"));
  }
  // 5. Browser tests
  const ready = spawnSync(process.execPath, [join(ROOT, "scripts", "uxg.mjs"), "setup", "--check"], { encoding: "utf8" }).status === 0;
  record("Browser tests in npm test", ready ? "pass" : "skipped", ready ? "" : "the browser runtime is not ready, so npm test left them out; run node scripts/uxg.mjs setup");
}

rmSync(work, { recursive: true, force: true });

const mark = { pass: "pass   ", fail: "FAIL   ", skipped: "skipped" };
for (const r of results) {
  console.log(`${mark[r.status]}  ${r.name}${r.detail ? `\n         ${r.detail.trim().split("\n").join("\n         ")}` : ""}`);
}
// In CI and before a release every tool is there, so a skipped check means the setup broke.
const strict = process.argv.includes("--require-all");
const skipped = results.filter((r) => r.status === "skipped");
if (skipped.length) {
  const line = "=".repeat(72);
  console.error(
    [
      "",
      line,
      `NOT CHECKED: ${skipped.length} of ${results.length} checks could not run here.`,
      ...skipped.map((r) => `  - ${r.name}: ${r.detail}`),
      strict ? "This fails, because --require-all is set." : "The rest passing says nothing about them. npm run check:release needs all of them.",
      line,
    ].join("\n"),
  );
}
if (strict) console.log("Not part of this check, because it costs money: the release gate, node scripts/run-evals.mjs --compare <last released commit>.");
process.exit(results.some((r) => r.status === "fail" || (strict && r.status === "skipped")) ? 1 : 0);
