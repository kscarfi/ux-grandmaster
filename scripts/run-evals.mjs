#!/usr/bin/env node
// Runs the eval suite on a clean copy of the plugin (what git would publish) and
// prints one line per case. Results: results/<edition>.json (not committed).
// The copy stays in the system's temporary folder; its path is printed.
//
// Usage: node scripts/run-evals.mjs [--edition full|no-hook|directory] [--case <glob>] [--tag <tag>]
//          [--model claude-haiku-5-5] [--judge-model claude-sonnet-5-6] [--runs 3] [-j 4]
//          [--max-cost-usd 20] [--threshold 0.8] [--baseline] [--keep-temp] [--out <file.json>]
//
//   full       the plugin as Claude Code installs it
//   no-hook    the same plugin without its session note: what an agent does when it
//              only sees the skill names and descriptions
//   directory  the Claude directory edition (no hook, no helper scripts)
//   --baseline also runs every case without the plugin (twice the cost)
//   --keep-temp keeps each run's folder; the results name its trace.jsonl
//
// These runs call real models with your Claude login or ANTHROPIC_API_KEY.

import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const { values: opt } = parseArgs({
  options: {
    edition: { type: "string", default: "full" },
    case: { type: "string" },
    tag: { type: "string" },
    model: { type: "string", default: "claude-haiku-5-5" },
    "judge-model": { type: "string", default: "claude-sonnet-5-6" },
    runs: { type: "string", default: "3" },
    concurrency: { type: "string", short: "j", default: "4" },
    "max-cost-usd": { type: "string", default: "20" },
    threshold: { type: "string", default: "0.8" },
    baseline: { type: "boolean", default: false },
    "keep-temp": { type: "boolean", default: false },
    out: { type: "string" },
  },
});
if (!["full", "no-hook", "directory"].includes(opt.edition)) {
  console.error("--edition must be full, no-hook or directory");
  process.exit(2);
}
const must = (r, what) => {
  if (r.status !== 0) {
    console.error(`${what} failed:\n${r.stdout ?? ""}${r.stderr ?? ""}`);
    process.exit(2);
  }
  return r;
};

const work = mkdtempSync(join(tmpdir(), "uxg-evals-"));
const stage = join(work, "plugin");
mkdirSync(stage);
const files = must(spawnSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: ROOT, encoding: "utf8" }), "git ls-files");
for (const f of files.stdout.split("\0").filter(Boolean)) {
  try {
    cpSync(join(ROOT, f), join(stage, f), { recursive: true });
  } catch {
    // Deleted but still tracked.
  }
}
const manifestFile = join(stage, ".claude-plugin", "plugin.json");
if (opt.edition === "no-hook") {
  // The hook file is only loaded because the manifest names it.
  const { hooks, ...rest } = JSON.parse(readFileSync(manifestFile, "utf8"));
  writeFileSync(manifestFile, JSON.stringify(rest, null, 2));
}
let target = stage;
if (opt.edition === "directory") {
  must(spawnSync("node", [join(stage, "scripts", "build-submission.mjs"), "claude-directory"], { cwd: stage, encoding: "utf8" }), "The directory build");
  target = join(stage, "dist", "claude-directory");
  cpSync(join(stage, "evals"), join(target, "evals"), { recursive: true });
} else {
  must(spawnSync("node", [join(stage, "scripts", "prepare-eval-harness.mjs")], { cwd: stage, encoding: "utf8" }), "The Figma harness");
}

const out = resolve(opt.out ?? join(ROOT, "results", `${opt.edition}.json`));
mkdirSync(dirname(out), { recursive: true });
const args = ["plugin", "eval", target, "--scaffold", "--allow-tools", "Write", "Edit", "Bash", "WebSearch", "WebFetch", "--trust-plugin", "--no-publish"];
args.push("--ablation", opt.baseline ? "with-without" : "none", "--model", opt.model, "--judge-model", opt["judge-model"]);
args.push("--runs", opt.runs, "-j", opt.concurrency, "--max-cost-usd", opt["max-cost-usd"], "--threshold", opt.threshold, "--json", out);
if (opt.case) args.push("--case", opt.case);
if (opt.tag) args.push("--tag", opt.tag);
if (opt["keep-temp"]) args.push("--keep-temp");
const started = Date.now();
const run = spawnSync("claude", args, { cwd: work, stdio: ["ignore", "pipe", "inherit"], encoding: "utf8", maxBuffer: 1 << 28 });

let result;
try {
  // A file from an earlier run is not a result of this one.
  if (statSync(out).mtimeMs < started - 2000) throw new Error("old file");
  result = JSON.parse(readFileSync(out, "utf8"));
} catch {
  console.error(`No result file. ${run.stdout?.slice(-2000) ?? ""}`);
  process.exit(run.status || 2);
}
console.log(`${opt.edition}, ${opt.model}, judge ${opt["judge-model"]}, Claude Code ${result.claudeVersion}: $${result.costUsd.toFixed(2)}, ${Math.round(result.durationSeconds / 60)} min${result.partial ? ", PARTIAL" : ""}`);
for (const c of result.cases) {
  const runs = c.arms.with ?? [];
  const failed = {};
  for (const r of runs) for (const g of r.graders ?? []) if (!g.passed) failed[g.name] = (failed[g.name] ?? 0) + 1;
  const errors = runs.filter((r) => r.error).length;
  const mean = (arm) => (arm?.length ? (arm.reduce((n, r) => n + (r.score ?? 0), 0) / arm.length).toFixed(2) : "");
  const notes = Object.entries(failed).map(([k, n]) => `${k} ${n}/${runs.length}`);
  if (errors) notes.push(`${errors} run(s) stopped with an error`);
  console.log(`${mean(runs).padEnd(5)}${opt.baseline ? mean(c.arms.without).padEnd(6) : ""}${c.name}${notes.length ? `   failed: ${notes.join(", ")}` : ""}`);
}
console.log(`Plugin copy used for this run: ${work}`);
process.exit(run.status ?? 2);
