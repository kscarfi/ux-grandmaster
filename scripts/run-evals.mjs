#!/usr/bin/env node
// Runs the eval suite on a clean copy of the plugin (what git would publish) and
// prints one line per case. Results: results/<edition>.json, and next to it
// <edition>.meta.json with the commit, models and versions that were measured (not
// committed). The copy stays in the system's temporary folder; its path is printed.
//
// Usage: node scripts/run-evals.mjs [--edition full|no-hook|directory] [--case <glob>|<name,name>] [--tag <tag>]
//          [--model claude-haiku-5-5] [--judge-model claude-sonnet-5-6] [--runs 3] [-j 4]
//          [--max-cost-usd 20] [--threshold 0.8] [--baseline] [--keep-temp] [--out <file.json>]
//          [--ref <git ref>] [--allow-dirty] [--dry-run]
//        node scripts/run-evals.mjs --compare <git ref> [--extra-runs 7] [--max-total-cost-usd 60]
//          [the options above]
//        node scripts/run-evals.mjs --from <folder> | --from <reference.json> <current.json>
//
//   full       the plugin as Claude Code installs it
//   no-hook    the same plugin without its session note: what an agent does when it
//              only sees the skill names and descriptions
//   directory  the Claude directory edition (no hook, no helper scripts)
//   --baseline also runs every case without the plugin (twice the cost)
//   --keep-temp keeps each run's folder; the results name its trace.jsonl
//   --ref      measures the plugin of that commit with the evals of this tree
//   --allow-dirty measures uncommitted changes too, and says so in the record
//   --dry-run  prepares the copies, prints the commands and the cases, spends nothing
//
// The release gate:
//   --compare  runs that commit and this one on the same cases, --runs times each. Cases in
//              which this version is lower get --extra-runs more runs on both sides, and runs
//              that stopped with an error are repeated: at most 3 rounds after the first.
//              Writes results/compare-<ref>-<commit>/ with the result files and comparison.md.
//   --max-total-cost-usd  the limit for the whole comparison: both versions, all rounds.
//              Checked before each call, and a call gets no more than what is left. Runs that
//              are under way when a limit is hit still finish, so the bill can be a little higher.
//              Without it, --max-cost-usd is the limit for the whole (default 60).
//   --from     decides again from saved files, without a model call. A side can be
//              several files, separated by commas; a folder holds reference*.json and
//              current*.json.
//   Exit codes: 0 no clear drop, 1 BLOCK, 2 broken or unfinished. An unfinished comparison
//   prints the commands that complete it.
//
// These runs call real models with your Claude login or ANTHROPIC_API_KEY.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { RULES, casesForExtraRuns, compareSides, firstRuns, graderShares, mergeSide, missingCalls, missingInWords, plural, renderComparison, triggerShares } from "./lib/eval-gate.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
// What a score depends on. Uncommitted changes here would make the commit in the record wrong.
const PLUGIN = ["skills", "agents", "commands", "hooks", "scripts", ".claude-plugin"];
const MEASURED = [...PLUGIN, "evals"];
// With --ref the plugin comes from the commit, so only the evals and their harness come from this tree.
const MEASURED_WITH_REF = ["evals", "scripts/prepare-eval-harness.mjs"];
// Rounds after the first: the extra runs of lower cases, then what errors left open.
const FOLLOW_UPS = 3;

const fail = (message) => {
  console.error(message);
  process.exit(2);
};
const must = (r, what) => {
  if (r.status !== 0) fail(`${what} failed:\n${r.error?.message ?? ""}${r.stdout ?? ""}${r.stderr ?? ""}`);
  return r;
};
const git = (args, what) => must(spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 }), what ?? `git ${args[0]}`).stdout;
const node = (args, options, what) => must(spawnSync(process.execPath, args, { encoding: "utf8", ...options }), what);
const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const metaFile = (file) => file.replace(/\.json$/, "") + ".meta.json";
const day = (iso) => iso.slice(0, 10);
const usd = (n) => `$${n.toFixed(2)}`;
const quoted = (args) => args.map((a) => (/^[\w@%+=:,./-]+$/.test(a) ? a : `'${a.replaceAll("'", `'\\''`)}'`)).join(" ");

let opt;
let positionals;
try {
  ({ values: opt, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      edition: { type: "string", default: "full" },
      case: { type: "string" },
      tag: { type: "string" },
      model: { type: "string", default: "claude-haiku-5-5" },
      "judge-model": { type: "string", default: "claude-sonnet-5-6" },
      runs: { type: "string", default: String(RULES.first) },
      concurrency: { type: "string", short: "j", default: "4" },
      "max-cost-usd": { type: "string" },
      "max-total-cost-usd": { type: "string" },
      threshold: { type: "string", default: "0.8" },
      baseline: { type: "boolean", default: false },
      "keep-temp": { type: "boolean", default: false },
      out: { type: "string" },
      ref: { type: "string" },
      compare: { type: "string" },
      "extra-runs": { type: "string" },
      from: { type: "boolean", default: false },
      "allow-dirty": { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
    },
  }));
} catch (err) {
  fail(err.message);
}
if (!["full", "no-hook", "directory"].includes(opt.edition)) fail("--edition must be full, no-hook or directory");
if (positionals.length && !opt.from) fail(`Unexpected argument: ${positionals[0]}`);
if ([opt.ref, opt.compare, opt.from].filter(Boolean).length > 1) fail("Use one of --ref, --compare and --from.");
if (opt.compare && opt.baseline) fail("--compare runs the plugin arm only; leave out --baseline.");
for (const [name, least] of [["runs", 1], ["extra-runs", 0]]) {
  if (opt[name] !== undefined && (!/^\d+$/.test(opt[name]) || Number(opt[name]) < least)) fail(`--${name} must be a whole number, ${least} or more.`);
}
for (const name of ["max-cost-usd", "max-total-cost-usd"]) if (opt[name] !== undefined && !(Number(opt[name]) > 0)) fail(`--${name} must be a number above 0.`);
if (opt["max-total-cost-usd"] && !opt.compare) fail("--max-total-cost-usd is the limit of a whole --compare. For one run, use --max-cost-usd.");
// The 1.3.0 suite had 59 cases: 3 runs of each cost $10.6 on one side (2026-12-31). It has
// 84 cases now, and what those cost is not measured yet. A comparison is two sides, plus extra runs.
const maxCost = Number(opt["max-cost-usd"] ?? opt["max-total-cost-usd"] ?? (opt.compare ? 60 : 20));
const maxTotal = Number(opt["max-total-cost-usd"] ?? maxCost);

if (opt.from) process.exit(decideFromFiles(positionals));
if (opt.compare) process.exit(compare());
process.exit(measureOnce());

// ---------------------------------------------------------------------------
// One version

function measureOnce() {
  const source = opt.ref ? fromRef(opt.ref) : fromTree();
  const copy = prepare(source);
  const out = resolve(opt.out ?? join(ROOT, "results", `${opt.edition}${opt.ref ? `-${source.commit.slice(0, 7)}` : ""}.json`));
  if (opt["dry-run"]) {
    describe(copy, command(copy, { runs: opt.runs, out, budget: maxCost }));
    return 0;
  }
  const { result, meta, status } = measure(copy, { runs: opt.runs, out, budget: maxCost });
  if (!result) return 2;
  report(result, meta);
  console.log(`Plugin copy used for this run: ${copy.work}`);
  return status;
}

function dirtyFiles(paths) {
  return git(["status", "--porcelain", "--untracked-files=all", "--", ...paths]).split("\n").filter(Boolean).map((l) => l.slice(3));
}

function evalsIn(files) {
  return files.filter((f) => f.startsWith("evals/"));
}

function checkClean(paths) {
  const dirty = dirtyFiles(paths);
  if (!dirty.length || opt["allow-dirty"]) return dirty;
  const list = `${dirty.slice(0, 10).map((f) => `- ${f}`).join("\n")}${dirty.length > 10 ? `\n- and ${dirty.length - 10} more` : ""}`;
  const message = `Uncommitted changes in what is measured:\n${list}\nCommit them, or pass --allow-dirty to measure them and mark the result.`;
  if (!opt["dry-run"]) fail(message);
  console.log(`${message}\nA real run would stop here.\n`);
  return dirty;
}

/** This working tree: its commit, and what git would publish from it. */
function fromTree() {
  const dirty = checkClean(MEASURED);
  return { commit: git(["rev-parse", "HEAD"]).trim(), ref: null, dirty };
}

/** The plugin of another commit. */
function fromRef(ref, evalsDirty = null) {
  const found = spawnSync("git", ["rev-parse", "--verify", "--quiet", "--end-of-options", `${ref}^{commit}`], { cwd: ROOT, encoding: "utf8" });
  if (found.status !== 0) fail(`No commit found for ${ref}. In a shallow clone, fetch it first.`);
  return { commit: found.stdout.trim(), ref, dirty: [], evalsDirty: evalsDirty ?? checkClean(MEASURED_WITH_REF) };
}

function copyTree(paths, to) {
  for (const f of git(["ls-files", "-co", "--exclude-standard", "-z", "--", ...paths]).split("\0").filter(Boolean)) {
    try {
      cpSync(join(ROOT, f), join(to, f), { recursive: true });
    } catch {
      // Deleted but still tracked.
    }
  }
}

/** A copy of the plugin in the temporary folder, with today's evals, in the chosen edition. */
function prepare(source) {
  const work = mkdtempSync(join(tmpdir(), "uxg-evals-"));
  const stage = join(work, "plugin");
  mkdirSync(stage);
  if (source.ref) {
    const archive = join(work, "ref.tar");
    git(["archive", "--format=tar", "-o", archive, source.commit]);
    must(spawnSync("tar", ["-xf", join("..", "ref.tar")], { cwd: stage, encoding: "utf8" }), "Unpacking the commit");
    rmSync(archive);
    // Both versions of a comparison get the same requests, graders and fixtures.
    rmSync(join(stage, "evals"), { recursive: true, force: true });
    copyTree(["evals"], stage);
  } else {
    copyTree(["."], stage);
  }
  const manifestFile = join(stage, ".claude-plugin", "plugin.json");
  if (opt.edition === "no-hook") {
    // The hook file is only loaded because the manifest names it.
    const { hooks, ...rest } = readJson(manifestFile);
    writeFileSync(manifestFile, JSON.stringify(rest, null, 2));
  }
  let target = stage;
  if (opt.edition === "directory") {
    const env = { ...process.env, UXG_BUILD_COMMIT: source.commit };
    node([join(stage, "scripts", "build-submission.mjs"), "claude-directory"], { cwd: stage, env }, "The directory build");
    target = join(stage, "dist", "claude-directory");
    cpSync(join(stage, "evals"), join(target, "evals"), { recursive: true });
  }
  // The documents and samples.md are not part of a run.
  const evalsHash = hashFiles(join(target, "evals"), (f) => basename(f) !== "samples.md" && !/^[^/]*\.md$/.test(f));
  const pluginHash = hashFiles(target, (f) => PLUGIN.includes(f.split("/")[0]) && !f.startsWith("scripts/test/"));
  node([join(ROOT, "scripts", "prepare-eval-harness.mjs"), target], { cwd: stage }, "The Figma harness");
  const cases = listCases(join(target, "evals"));
  const copy = { ...source, work, target, evalsHash, pluginHash, cases };
  // claude plugin eval takes one pattern, so for a list the other cases leave the copy.
  if (opt.case?.includes(",")) {
    const absent = opt.case.split(",").filter((name) => !cases.some((c) => c.name === name));
    if (absent.length && !opt.tag) fail(`No case named ${absent.join(", ")}.`);
    keepCases(copy, cases.map((c) => c.name));
  }
  return copy;
}

/**
 * One name for the files that a score can depend on, so that two results show whether
 * they had the same evals and the same plugin.
 */
function hashFiles(dir, counts) {
  const hash = createHash("sha256");
  const walk = (at) => {
    for (const e of readdirSync(join(dir, at), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const file = at ? `${at}/${e.name}` : e.name;
      if (e.isDirectory()) walk(file);
      else if (e.isFile() && counts(file)) hash.update(`${file}\0`).update(createHash("sha256").update(readFileSync(join(dir, file))).digest());
    }
  };
  walk("");
  return hash.digest("hex").slice(0, 12);
}

/** Leaves only these cases in the copy. The others wait next to it, for a later round. */
function keepCases(copy, names) {
  const evals = join(copy.target, "evals");
  const aside = join(copy.work, "other-cases");
  mkdirSync(aside, { recursive: true });
  for (const { name, folder } of listCases(evals, { all: true })) if (!names.includes(name)) renameSync(join(evals, folder), join(aside, folder));
  for (const { name, folder } of listCases(aside, { all: true })) if (names.includes(name)) renameSync(join(aside, folder), join(evals, folder));
}

/** Case names, filtered the way claude plugin eval filters them. A list of names is our own addition. */
function listCases(dir, { all = false } = {}) {
  const globs = (all || !opt.case ? "*" : opt.case).split(",").map((g) => new RegExp(`^${g.replace(/[.+^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*").replaceAll("?", ".")}$`));
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .flatMap((e) => {
      const read = (f) => (existsSync(join(dir, e.name, f)) ? readFileSync(join(dir, e.name, f), "utf8") : "");
      const settings = `${/^---\r?\n([\s\S]*?)\r?\n---/.exec(read("prompt.md"))?.[1] ?? ""}\n${read("case.yaml")}`;
      if (!read("prompt.md") && !read("case.yaml")) return [];
      const name = /^name:\s*["']?([^"'\s]+)/m.exec(settings)?.[1] ?? e.name;
      const tags = (/^tags:\s*\[([^\]]*)\]/m.exec(settings)?.[1] ?? "").split(",").map((t) => t.trim().replace(/^["']|["']$/g, ""));
      return globs.some((g) => g.test(name)) && (all || !opt.tag || tags.includes(opt.tag)) ? [{ name, folder: e.name }] : [];
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

function command({ target }, { runs, out, budget }) {
  const args = ["plugin", "eval", target, "--scaffold", "--allow-tools", "Write", "Edit", "Bash", "WebSearch", "WebFetch", "--trust-plugin", "--no-publish"];
  args.push("--ablation", opt.baseline ? "with-without" : "none", "--model", opt.model, "--judge-model", opt["judge-model"]);
  args.push("--runs", String(runs), "-j", opt.concurrency, "--max-cost-usd", budget.toFixed(2), "--threshold", opt.threshold, "--json", out);
  if (opt.case && !opt.case.includes(",")) args.push("--case", opt.case);
  if (opt.tag) args.push("--tag", opt.tag);
  if (opt["keep-temp"]) args.push("--keep-temp");
  return args;
}

/** Runs claude and writes the record. `result` is null when claude ended without one. */
function measure(copy, { runs, out, budget, cases = copy.cases.map((c) => c.name), more = {} }) {
  mkdirSync(dirname(out), { recursive: true });
  const args = command(copy, { runs, out, budget });
  const evalsDirty = copy.evalsDirty ?? evalsIn(copy.dirty);
  const skills = join(copy.target, "skills");
  const meta = {
    schemaVersion: 1,
    commit: copy.commit,
    ref: copy.ref,
    version: readJson(join(copy.target, ".claude-plugin", "plugin.json")).version,
    dirty: copy.dirty.length > 0,
    dirtyFiles: copy.dirty,
    pluginHash: copy.pluginHash,
    evals: { commit: git(["rev-parse", "HEAD"]).trim(), dirty: evalsDirty.length > 0, hash: copy.evalsHash },
    edition: opt.edition,
    model: opt.model,
    judgeModel: opt["judge-model"],
    runs: Number(runs),
    skills: readdirSync(skills, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort(),
    cases,
    filter: { case: opt.case ?? null, tag: opt.tag ?? null },
    runner: runnerCommand(),
    command: ["claude", ...args],
    ...more,
  };
  const record = () => writeFileSync(metaFile(out), JSON.stringify(meta, null, 2) + "\n");
  // Before the run too: if this process is killed, --from still knows what was planned.
  record();
  const started = Date.now();
  const run = spawnSync("claude", args, { cwd: copy.work, stdio: ["ignore", "pipe", "inherit"], encoding: "utf8", maxBuffer: 1 << 28 });
  let result;
  try {
    // A file from an earlier run is not a result of this one.
    if (statSync(out).mtimeMs < started - 2000) throw new Error("old file");
    result = readJson(out);
  } catch {
    console.error(`No result file. ${run.error?.message ?? ""}${run.stdout?.slice(-2000) ?? ""}`);
    return { result: null, status: run.status };
  }
  Object.assign(meta, { claudeVersion: result.claudeVersion, date: result.startedAt });
  record();
  return { result, meta, status: run.status ?? 2 };
}

/** This call without local paths, for the record: only what differs from the defaults. */
function runnerCommand() {
  const args = [];
  for (const name of ["compare", "ref"]) if (opt[name]) args.push(`--${name}`, opt[name]);
  return quoted(["node", "scripts/run-evals.mjs", ...args, ...sharedOptions(), ...(opt.case ? ["--case", opt.case] : []), ...(opt.tag ? ["--tag", opt.tag] : []), ...(Number(opt.runs) === RULES.first ? [] : ["--runs", opt.runs]), ...(opt["extra-runs"] ? ["--extra-runs", opt["extra-runs"]] : [])]);
}

/** Edition and models, where they are not the defaults. */
function sharedOptions({ edition, model, judgeModel } = { edition: opt.edition, model: opt.model, judgeModel: opt["judge-model"] }) {
  const given = { edition: [edition, "full"], model: [model, "claude-haiku-5-5"], "judge-model": [judgeModel, "claude-sonnet-5-6"] };
  return Object.entries(given).flatMap(([name, [value, usual]]) => (value && value !== usual ? [`--${name}`, value] : []));
}

/** The settings line, one line per case, and the graders that many cases share. */
function report(result, meta) {
  const commit = `${meta.commit.slice(0, 7)}${meta.dirty ? " with uncommitted changes" : ""}`;
  console.log(
    `${meta.edition}, ${meta.model}, judge ${meta.judgeModel}, Claude Code ${result.claudeVersion}: $${result.costUsd.toFixed(2)}, ${Math.round(result.durationSeconds / 60)} min${result.partial ? ", PARTIAL" : ""}, commit ${commit}, ${plural(meta.runs, "run")} per case, ${day(result.startedAt)}`,
  );
  if (meta.evals.dirty) console.log("The evals have uncommitted changes.");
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
  printGraders([["", mergeSide([{ result, meta }])]]);
}

/** Pass rates: the trigger set in two lines, then every grader name that at least 5 cases use. */
function printGraders(sides) {
  const print = (title, shares) => {
    const names = [...new Set(shares.flatMap(([, list]) => list.filter((g) => g.runs).map((g) => g.name)))];
    if (!names.length) return;
    console.log(title);
    const width = Math.max(...names.map((n) => n.length));
    for (const name of names) {
      const cells = shares.flatMap(([label, list]) => {
        const g = list.find((x) => x.name === name);
        return g?.runs ? [`${label && `${label} `}${g.passed} of ${g.runs} (${Math.round((100 * g.passed) / g.runs)}%, ${g.cases} cases)`] : [];
      });
      console.log(`  ${name.padEnd(width)}  ${cells.join("; ")}`);
    }
  };
  // Extra runs go to lower cases only, so the two versions are compared on their first runs.
  const runs = firstRuns(...sides.map(([, side]) => side));
  print("Trigger set, first runs passed:", sides.map(([label, side]) => [label, triggerShares(side, { runs })]));
  print("Graders in 5 or more cases, runs passed:", sides.map(([label, side]) => [label, graderShares(side)]));
}

function describe(copy, args) {
  console.log(`Plugin copy: ${copy.target}`);
  console.log(`Commit ${copy.commit.slice(0, 7)}${copy.dirty.length ? " with uncommitted changes" : ""}, ${copy.cases.length} case${copy.cases.length === 1 ? "" : "s"}: ${copy.cases.map((c) => c.name).join(", ")}`);
  console.log(`${quoted(["claude", ...args])}\n`);
}

// ---------------------------------------------------------------------------
// Two versions

function compare() {
  const current = fromTree();
  const reference = fromRef(opt.compare, evalsIn(current.dirty));
  if (reference.commit === current.commit && !current.dirty.length) fail(`${opt.compare} is the current commit: there is nothing to compare.`);
  const copies = { reference: prepare(reference), current: prepare(current) };
  const name = `compare-${reference.commit.slice(0, 7)}-${current.commit.slice(0, 7)}${opt.edition === "full" ? "" : `-${opt.edition}`}`;
  let folder = resolve(opt.out ?? join(ROOT, "results", name));
  // Results cost money, so a second comparison gets its own folder.
  for (let i = 2; !opt.out && existsSync(folder); i++) folder = join(ROOT, "results", `${name}-${i}`);
  const plan = {
    reference: { commit: reference.commit, dirty: false },
    current: { commit: current.commit, dirty: current.dirty.length > 0 },
    runs: Number(opt.runs),
    extraRuns: Number(opt["extra-runs"] ?? RULES.extra),
  };

  if (opt["dry-run"]) {
    for (const [k, copy] of Object.entries(copies)) describe(copy, command(copy, { runs: opt.runs, out: join(folder, `${k}.json`), budget: Math.min(maxCost, maxTotal) }));
    if (plan.extraRuns) console.log(`Then, for the cases in which the current version is lower: the same commands with --runs ${plan.extraRuns}, into reference-extra.json and current-extra.json, on copies that hold only those cases.`);
    console.log(`Runs that stop with an error are repeated, in at most ${FOLLOW_UPS} rounds after the first.`);
    console.log(`Cost limit for everything: ${usd(maxTotal)}. Nothing was run.`);
    return 0;
  }
  if (existsSync(folder) && [...resultFiles(folder, "reference"), ...resultFiles(folder, "current")].length) fail(`${opt.out} already holds results. Choose another folder, or decide from this one with --from.`);

  const files = { reference: [], current: [] };
  let spent = 0;
  let stopped = "";
  const call = (k, runs, cases) => {
    const left = maxTotal - spent;
    if (left < 0.01) {
      stopped = `the cost limit of ${usd(maxTotal)} for the whole comparison is used up`;
      return false;
    }
    const out = freeFile(folder, k);
    console.log(`\n${basename(out, ".json")}, ${plural(runs, "run")} of ${plural(cases.length, "case")}:`);
    keepCases(copies[k], cases);
    const { result, meta } = measure(copies[k], { runs, out, budget: Math.min(maxCost, left), cases, more: { comparison: plan } });
    if (!result) {
      stopped = `claude ended without a result for the ${k} version, and what that call cost is not known`;
      return false;
    }
    report(result, meta);
    files[k].push({ file: out, result, meta });
    spent += result.costUsd ?? 0;
    console.log(`Spent so far: ${usd(spent)} of ${usd(maxTotal)}.`);
    if (result.partial) stopped = `the ${k} version stopped early (${result.partialReason ?? "no reason given"})`;
    return !stopped;
  };

  const everything = copies.current.cases.map((c) => c.name);
  let going = call("reference", plan.runs, everything) && call("current", plan.runs, everything);
  for (let i = 0; going && i < FOLLOW_UPS; i++) {
    const soFar = compareSides(mergeSide(files.reference), mergeSide(files.current), { first: plan.runs, extra: plan.extraRuns });
    if (!soFar.missing.length) break;
    // Lower cases without extra runs get those. Whatever else is missing makes up for errors.
    const open = soFar.cases.filter((c) => soFar.missing.some((m) => m.name === c.name));
    const waiting = open.filter((c) => Math.max(c.reference?.runs ?? 0, c.current?.runs ?? 0) <= plan.runs).map((c) => c.name);
    const lower = plan.extraRuns ? casesForExtraRuns(soFar).filter((n) => waiting.includes(n)) : [];
    const again = open.map((c) => c.name).filter((n) => soFar.missing.some((m) => m.name === n && m.runs > (lower.includes(n) ? plan.extraRuns : 0)));
    console.log(`\nRound ${i + 2} of at most ${FOLLOW_UPS + 1}: ${missingInWords(soFar)}.`);
    if (lower.length) console.log(`Lower after the first ${plural(plan.runs, "run")}, so ${plan.extraRuns} more on both sides: ${lower.join(", ")}.`);
    if (again.length) console.log(`Again, because runs stopped with an error or are missing: ${again.join(", ")}.`);
    for (const { side, runs, cases } of missingCalls(soFar)) if (!(going = call(side, runs, cases))) break;
  }
  console.log(`\nPlugin copies used: ${Object.values(copies).map((c) => c.work).join(", ")}`);
  const code = decide(files, { plan, folder, markdownFile: join(folder, "comparison.md"), planned: stopped ? everything : [] });
  console.log(`${stopped ? `Stopped: ${stopped}. ` : ""}Spent: ${usd(spent)} of ${usd(maxTotal)}.`);
  return code;
}

/** The results a comparison wrote for one side, without their records, in the order they were measured. */
function resultFiles(folder, side) {
  // By name, reference-extra.json comes before reference.json, and its few cases would be taken for the whole comparison.
  const inOrder = (a, b) => a.length - b.length || (a < b ? -1 : 1);
  return readdirSync(folder).filter((f) => f.startsWith(side) && f.endsWith(".json") && !f.endsWith(".meta.json")).sort(inOrder).map((f) => join(folder, f));
}

/** The first name that no result has yet: reference.json, reference-extra.json, reference-extra-2.json. */
function freeFile(folder, base, taken = []) {
  for (let i = 0; ; i++) {
    const file = join(folder, `${base}${i ? `-extra${i > 1 ? `-${i}` : ""}` : ""}.json`);
    if (!existsSync(file) && !taken.includes(file)) return file;
  }
}

function decideFromFiles(args) {
  const load = (file) => {
    try {
      const result = readJson(file);
      if (!Array.isArray(result.cases)) throw new Error("it has no cases");
      return { file, result, meta: existsSync(metaFile(file)) ? readJson(metaFile(file)) : null };
    } catch (err) {
      return fail(`${file} is not a result of claude plugin eval: ${err.message}`);
    }
  };
  let folder;
  let files;
  if (args.length === 1 && existsSync(args[0]) && statSync(args[0]).isDirectory()) {
    folder = resolve(args[0]);
    files = { reference: resultFiles(folder, "reference").map(load), current: resultFiles(folder, "current").map(load) };
    if (!files.reference.length && !files.current.length) fail(`${args[0]} has no reference*.json and no current*.json.`);
  } else {
    if (args.length !== 2) fail("--from takes a folder that --compare wrote, or two arguments: the files of the reference and those of the current version, each separated by commas.");
    const [reference, current] = args.map((list) => list.split(",").map(load));
    files = { reference, current };
  }
  const markdownFile = opt.out ? resolve(opt.out) : folder && join(folder, "comparison.md");
  return decide(files, { plan: [...files.reference, ...files.current].find((f) => f.meta?.comparison)?.meta.comparison, folder, markdownFile });
}

/** Prints the decision, writes the table, and returns the exit code. */
function decide(files, { plan, folder, markdownFile, planned }) {
  const sides = { reference: mergeSide(files.reference), current: mergeSide(files.current) };
  const first = plan?.runs ?? firstRuns(...Object.values(sides));
  // Without a plan, enough runs are enough: files with 10 runs a side need no extra ones.
  const extra = Number(opt["extra-runs"] ?? plan?.extraRuns ?? Math.max(0, RULES.first + RULES.extra - first));
  const comparison = compareSides(sides.reference, sides.current, { first, extra, planned });

  // What was asked for: the comparison if there was one, otherwise the first run of each side.
  const metas = Object.values(files).flat().map((f) => f.meta).filter(Boolean);
  const asked = metas.some((m) => m.comparison) ? metas.filter((m) => m.comparison) : Object.values(files).flatMap((list) => list[0]?.meta ?? []);
  const commands = opt.compare ? [runnerCommand()] : [...new Set(asked.map((m) => m.runner).filter(Boolean))];
  const filter = opt.compare ? { case: opt.case, tag: opt.tag } : asked.find((m) => m.filter)?.filter;
  const part = filter && [filter.case && `cases \`${filter.case}\``, filter.tag && `cases with the tag \`${filter.tag}\``].filter(Boolean).join(", ");
  const { markdown, text } = renderComparison(comparison, { command: commands.join("` and `"), filter: part });

  if (markdownFile) {
    mkdirSync(dirname(markdownFile), { recursive: true });
    writeFileSync(markdownFile, markdown);
  } else console.log(`${markdown}\n`);
  printGraders(Object.entries(sides));
  console.log(text);
  if (markdownFile) console.log(`Table for evals/RESULTS.md: ${markdownFile}`);
  if (comparison.missing.length) console.log(howToComplete(comparison, { files, plan, folder, filter }));
  return { pass: 0, block: 1, broken: 2 }[comparison.decision];
}

/** What an unfinished comparison still needs, as commands that work when they are pasted. */
function howToComplete(comparison, { files, plan, folder, filter }) {
  const here = (path) => {
    const short = relative(process.cwd(), path) || ".";
    return short.length < resolve(path).length ? short : resolve(path);
  };
  const run = (...args) => `  ${quoted(["node", here(fileURLToPath(import.meta.url)), ...args])}`;
  const metas = Object.values(files).flat().map((f) => f.meta).filter(Boolean);
  const setting = (name) => comparison.current[name] ?? comparison.reference[name] ?? opt[name === "judgeModel" ? "judge-model" : name];
  const shared = sharedOptions({ edition: setting("edition"), model: setting("model"), judgeModel: setting("judgeModel") });
  const evalsDirty = plan?.current.dirty || metas.some((m) => m.evals?.dirty);
  const added = { reference: [], current: [] };
  let unknown = false;
  let fromThisTree = false;
  const lines = missingCalls(comparison).map(({ side, runs, cases }) => {
    const commit = comparison[side].commit ?? plan?.[side].commit;
    const dirty = comparison[side].dirty || plan?.[side].dirty;
    const place = files[side][0]?.file;
    const out = freeFile(folder ?? dirname(place), folder ? side : basename(place, ".json"), added[side]);
    added[side].push(out);
    unknown ||= !commit;
    fromThisTree ||= !!dirty;
    // Uncommitted work has no commit to go back to, so it runs from this tree.
    const version = dirty ? [] : ["--ref", commit?.slice(0, 12) ?? "<commit>"];
    const whole = filter && cases.length === comparison.cases.length;
    const which = whole ? [...(filter.case ? ["--case", filter.case] : []), ...(filter.tag ? ["--tag", filter.tag] : [])] : ["--case", cases.join(",")];
    return run(...version, ...shared, ...(dirty || evalsDirty ? ["--allow-dirty"] : []), ...which, "--runs", String(runs), "--out", here(out));
  });
  const lists = Object.keys(added).map((side) => [...files[side].map((f) => f.file), ...added[side]].map(here).join(","));
  return [
    `Missing: ${missingInWords(comparison)}. To complete the comparison, run these and decide again:`,
    ...lines,
    run("--from", ...(folder ? [here(folder)] : lists), ...(opt.from && opt["extra-runs"] ? ["--extra-runs", opt["extra-runs"]] : [])),
    ...(fromThisTree ? ["The current version has uncommitted changes, so its command measures the working tree as it is then. Change and commit nothing in the plugin or its evals before that, or the runs cannot be counted together."] : []),
    ...(unknown ? ["The files do not say which commit they measured: put it in place of <commit>."] : []),
  ].join("\n");
}
