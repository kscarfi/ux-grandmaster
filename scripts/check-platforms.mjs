#!/usr/bin/env node
// Runs the checks that directories and marketplaces run on submission, on a clean
// copy of what a commit would contain (tracked and new files, minus ignored ones).
// Every check that could not run is reported as skipped, never as passed.
//
//   1. Agent Plugins 1.0.0 root manifest: the closed field list the awesome-copilot
//      intake checks.
//   2. vally lint (@microsoft/vally, the linter the awesome-copilot intake runs):
//      Agent Skills spec compliance and file references inside each skill folder.
//      Runs when the package is installed (npm install).
//   3. claude plugin validate --strict on the full plugin, and
//      --profile directory --strict on the Claude directory edition.
//
// Usage: node scripts/check-platforms.mjs

import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const results = [];
const record = (name, status, detail = "") => results.push({ name, status, detail });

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
  let vally;
  try {
    vally = await import("@microsoft/vally");
  } catch {
    record("vally lint (awesome-copilot)", "skipped", "@microsoft/vally is not installed; run npm install");
  }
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
    record("Claude directory edition", v.status === 0 ? "pass" : "fail", v.status === 0 ? "" : v.stdout + v.stderr);
  }
}

rmSync(work, { recursive: true, force: true });

const mark = { pass: "pass   ", fail: "FAIL   ", skipped: "skipped" };
for (const r of results) {
  console.log(`${mark[r.status]}  ${r.name}${r.detail ? `\n         ${r.detail.trim().split("\n").join("\n         ")}` : ""}`);
}
process.exit(results.some((r) => r.status === "fail") ? 1 : 0);
