import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  bootstrapInterval,
  casesForExtraRuns,
  compareSides,
  detectableDrop,
  failedRunsToBlock,
  falseBlockRate,
  falseBlocks,
  falseSuiteBlockRate,
  graderShares,
  mergeSide,
  missingCalls,
  permutationTest,
  renderComparison,
  triggerShares,
} from "../lib/eval-gate.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const RUNNER = join(ROOT, "scripts", "run-evals.mjs");

// ---------------------------------------------------------------------------
// Made-up results in the format of `claude plugin eval --json` (Claude Code 2.1.358).

const TURN_LIMIT = "exit 1: Reached maximum number of turns (8)";
// Every key of real files, in their order (165 files of 2026-12-31). None of them says what --runs was.
const KEYS = {
  file: ["schemaVersion", "claudeVersion", "startedAt", "durationSeconds", "costUsd", "partial", "partialReason", "suite", "cases", "aggregates"],
  suite: ["root", "ablation", "modelOverride", "judgeModel", "caseFilter", "tagFilters", "threshold", "concurrency", "plugins"],
  case: ["name", "dir", "source", "promptMarkdown", "runsPerCase", "timeoutSeconds", "maxTurns", "graders", "arms", "aggregates"],
  run: ["score", "passed", "turns", "costUsd", "judgeCostUsd", "durationSeconds", "startedAt", "error", "tracePath", "skippedPaidGraders", "mocks", "graders"],
};
const SOMETIMES = ["partialReason", "caseFilter", "tagFilters", "mocks"];
/** The number of runs that a case asks for by itself. It stays in the file when --runs says something else. */
const OWN_RUNS = 3;
function checkFormat(file) {
  const keys = (what, o) => assert.deepEqual(Object.keys(o).filter((k) => !SOMETIMES.includes(k)), KEYS[what].filter((k) => !SOMETIMES.includes(k)), what);
  keys("file", file);
  keys("suite", file.suite);
  assert.equal("partialReason" in file, file.partial);
  for (const c of file.cases) {
    keys("case", c);
    assert.equal(c.runsPerCase, OWN_RUNS);
    for (const r of c.arms.with) keys("run", r);
  }
}
function run(score, { error = null, graders } = {}) {
  return {
    score,
    passed: score === 1,
    turns: 4,
    costUsd: 0.1,
    judgeCostUsd: 0,
    durationSeconds: 20,
    startedAt: "2026-12-31T10:00:00.000Z",
    error,
    tracePath: "/tmp/claude-eval-x/out/trace.jsonl",
    skippedPaidGraders: false,
    graders: graders ?? [{ name: "started", passed: score > 0, explanation: "", scored: true }, { name: "content", passed: score === 1, explanation: "", scored: true }],
  };
}
function result(cases, { startedAt = "2026-12-31T10:00:00.000Z", ...rest } = {}) {
  return {
    schemaVersion: 1,
    claudeVersion: "2.1.358",
    startedAt,
    durationSeconds: 60,
    costUsd: 1.5,
    partial: false,
    ...(rest.partial ? { partialReason: "interrupted" } : {}),
    suite: { root: "/tmp/uxg-evals-x/plugin", ablation: "none", modelOverride: "claude-haiku-5-5", judgeModel: "claude-sonnet-5-6", threshold: 0.8, concurrency: 4, plugins: [{ name: "ux-grandmaster", version: "1.0.0" }] },
    cases: Object.entries(cases).map(([name, runs]) => ({
      name,
      dir: `evals/${name}`,
      source: "mixed",
      promptMarkdown: `Prompt of ${name}`,
      runsPerCase: OWN_RUNS,
      timeoutSeconds: 300,
      maxTurns: 8,
      graders: [{ name: "started", type: "tool_used", config: { tool: "Skill", input_match: `"skill"\\s*:\\s*"(?:[\\w-]+:)?(using-ux-grandmaster)"` } }],
      arms: { with: runs.map((r) => (typeof r === "number" ? run(r) : r)) },
      aggregates: {},
    })),
    aggregates: {},
    ...rest,
  };
}
const side = (...results) => mergeSide(results.map((r) => (r.result ? r : { result: r, meta: null })));
const repeat = (n, v) => Array.from({ length: n }, () => v);
const statusOf = (c, name) => c.cases.find((x) => x.name === name)?.status;

describe("permutation test", () => {
  test("is exact for 3 against 3: a full separation is 1 of 20 orders", () => {
    const r = permutationTest([1, 1, 1], [0.5, 0.5, 0.5]);
    assert.equal(r.exact, true);
    assert.ok(Math.abs(r.p - 1 / 20) < 1e-12);
  });
  test("counts ties as at least as large", () => {
    assert.equal(permutationTest([1, 1, 1], [1, 1, 1]).p, 1);
    // Two of three runs lower: C(3,2)/C(6,2) = 3/15.
    assert.ok(Math.abs(permutationTest([1, 1, 1], [1, 0, 0]).p - 0.2) < 1e-12);
  });
  test("is one-sided: a gain is never significant", () => {
    assert.equal(permutationTest([0.2, 0.2, 0.2], [1, 1, 1]).p, 1);
  });
  test("takes 10 against 10 distinct scores exactly, and samples above the limit", () => {
    const old = Array.from({ length: 10 }, (_, i) => 1 - i / 1000);
    const low = Array.from({ length: 10 }, (_, i) => 0.5 - i / 1000);
    const exact = permutationTest(old, low);
    assert.equal(exact.exact, true);
    assert.ok(Math.abs(exact.p - 1 / 184756) < 1e-12);
    const sampled = permutationTest(Array.from({ length: 30 }, (_, i) => i / 100), Array.from({ length: 30 }, (_, i) => i / 100 + 0.001));
    assert.equal(sampled.exact, false);
    assert.ok(sampled.p > 0.3);
  });
  test("is not fooled by scores that are not exact in binary", () => {
    assert.equal(permutationTest([0.1 + 0.2, 0.3, 0.3], [0.3, 0.3, 0.3]).p, 1);
  });
});

describe("decision per case", () => {
  test("a clear drop blocks", () => {
    const c = compareSides(side(result({ a: repeat(10, 1) })), side(result({ a: [...repeat(5, 1), ...repeat(5, 0.5)] })));
    assert.equal(statusOf(c, "a"), "block");
    assert.equal(c.decision, "block");
  });
  test("noise is lower, listed, and does not block", () => {
    const c = compareSides(side(result({ a: [1, 1, 0.9] })), side(result({ a: [1, 0.9, 0.9] })));
    assert.equal(statusOf(c, "a"), "lower");
    assert.equal(c.decision, "pass");
  });
  test("ties are ok", () => {
    const c = compareSides(side(result({ a: [1, 0.8, 1] })), side(result({ a: [0.8, 1, 1] })));
    assert.equal(statusOf(c, "a"), "ok");
  });
  test("a drop of 0.05 or less does not block, however sure it is", () => {
    const c = compareSides(side(result({ a: repeat(10, 1) })), side(result({ a: repeat(10, 0.95) })));
    assert.equal(statusOf(c, "a"), "lower");
    assert.ok(c.cases[0].p < 0.001);
  });
  test("the same mean with fewer full passes is listed as lower", () => {
    const c = compareSides(side(result({ a: [1, 0.8, 0.9] })), side(result({ a: [0.9, 0.9, 0.9] })));
    assert.equal(statusOf(c, "a"), "lower");
  });
  test("a run that stopped with an error is set aside, and the comparison is not a pass", () => {
    const c = compareSides(side(result({ a: [1, 1, 1], b: [1, 1, 1] })), side(result({ a: [1, 1, run(0, { error: "interrupted" })], b: [1, 1, 1] })));
    assert.equal(statusOf(c, "a"), "incomplete");
    assert.equal(statusOf(c, "b"), "ok");
    assert.equal(c.decision, "broken");
    assert.match(c.problems.join("\n"), /a: 1 run of the current version stopped with an error \(interrupted\)/);
  });
  test("later runs of the same case make up for it", () => {
    const now = side(result({ a: [1, 1, run(0, { error: "interrupted" })] }), result({ a: [1] }, { startedAt: "2026-12-31T12:00:00.000Z" }));
    const c = compareSides(side(result({ a: [1, 1, 1] })), now);
    assert.equal(statusOf(c, "a"), "ok");
    assert.equal(c.decision, "pass");
    assert.equal(c.cases[0].current.runs, 3);
    assert.equal(c.cases[0].current.setAside, 1);
  });
  test("an earlier file does not make up for a later error", () => {
    const now = side(result({ a: [run(0, { error: "x" })] }, { startedAt: "2026-12-31T12:00:00.000Z" }), result({ a: [1, 1, 1] }));
    assert.equal(compareSides(side(result({ a: [1, 1, 1] })), now).decision, "broken");
  });
  test("a run that used up its turns is a result: its graders ran", () => {
    const c = compareSides(side(result({ a: [1, 1, 1] })), side(result({ a: [1, 1, run(1, { error: TURN_LIMIT })] })));
    assert.equal(c.decision, "pass");
    assert.equal(c.cases[0].current.runs, 3);
  });
  test("a judge that did not answer is an error, not a failed grader", () => {
    const silent = run(0.5, { graders: [{ name: "content", passed: false, explanation: "grader threw: plugin eval judge call failed", scored: true }] });
    assert.equal(compareSides(side(result({ a: [1, 1, 1] })), side(result({ a: [1, 1, silent] }))).decision, "broken");
    assert.equal(compareSides(side(result({ a: [1, 1, 1] })), side(result({ a: [1, 1, { ...run(1), skippedPaidGraders: true }] }))).decision, "broken");
  });
  test("so is any other grader that broke off, unless it stumbled over the agent's own file", () => {
    const now = (explanation) => side(result({ a: [1, 1, run(0.5, { graders: [{ name: "content", passed: false, explanation, scored: true }] })] }));
    const old = side(result({ a: [1, 1, 1] }));
    // Both texts are from saved results.
    const aborted = compareSides(old, now("grader threw: Request was aborted."));
    assert.equal(aborted.decision, "broken");
    assert.match(aborted.problems.join("\n"), /the judge did not answer for "content"/);
    const noFile = compareSides(old, now('grader threw: case "a" grader focus file "audit.md": path "audit.md" does not exist'));
    assert.equal(statusOf(noFile, "a"), "lower");
    assert.equal(noFile.decision, "pass");
  });
  test("a case that is missing on one side is not a pass", () => {
    const c = compareSides(side(result({ a: [1, 1, 1], b: [1, 1, 1] })), side(result({ a: [1, 1, 1] })));
    assert.equal(statusOf(c, "b"), "incomplete");
    assert.equal(c.decision, "broken");
    assert.match(c.problems.join("\n"), /b: no runs of the current version/);
  });
  test("a file that stopped at the cost limit is not a pass", () => {
    const c = compareSides(side(result({ a: [1, 1, 1] })), side(result({ a: [1, 1, 1] }, { partial: true, partialReason: "cost_ceiling" })));
    assert.equal(c.decision, "broken");
    assert.match(c.problems.join("\n"), /cost_ceiling\), and no record says which cases it had not started/);
  });
  test("a block in a broken comparison is still named, and the result stays broken", () => {
    const c = compareSides(side(result({ a: repeat(10, 1), b: [1, 1, 1] })), side(result({ a: repeat(10, 0), b: [1], c: [1] })));
    assert.equal(statusOf(c, "a"), "block");
    assert.equal(c.decision, "broken");
  });
  test("an empty comparison is not a pass", () => {
    assert.equal(compareSides(side(result({})), side(result({}))).decision, "broken");
  });
});

describe("the plan: first runs for every case, extra runs for lower ones", () => {
  const plan = { first: 3, extra: 7 };
  const later = { startedAt: "2026-12-31T12:00:00.000Z" };
  test("a lower case with only its first runs is unfinished", () => {
    const old = side(result({ a: [1, 1, 1], b: [1, 1, 1] }));
    const now = side(result({ a: [1, 1, 0.5], b: [1, 1, 1] }));
    const c = compareSides(old, now, plan);
    assert.equal(c.decision, "broken");
    assert.match(c.problems.join("\n"), /a: lower after the first 3 runs, and the extra runs that decide are missing/);
    assert.deepEqual(missingCalls(c), [{ side: "reference", runs: 7, cases: ["a"] }, { side: "current", runs: 7, cases: ["a"] }]);
    assert.equal(compareSides(old, now, { first: 3, extra: 0 }).decision, "pass");
  });
  test("with them it is decided on all 10", () => {
    const old = () => side(result({ a: [1, 1, 1] }), result({ a: repeat(7, 1) }, later));
    const even = compareSides(old(), side(result({ a: [1, 1, 0.5] }), result({ a: repeat(7, 1) }, later)), plan);
    assert.deepEqual([even.decision, even.missing.length], ["pass", 0]);
    // 4 of 10 worse has p 0.043, 5 of 10 has p 0.016.
    const four = compareSides(old(), side(result({ a: [1, 1, 0.5] }), result({ a: [...repeat(3, 0.5), ...repeat(4, 1)] }, later)), plan);
    assert.equal(four.decision, "pass");
    const five = compareSides(old(), side(result({ a: [1, 1, 0.5] }), result({ a: [...repeat(4, 0.5), ...repeat(3, 1)] }, later)), plan);
    assert.equal(five.decision, "block");
  });
  test("a case with an error whose good runs are lower gets the extra runs too", () => {
    const now = side(result({ a: [1, 0.5, run(0, { error: "API Error" })], b: [1, 1, run(0, { error: "API Error" })] }));
    const c = compareSides(side(result({ a: [1, 1, 1], b: [1, 1, 1] })), now, plan);
    assert.deepEqual(casesForExtraRuns(c), ["a"]);
    assert.deepEqual(missingCalls(c), [{ side: "current", runs: 8, cases: ["a"] }, { side: "reference", runs: 7, cases: ["a"] }, { side: "current", runs: 1, cases: ["b"] }]);
  });
  test("a case with fewer runs than the others is a problem, not the measure for all", () => {
    const many = (f, extra) => result(Object.fromEntries([...Array.from({ length: 20 }, (_, i) => [`case-${i}`, f(i)]), ["short", extra]]));
    const c = compareSides(side(many(() => [1, 1, 1], [1])), side(many((i) => (i < 15 ? [1, 1, 0.8] : [1, 1, 1]), [1])));
    assert.equal(c.suite.runsPerCase, 3);
    assert.equal(c.suite.status, "block");
    assert.equal(c.decision, "broken");
    assert.match(c.problems.join("\n"), /short: 2 runs of the current version did not run/);
  });
  test("a file that stopped early counts as long as something is missing, and no longer", () => {
    const old = side(result({ a: [1, 1, 1], b: [1, 1, 1] }));
    const stopped = result({ a: [1] }, { partial: true, partialReason: "cost_ceiling" });
    stopped.cases[0].runsPerCase = 3;
    const files = [{ result: stopped, meta: { cases: ["a", "b"] } }];
    const c = compareSides(old, side(...files), plan);
    assert.equal(c.decision, "broken");
    assert.deepEqual(missingCalls(c), [{ side: "current", runs: 3, cases: ["b"] }, { side: "current", runs: 2, cases: ["a"] }]);
    files.push(result({ a: [1, 1] }, later));
    assert.equal(compareSides(old, side(...files), plan).decision, "broken");
    files.push(result({ b: [1, 1, 1] }, later));
    const done = compareSides(old, side(...files), plan);
    assert.deepEqual([done.decision, done.problems], ["pass", []]);
  });
  test("a case that no file has is still missing when the record names it", () => {
    const stopped = () => side({ result: result({ a: [1, 1, 1] }, { partial: true }), meta: { cases: ["a", "b"] } });
    assert.deepEqual(missingCalls(compareSides(stopped(), stopped(), plan)).map((m) => m.cases), [["b"], ["b"]]);
  });
  test("the case's own number of runs in a file is not the number that was asked for", () => {
    checkFormat(result({ a: [1], b: [1, 1] }));
    checkFormat(result({ a: [1] }, { partial: true }));
    const old = side(result({ a: [1, 1, 1] }));
    const now = (...more) => side(result({ a: [1, 1, run(0, { error: "API Error" })] }), ...more);
    // One error costs one run, and that settles it.
    assert.deepEqual(missingCalls(compareSides(old, now(), plan)), [{ side: "current", runs: 1, cases: ["a"] }]);
    const done = compareSides(old, now(result({ a: [1] }, later)), plan);
    assert.deepEqual([done.decision, done.missing, done.problems], ["pass", [], []]);
    // Whole files with fewer runs than the case asks for itself.
    for (const n of [1, 2]) assert.equal(compareSides(side(result({ a: repeat(n, 1) })), side(result({ a: repeat(n, 1) })), { first: n }).decision, "pass");
    assert.equal(compareSides(side(result({ a: [1] })), side(result({ a: [1] }))).first, 1);
  });
  test("a file that stopped early owes what its record asked for", () => {
    const old = side(result({ a: repeat(10, 1) }));
    const stopped = { result: result({ a: [1, 1] }, { ...later, partial: true }), meta: { runs: 7, cases: ["a"] } };
    const c = compareSides(old, side(result({ a: [1, 1, 0.5] }), stopped), plan);
    assert.deepEqual(missingCalls(c), [{ side: "current", runs: 5, cases: ["a"] }]);
    const one = { result: result({ a: [1] }, { ...later, partial: true }), meta: { runs: 1, cases: ["a"] } };
    assert.equal(compareSides(old, side(result({ a: [1, 1, run(0, { error: "API Error" })] }), one), plan).decision, "pass");
    // Without a plan too: 1 run of 3 on both sides is not a comparison of 1 run.
    const cut = (runs) => side({ result: result({ a: [1] }, { partial: true }), meta: { runs, cases: ["a"] } });
    assert.deepEqual(missingCalls(compareSides(cut(3), cut(3))).map((m) => m.runs), [2, 2]);
    assert.equal(compareSides(cut(1), cut(1)).decision, "pass");
    // A case can also be listed without a run.
    const empty = { result: result({ a: [] }, { partial: true }), meta: { runs: 3, cases: ["a"] } };
    assert.deepEqual(missingCalls(compareSides(old, side(empty), plan)), [{ side: "current", runs: 3, cases: ["a"] }]);
  });
  test("runs of two different uncommitted texts are not counted together", () => {
    const part = (runs, more, when = later) => ({ result: result({ a: runs }, when), meta: { commit: "c".repeat(40), dirty: true, pluginHash: "111", ...more } });
    const old = () => side({ result: result({ a: [1, 1, 1] }), meta: { commit: "d".repeat(40), dirty: false, pluginHash: "000" } });
    const now = (more) => compareSides(old(), side(part([1, 1, run(0, { error: "API Error" })], {}, {}), part([1], more)), plan);
    assert.equal(now({}).decision, "pass");
    for (const other of [{ pluginHash: "222" }, { pluginHash: "222", dirty: false }]) {
      assert.equal(now(other).decision, "broken");
      assert.match(now(other).problems.join("\n"), /current version: the plugin had uncommitted changes and was edited between its files \(plugin hash 111, 222\)/);
    }
  });
  test("a run that fails again and again is not owed twice", () => {
    const bad = () => run(0, { error: "API Error" });
    const files = [result({ a: [1, bad(), bad()] }), result({ a: [bad(), bad()] }, later)];
    const old = side(result({ a: [1, 1, 1] }));
    assert.deepEqual(missingCalls(compareSides(old, side(...files), plan)), [{ side: "current", runs: 2, cases: ["a"] }]);
    files.push(result({ a: [1, 1] }, { startedAt: "2026-12-31T14:00:00.000Z" }));
    assert.equal(compareSides(old, side(...files), plan).decision, "pass");
  });
});

describe("cases that cannot be compared", () => {
  const forSkill = (r, skill) => {
    r.cases.at(-1).graders.push({ name: "own-skill", type: "tool_used", config: { tool: "Skill", input_match: `"skill"\\s*:\\s*"(?:[\\w-]+:)?(${skill}|using-ux-grandmaster)"` } });
    return r;
  };
  const meta = (skills) => ({ commit: "a".repeat(40), skills });
  test("a case for a skill the old version does not have is new, outside the decision and the suite", () => {
    const old = side({ result: forSkill(result({ a: [1, 1, 1], b: [0, 0, 0] }), "testing-new-things"), meta: meta(["using-ux-grandmaster"]) });
    const now = side({ result: forSkill(result({ a: [1, 1, 1], b: [1, 1, 1] }), "testing-new-things"), meta: meta(["using-ux-grandmaster", "testing-new-things"]) });
    const c = compareSides(old, now);
    assert.equal(statusOf(c, "b"), "new");
    assert.equal(c.suite.cases, 1);
    assert.equal(c.suite.difference, 0);
    assert.equal(c.decision, "pass");
  });
  test("a skill the current version lost is compared, because losing it is a drop", () => {
    const old = side({ result: forSkill(result({ a: repeat(10, 1) }), "testing-old-things"), meta: meta(["using-ux-grandmaster", "testing-old-things"]) });
    const now = side({ result: forSkill(result({ a: repeat(10, 0) }), "testing-old-things"), meta: meta(["using-ux-grandmaster"]) });
    assert.equal(compareSides(old, now).decision, "block");
  });
  test("different models, judges, Claude Code versions, prompts or graders are refused", () => {
    const a = () => result({ a: [1, 1, 1] });
    const refused = (change, pattern) => {
      const b = a();
      change(b);
      const c = compareSides(side(a()), side(b));
      assert.equal(c.decision, "broken");
      assert.match(c.problems.join("\n"), pattern);
    };
    refused((b) => (b.suite.modelOverride = "claude-opus-5-6"), /model/);
    refused((b) => (b.suite.judgeModel = "claude-haiku-5-5"), /judge/);
    refused((b) => (b.claudeVersion = "2.1.400"), /Claude Code/);
    refused((b) => (b.cases[0].promptMarkdown = "Another prompt"), /a: the prompt or the graders differ/);
    refused((b) => (b.cases[0].graders[0].config.tool = "Task"), /a: the prompt or the graders differ/);
  });
});

test("results made with different evals folders are refused", () => {
  const from = (evals) => side({ result: result({ a: [1, 1, 1] }), meta: { evals } });
  const refused = compareSides(from({ commit: "1".repeat(40), dirty: false }), from({ commit: "2".repeat(40), dirty: true }));
  assert.equal(refused.decision, "broken");
  assert.match(refused.problems.join("\n"), /different evals folder \(commit 1111111, commit 2222222 with uncommitted changes\)/);
  // The hash decides when it is there: a later commit elsewhere changes no fixture.
  const same = compareSides(from({ commit: "1".repeat(40), dirty: false, hash: "abc" }), from({ commit: "2".repeat(40), dirty: false, hash: "abc" }));
  assert.equal(same.decision, "pass");
  assert.match(renderComparison(same).markdown, /from the same evals folder/);
  assert.equal(compareSides(from({ commit: "1".repeat(40), dirty: true, hash: "abc" }), from({ commit: "1".repeat(40), dirty: true, hash: "def" })).decision, "broken");
  assert.match(renderComparison(compareSides(side(result({ a: [1] })), side(result({ a: [1] })))).markdown, /Whether the fixtures were the same was not recorded/);
});

describe("the suite", () => {
  const many = (n, f) => result(Object.fromEntries(Array.from({ length: n }, (_, i) => [`case-${i}`, f(i)])));
  test("a small drop in most cases blocks although no case does", () => {
    const c = compareSides(side(many(20, () => [1, 1, 1])), side(many(20, (i) => (i % 4 ? [1, 1, 0.8] : [1, 1, 1]))));
    assert.equal(c.cases.filter((x) => x.status === "block").length, 0);
    assert.ok(c.suite.interval[1] < 0);
    assert.equal(c.suite.status, "block");
    assert.equal(c.decision, "block");
  });
  test("one lower case among many does not", () => {
    const c = compareSides(side(many(20, () => [1, 1, 1])), side(many(20, (i) => (i ? [1, 1, 1] : [1, 1, 0.5]))));
    assert.equal(c.suite.status, "ok");
    assert.equal(c.decision, "pass");
  });
  test("a few cases do not make a suite: the interval would be too narrow", () => {
    const c = compareSides(side(many(5, () => [1, 1, 1])), side(many(5, () => [1, 1, 0.8])));
    assert.equal(c.suite.status, "too few");
    assert.equal(c.decision, "pass");
  });
  // Only lower cases get extra runs. Counting those would pull them up and leave lucky cases as they are.
  test("uses the same first runs of every case, not the extra ones", () => {
    const first = side(result({ a: [1, 1, 1], b: [1, 1, 1] }), result({ a: repeat(7, 1) }, { startedAt: "2026-12-31T12:00:00.000Z" }));
    const now = side(result({ a: [1, 1, 0], b: [1, 1, 1] }), result({ a: repeat(7, 1) }, { startedAt: "2026-12-31T12:00:00.000Z" }));
    const c = compareSides(first, now);
    assert.equal(c.suite.runsPerCase, 3);
    assert.ok(Math.abs(c.suite.difference - -1 / 6) < 1e-9);
    assert.equal(c.cases[0].current.runs, 10);
    assert.deepEqual([c.suite.reference.full, c.suite.current.full, c.suite.current.runs], [6, 5, 6]);
  });
  test("the bootstrap interval is repeatable and holds the mean", () => {
    const d = [0, 0, -0.1, 0.05, -0.2, 0, 0.1];
    const mean = d.reduce((a, b) => a + b) / d.length;
    const [lo, hi] = bootstrapInterval(d);
    assert.deepEqual(bootstrapInterval(d), [lo, hi]);
    assert.ok(lo < mean && mean < hi);
    assert.deepEqual(bootstrapInterval([0, 0, 0]), [0, 0]);
  });
});

test("extra runs go to cases with a lower score or fewer full passes, and to no other", () => {
  const c = compareSides(
    side(result({ same: [1, 1, 1], lower: [1, 1, 1], fewer: [1, 0.8, 0.9], higher: [0.5, 1, 1] })),
    side(result({ same: [1, 1, 1], lower: [1, 1, 0.9], fewer: [0.9, 0.9, 0.9], higher: [1, 1, 1] })),
  );
  assert.deepEqual(casesForExtraRuns(c), ["fewer", "lower"]);
});

describe("what the gate can see", () => {
  test("failed runs that block a case that was steady before", () => {
    assert.equal(failedRunsToBlock(10), 5);
    assert.equal(failedRunsToBlock(5), 5);
    assert.equal(failedRunsToBlock(3), null);
  });
  test("the smallest drop it finds shrinks with more runs and grows with noise", () => {
    assert.equal(detectableDrop({ first: 3, extra: 0, sd: 0.1 }), null, "3 runs alone never block");
    const few = detectableDrop({ first: 6, extra: 0, sd: 0.1 });
    const more = detectableDrop({ first: 3, extra: 7, sd: 0.1 });
    const noisy = detectableDrop({ first: 3, extra: 7, sd: 0.25 });
    assert.ok(more < few, `${more} < ${few}`);
    assert.ok(noisy > more, `${noisy} > ${more}`);
    assert.ok(more > 0.05);
    assert.equal(detectableDrop({ first: 3, extra: 7, sd: 0.1 }), more);
  });
  test("steady cases never block by chance, noisy ones sometimes do", () => {
    assert.equal(falseBlockRate([[1, 1, 1, 1, 1, 1]], { first: 3, extra: 7 }), 0);
    const noisy = falseBlockRate(repeat(10, [0, 0, 0.5, 1, 1, 1]), { first: 3, extra: 7 });
    assert.ok(noisy > 0.05 && noisy < 1, String(noisy));
    assert.equal(falseSuiteBlockRate(repeat(12, [1, 1, 1]), { first: 3 }), 0);
    const suite = falseSuiteBlockRate(repeat(12, [0, 0, 0.5, 1, 1, 1]), { first: 3 });
    assert.ok(suite < 0.1, String(suite));
  });
});

// The scores of the 19 cases that were not the same in all 6 saved runs of 1.2.0 and 1.3.0
// (2026-12-31). The other 40 cases of that suite always scored the same.
const NOISY = [[0.8, 1, 1, 1, 1, 1], [0.833, 1, 1, 0.833, 1, 1], [1, 0.667, 1, 1, 1, 1], [0.917, 1, 0.917, 1, 0.917, 1], [1, 1, 0.8, 0.8, 0.8, 1], [0, 1, 1, 1, 1, 1], [0.6, 0.6, 0.6, 1, 1, 1], [1, 1, 1, 0.667, 1, 1], [1, 1, 0.667, 1, 1, 1], [1, 1, 0.8, 1, 1, 1], [0.6, 0.8, 0.6, 1, 1, 0.8], [1, 1, 1, 1, 0.8, 1], [0.667, 0.667, 0.667, 1, 1, 1], [0.333, 0.333, 0.333, 1, 1, 1], [1, 1, 0.8, 1, 1, 1], [1, 1, 0.75, 1, 1, 1], [0.5, 0.75, 0.75, 0.75, 0.75, 1], [0.8, 0.8, 1, 1, 0.8, 0.4], [1, 1, 1, 1, 0.667, 1]];
test("the planned comparison blocks an unchanged version in about 1 of 10 comparisons", () => {
  const rate = falseBlocks([...NOISY, ...repeat(40, [1])], { first: 3, extra: 7, rounds: 2000 });
  assert.ok(rate.any > 0.05 && rate.any < 0.135, JSON.stringify(rate));
  assert.ok(rate.any >= Math.max(rate.cases, rate.suite) && rate.any <= rate.cases + rate.suite, JSON.stringify(rate));
});

test("the trigger set keeps noticing and routing apart", () => {
  const graders = (started, own) => [{ name: "started", passed: started }, { name: "own-skill", passed: own }];
  const s = side(result({ "trigger-yes-a": [run(1, { graders: graders(true, true) }), run(0.5, { graders: graders(true, false) })], "own-work": [run(0, { graders: graders(false, false) })] }));
  assert.deepEqual(triggerShares(s), [{ name: "started", cases: 1, runs: 2, passed: 2 }, { name: "own-skill", cases: 1, runs: 2, passed: 1 }]);
  assert.deepEqual(triggerShares(s, { runs: 1 }).map((g) => g.passed), [1, 1]);
  const { markdown } = renderComparison(compareSides(s, s));
  assert.match(markdown, /\| Trigger set, runs that passed `started` \| 2 of 2 \| 2 of 2 \| 0\.00 \|\n\| Trigger set, runs that passed `own-skill` \| 1 of 2 \| 1 of 2 \| 0\.00 \|/);
});

test("share of passed runs per grader name that many cases use", () => {
  const cases = Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`c${i}`, [1, i === 0 ? 0 : 1, 1]]));
  const s = side(result(cases));
  assert.deepEqual(graderShares(s, { minCases: 5 }), [
    { name: "content", cases: 6, runs: 18, passed: 17 },
    { name: "started", cases: 6, runs: 18, passed: 17 },
  ]);
  assert.deepEqual(graderShares(s, { minCases: 7 }), []);
});

describe("report", () => {
  const meta = (commit, version, more = {}) => ({ commit, version, dirty: false, edition: "full", skills: [], ...more });
  const version = (letter, name, first, extra) =>
    side({ result: result(first, { costUsd: 1 }), meta: meta(letter.repeat(40), name) }, { result: result(extra, { startedAt: "2026-12-31T12:00:00.000Z", costUsd: 0.5 }), meta: meta(letter.repeat(40), name) });
  const old = version("a", "1.3.0", { steady: [1, 1, 1], down: repeat(3, 1), noisy: [1, 1, 1], up: [0.9, 0.9, 1] }, { down: repeat(7, 1), noisy: repeat(7, 1) });
  const now = version("b", "1.3.1", { steady: [1, 1, 1], down: repeat(3, 0.5), noisy: [1, 1, 0.9], up: [1, 1, 1] }, { down: repeat(7, 0.5), noisy: repeat(7, 1) });
  const plan = { first: 3, extra: 7 };
  const { markdown, text } = renderComparison(compareSides(old, now, plan));
  test("names both commits, the models, the runs, the cost and every lower case", () => {
    for (const s of ["a".repeat(40), "b".repeat(40), "claude-haiku-5-5", "claude-sonnet-5-6", "2.1.358", "$3.00", "3 runs per case"]) assert.ok(markdown.includes(s), `${s} in\n${markdown}`);
    assert.match(markdown, /^## 2026-12-31: 1\.3\.1 against 1\.3\.0/);
    assert.match(markdown, /\| `down` \| 1\.00 \| 0\.50 \| -0\.50 \| <0\.001 \| .*BLOCK/);
    assert.match(markdown, /\| `noisy` \| 1\.00 \| 0\.99 \| -0\.01 \| 0\.500 \| .*lower, within noise/);
    assert.match(markdown, /`up`/);
    assert.match(markdown, /`steady`/);
  });
  test("says that it does not find every drop, how large a drop it finds, and how often it blocks for nothing", () => {
    assert.match(markdown, /clear drops, not every drop/);
    assert.match(markdown, /drop of about 0\.\d\d/);
    assert.match(markdown, /this plan would still block about \d+ of 100 comparisons/);
    assert.match(markdown, /3 runs a side, and 7 more for the cases that are lower/);
  });
  test("describes the planned runs, not only those that were made", () => {
    const early = [{ a: [1, 1, 0.8] }, { a: [1, 0.8, 1] }].map((r) => side(result(r)));
    assert.match(renderComparison(compareSides(...early, plan)).text, /Planned: 3 runs a side, and 7 more .* 5 of 10 runs/);
    assert.match(renderComparison(compareSides(...early, { first: 3, extra: 0 })).text, /3 runs a side and no extra runs; 3 runs a side are too few to block a case/);
    const single = [{ a: [1] }, { a: [1] }].map((r) => side(result(r)));
    assert.match(renderComparison(compareSides(...single, { first: 1, extra: 0 })).text, /Planned: 1 run a side and no extra runs; 1 run a side is too few to block a case/);
  });
  test("a certain drop that is too small to block has its own label", () => {
    const c = compareSides(side(result({ a: repeat(10, 1) })), side(result({ a: repeat(10, 0.95) })));
    const r = renderComparison(c);
    assert.match(r.markdown, /\| `a` \| .* \| <0\.001 \| .* \| lower, small \|/);
    assert.match(r.text, /1 case lower for certain, by 0\.05 or less/);
    assert.doesNotMatch(r.text, /within noise/);
  });
  test("names the command and the filter it was asked for", () => {
    const r = renderComparison(compareSides(old, now, plan), { command: "node scripts/run-evals.mjs --compare 7fc7a4b --case 'f*'", filter: "cases `f*`" });
    assert.match(r.markdown, /`node scripts\/run-evals\.mjs --compare 7fc7a4b --case 'f\*'`/);
    assert.match(r.markdown, /\*\*Only a part of the suite:\*\* cases `f\*`/);
    assert.doesNotMatch(markdown, /Only a part/);
  });
  test("follows the house style and ends in the decision", () => {
    assert.doesNotMatch(markdown, /\u2014/);
    assert.match(text, /BLOCK/);
  });
  test("says so when a commit was not recorded or the tree was dirty", () => {
    const { markdown: m } = renderComparison(compareSides(side(result({ a: [1, 1, 1] })), side({ result: result({ a: [1, 1, 1] }), meta: meta("c".repeat(40), "1.3.1", { dirty: true }) })));
    assert.match(m, /commit not recorded/);
    assert.match(m, /uncommitted changes/);
  });
});

// ---------------------------------------------------------------------------
// The runner, on a small repository with a stand-in for `claude`, so that nothing is spent.

const posix = { skip: process.platform === "win32" && "the stand-in for claude is a shell script" };
describe("run-evals", posix, () => {
  const dir = mkdtempSync(join(tmpdir(), "uxg-gate-"));
  const repo = join(dir, "repo");
  const bin = join(dir, "bin");
  const git = (...args) => {
    const r = spawnSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: repo, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  const write = (path, text) => {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), text);
  };
  const evals = (args, env = {}) => {
    const r = spawnSync("node", [join(repo, "scripts", "run-evals.mjs"), ...args], {
      cwd: repo,
      encoding: "utf8",
      // The runner leaves its copies for a look; here they go with the test's own folder.
      env: { ...process.env, TMPDIR: join(dir, "tmp"), PATH: `${bin}${delimiter}${process.env.PATH}`, FAKE_LOG: join(dir, "calls.log"), ...env },
    });
    return { status: r.status, out: r.stdout + r.stderr };
  };
  const calls = () => (existsSync(join(dir, "calls.log")) ? readFileSync(join(dir, "calls.log"), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : []);
  const forget = () => rmSync(join(dir, "calls.log"), { force: true });
  let first;

  before(() => {
    // The stand-in scores every case 1. A skill with the word WORSE in it scores 0.5 on case "alpha".
    // FAKE_STEPS says by the number of the call what goes wrong in it: "die" ends without a result,
    // "errors" gives that many broken runs of a case, "only" stops early after those cases, "cost" is the bill.
    // "stop" hits the cost limit in the middle of a case: { beta: 2 } makes 2 runs of beta, the second without
    // its judges, and no later case. The files have the format of real ones, see KEYS.
    mkdirSync(join(dir, "tmp"));
    mkdirSync(bin, { recursive: true });
    writeFileSync(join(bin, "claude.mjs"), `
import { appendFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const a = process.argv.slice(2);
if (a[0] === "--version") { console.log("9.9.9 (Claude Code)"); process.exit(0); }
const at = (f) => a[a.indexOf(f) + 1];
const target = a[2];
const cases = readdirSync(join(target, "evals"), { withFileTypes: true }).filter((e) => e.isDirectory() && existsSync(join(target, "evals", e.name, "prompt.md"))).map((e) => e.name)
  .filter((n) => !a.includes("--case") || new RegExp("^" + at("--case").replaceAll("*", ".*") + "$").test(n));
const step = JSON.parse(process.env.FAKE_STEPS ?? "{}")[existsSync(process.env.FAKE_LOG) ? readFileSync(process.env.FAKE_LOG, "utf8").trim().split("\\n").length : 0] ?? {};
const skill = readFileSync(join(target, "skills", "making-things", "SKILL.md"), "utf8");
appendFileSync(process.env.FAKE_LOG, JSON.stringify({ args: a, cases, skill: skill.trim(), prompt: cases.includes("alpha") ? readFileSync(join(target, "evals", "alpha", "prompt.md"), "utf8") : "", files: readdirSync(target) }) + "\\n");
if (step.die) { console.log("Error: plugin failed to load"); process.exit(1); }
const [last, made] = Object.entries(step.stop ?? {})[0] ?? [];
const partial = step.only || last ? "cost_ceiling" : process.env.FAKE_PARTIAL;
const runs = Number(at("--runs"));
const startedAt = new Date().toISOString();
const score = (n) => (n === "alpha" && skill.includes("WORSE") ? 0.5 : 1);
const oneRun = (name, i) => {
  const skipped = name === last && i === made - 1;
  return {
    score: score(name), passed: score(name) === 1, turns: 2, costUsd: 0.01, judgeCostUsd: 0, durationSeconds: 1, startedAt,
    error: i < (step.errors?.[name] ?? 0) ? "API Error" : null, tracePath: "/tmp/claude-eval-x/out/trace.jsonl", skippedPaidGraders: skipped,
    graders: [{ name: "started", passed: score(name) === 1, weight: 1, explanation: "", withOnly: false, scored: true }, ...(skipped ? [{ name: "content", passed: false, weight: 1, explanation: "skipped: cost ceiling", withOnly: false, scored: true }] : [])],
  };
};
writeFileSync(at("--json"), JSON.stringify({
  schemaVersion: 1, claudeVersion: "9.9.9", startedAt, durationSeconds: 1, costUsd: step.cost ?? 0.25,
  partial: !!partial, partialReason: partial,
  suite: { root: target, ablation: at("--ablation"), modelOverride: at("--model"), judgeModel: at("--judge-model"), threshold: Number(at("--threshold")), concurrency: Number(at("-j")), plugins: [{ name: "x", version: "1", path: target }] },
  cases: cases.filter((n) => (step.only?.includes(n) ?? true) && (!last || n <= last)).map((name) => ({
    name, dir: "evals/" + name, source: "prose", promptMarkdown: "p", runsPerCase: ${OWN_RUNS}, timeoutSeconds: 300, maxTurns: 8, graders: [],
    arms: { with: Array.from({ length: name === last ? made : runs }, (_, i) => oneRun(name, i)) }, aggregates: {},
  })),
  aggregates: {},
}));
process.exit(partial ? 2 : 0);
`);
    writeFileSync(join(bin, "claude"), `#!/bin/sh\nexec node "${join(bin, "claude.mjs")}" "$@"\n`);
    chmodSync(join(bin, "claude"), 0o755);

    mkdirSync(repo);
    git("init", "-q", "-b", "main");
    mkdirSync(join(repo, "scripts", "lib"), { recursive: true });
    for (const f of ["run-evals.mjs", "prepare-eval-harness.mjs", "lib/eval-gate.mjs"]) cpSync(join(ROOT, "scripts", f), join(repo, "scripts", f));
    write("package.json", '{"type":"module","version":"0.1.0"}');
    write(".gitignore", "/results/\nevals/*/harness/\n");
    write(".claude-plugin/plugin.json", '{"name":"x","version":"0.1.0","hooks":"./hooks/h.json"}');
    write("hooks/h.json", "{}");
    write("skills/making-things/SKILL.md", "Version one.\n");
    write("evals/alpha/prompt.md", "---\ntags: [quick]\n---\nOld prompt.\n");
    write("evals/beta/prompt.md", "Do it.\n");
    write("evals/figma-link-review/prompt.md", "Look.\n");
    git("add", "-A");
    git("commit", "-qm", "one");
    first = git("rev-parse", "HEAD");
    write("skills/making-things/SKILL.md", "Version two, WORSE.\n");
    write("evals/alpha/prompt.md", "---\ntags: [quick]\n---\nNew prompt.\n");
    git("commit", "-qam", "two");
  });
  after(() => rmSync(dir, { recursive: true, force: true }));

  test("records what was measured next to the result", () => {
    forget();
    const r = evals([]);
    assert.equal(r.status, 0, r.out);
    const meta = JSON.parse(readFileSync(join(repo, "results", "full.meta.json"), "utf8"));
    const head = git("rev-parse", "HEAD");
    assert.equal(meta.commit, head);
    assert.equal(meta.dirty, false);
    assert.equal(meta.edition, "full");
    assert.equal(meta.model, "claude-haiku-5-5");
    assert.equal(meta.judgeModel, "claude-sonnet-5-6");
    assert.equal(meta.runs, 3);
    assert.equal(meta.claudeVersion, "9.9.9");
    assert.match(meta.date, /^\d{4}-\d{2}-\d{2}T/);
    assert.deepEqual(meta.skills, ["making-things"]);
    assert.match(r.out, new RegExp(`^full, claude-haiku-5-5, judge claude-sonnet-5-6, Claude Code 9\\.9\\.9: \\$0\\.25, 0 min, commit ${head.slice(0, 7)}, 3 runs per case, \\d{4}-\\d{2}-\\d{2}`, "m"));
    // The result file is what claude wrote.
    checkFormat(JSON.parse(readFileSync(join(repo, "results", "full.json"), "utf8")));
    assert.match(meta.pluginHash, /^[0-9a-f]{12}$/);
  });

  test("refuses uncommitted changes in what it measures, unless told otherwise", () => {
    write("skills/making-things/SKILL.md", "Half an idea.\n");
    try {
      forget();
      const refused = evals([]);
      assert.equal(refused.status, 2, refused.out);
      assert.match(refused.out, /skills\/making-things\/SKILL\.md/);
      assert.match(refused.out, /--allow-dirty/);
      assert.equal(calls().length, 0);
      const allowed = evals(["--allow-dirty"]);
      assert.equal(allowed.status, 0, allowed.out);
      assert.match(allowed.out, /commit [0-9a-f]{7} with uncommitted changes/);
      assert.equal(JSON.parse(readFileSync(join(repo, "results", "full.meta.json"), "utf8")).dirty, true);
      assert.equal(calls()[0].skill, "Half an idea.");
    } finally {
      git("checkout", "-q", "--", "skills");
    }
  });

  test("changes elsewhere do not matter", () => {
    write("README.md", "Notes.\n");
    try {
      assert.equal(evals([]).status, 0);
    } finally {
      rmSync(join(repo, "README.md"));
    }
  });

  test("--ref measures the old plugin with today's evals", () => {
    forget();
    const r = evals(["--ref", first.slice(0, 8), "--case", "alpha"]);
    assert.equal(r.status, 0, r.out);
    const [call] = calls();
    assert.equal(call.skill, "Version one.");
    assert.match(call.prompt, /New prompt/);
    assert.deepEqual(call.cases, ["alpha"]);
    const file = join(repo, "results", `full-${first.slice(0, 7)}.meta.json`);
    assert.equal(JSON.parse(readFileSync(file, "utf8")).commit, first);
  });

  test("an unknown ref is an error, not a run", () => {
    forget();
    const r = evals(["--ref", "no-such-ref"]);
    assert.equal(r.status, 2);
    assert.match(r.out, /no-such-ref/);
    assert.equal(calls().length, 0);
  });

  test("--dry-run prints the command lines and the cases, and spends nothing", () => {
    forget();
    const r = evals(["--compare", first, "--dry-run"]);
    assert.equal(r.status, 0, r.out);
    assert.equal(calls().length, 0);
    assert.equal(r.out.match(/^claude plugin eval /gm).length, 2);
    assert.match(r.out, /3 cases: alpha, beta, figma-link-review/);
    const one = evals(["--dry-run", "--tag", "quick"]);
    assert.match(one.out, /1 case: alpha/);
    assert.match(evals(["--dry-run", "--case", "b*"]).out, /1 case: beta/);
  });

  test("--compare gives lower cases more runs, decides, and writes a table", () => {
    forget();
    const r = evals(["--compare", first]);
    assert.equal(r.status, 1, r.out);
    const all = calls();
    assert.deepEqual(all.map((c) => [c.args[c.args.indexOf("--runs") + 1], c.cases.length, c.skill.includes("WORSE")]), [["3", 3, false], ["3", 3, true], ["7", 1, false], ["7", 1, true]]);
    assert.deepEqual(all[2].cases, ["alpha"]);
    assert.match(r.out, /BLOCK/);
    const folder = join(repo, "results", readdirSync(join(repo, "results")).find((f) => f.startsWith("compare-")));
    const table = readFileSync(join(folder, "comparison.md"), "utf8");
    assert.match(table, /\| `alpha` \| 1\.00 \| 0\.50 \| -0\.50 \|.*10 of 10 to 0 of 10.*BLOCK/);
    // The same decision from the files, without a call.
    forget();
    const again = evals(["--from", folder]);
    assert.equal(again.status, 1, again.out);
    assert.equal(calls().length, 0);
    const files = ["reference", "current"].map((s) => [join(folder, `${s}.json`), join(folder, `${s}-extra.json`)].join(","));
    assert.equal(evals(["--from", ...files]).status, 1);
    // The first runs of both sides say the same with less certainty, and the other way round nothing is lower.
    assert.equal(evals(["--from", join(folder, "current.json"), join(folder, "reference.json")]).status, 0);
  });

  test("a comparison that hits the cost limit stops and is never a pass", () => {
    forget();
    const r = evals(["--compare", first], { FAKE_PARTIAL: "cost_ceiling" });
    assert.equal(r.status, 2, r.out);
    assert.match(r.out, /cost_ceiling/);
    assert.ok(calls().length <= 2);
  });

  // What each call got: runs, side (the reference is the version without WORSE) and cases.
  const made = () => calls().map((c) => [Number(c.args[c.args.indexOf("--runs") + 1]), c.skill.includes("WORSE") ? "current" : "reference", c.cases.join(",")]);
  const everything = "alpha,beta,figma-link-review";
  const compare = (name, args, steps) => {
    forget();
    const folder = join("results", name);
    return { folder, ...evals(["--compare", first, "--out", folder, ...args], { FAKE_STEPS: JSON.stringify(steps ?? {}) }) };
  };
  // Pastes the printed commands into a shell, the way a reader does.
  const paste = (out) => {
    const lines = out.split("\n").filter((l) => /^ {2}node \S*run-evals\.mjs /.test(l));
    assert.ok(lines.length > 1, out);
    forget();
    const env = { ...process.env, TMPDIR: join(dir, "tmp"), PATH: `${bin}${delimiter}${process.env.PATH}`, FAKE_LOG: join(dir, "calls.log") };
    return lines.map((l) => {
      const r = spawnSync("sh", ["-c", l], { cwd: repo, encoding: "utf8", env });
      return { status: r.status, out: r.stdout + r.stderr };
    }).at(-1);
  };

  test("a claude that ends without a result is exit 2, which is not a score below the threshold", () => {
    forget();
    const r = evals(["--out", join("results", "none.json")], { FAKE_STEPS: JSON.stringify({ 0: { die: true } }) });
    assert.equal(r.status, 2, r.out);
    assert.match(r.out, /No result file\. .*plugin failed to load/);
  });

  test("a claude that ends without a result is a broken comparison, not a block", () => {
    const at = (n) => compare(`dies-at-${n}`, [], { [n]: { die: true } });
    const early = at(0);
    assert.equal(early.status, 2, early.out);
    assert.match(early.out, /Stopped: claude ended without a result for the reference version/);
    assert.ok(existsSync(join(repo, early.folder, "comparison.md")));
    const late = at(2);
    assert.equal(late.status, 2, late.out);
    assert.match(readFileSync(join(repo, late.folder, "comparison.md"), "utf8"), /alpha: lower after the first 3 runs, and the extra runs that decide are missing/);
    assert.match(late.out, /Missing: 7 runs of the reference version \(1 case\) and 7 runs of the current version \(1 case\)/);
    assert.match(late.out, /Spent: \$0\.50 of \$80\.00/);
    // For both, the printed commands complete it.
    const after = [paste(early.out), paste(late.out)];
    assert.deepEqual(made(), [[7, "reference", "alpha"], [7, "current", "alpha"]]);
    assert.equal(after[1].status, 1, after[1].out);
    // The first runs show a lower case, so the first answer is what to run next.
    assert.equal(after[0].status, 2, after[0].out);
    assert.equal(paste(after[0].out).status, 1);
  });

  test("runs that stop with an error are repeated, with the extra runs when the case is lower", () => {
    const r = compare("errors", [], { 1: { errors: { alpha: 1, beta: 1 } } });
    assert.deepEqual(made(), [[3, "reference", everything], [3, "current", everything], [8, "current", "alpha"], [7, "reference", "alpha"], [1, "current", "beta"]]);
    assert.equal(r.status, 1, r.out);
    assert.match(r.out, /alpha: 1\.00 to 0\.50 \(10 and 10 runs/);
  });

  test("one error costs one repeated run, and then there is a decision", () => {
    const r = compare("one-error", ["--extra-runs", "0"], { 1: { errors: { beta: 1 } } });
    assert.deepEqual(made(), [[3, "reference", everything], [3, "current", everything], [1, "current", "beta"]]);
    assert.equal(r.status, 0, r.out);
    assert.match(r.out, /^Round 2 of at most 4: 1 run of the current version \(1 case\)\.\nAgain, because runs stopped with an error or are missing: beta\.$/m);
    assert.match(r.out, /^current-extra, 1 run of 1 case:$/m);
    checkFormat(JSON.parse(readFileSync(join(repo, r.folder, "current-extra.json"), "utf8")));
  });

  test("the message before a round says what the round buys", () => {
    // Call 2 is the current version's extra round of alpha: 7 more runs and 1 for the error in its first runs.
    const r = compare("messages", [], { 1: { errors: { alpha: 1 } }, 2: { errors: { alpha: 1 } } });
    assert.deepEqual(made().slice(2), [[8, "current", "alpha"], [7, "reference", "alpha"], [1, "current", "alpha"]]);
    assert.equal(r.status, 1, r.out);
    const messages = (out) => out.split("\n").filter((l) => /^(Round|Lower after|Again)/.test(l));
    assert.deepEqual(messages(r.out), [
      "Round 2 of at most 4: 7 runs of the reference version (1 case) and 8 runs of the current version (1 case).",
      "Lower after the first 3 runs, so 7 more on both sides: alpha.",
      "Again, because runs stopped with an error or are missing: alpha.",
      "Round 3 of at most 4: 1 run of the current version (1 case).",
      "Again, because runs stopped with an error or are missing: alpha.",
    ]);
    assert.deepEqual(messages(compare("messages-lower", []).out), [
      "Round 2 of at most 4: 7 runs of the reference version (1 case) and 7 runs of the current version (1 case).",
      "Lower after the first 3 runs, so 7 more on both sides: alpha.",
    ]);
    // Without extra runs, a lower case with an error gets back the one that is missing.
    assert.deepEqual(messages(compare("messages-none", ["--extra-runs", "0"], { 1: { errors: { alpha: 1 } } }).out), [
      "Round 2 of at most 4: 1 run of the current version (1 case).",
      "Again, because runs stopped with an error or are missing: alpha.",
    ]);
  });

  test("--runs 1 and --runs 2 are two calls, like --runs 3", () => {
    for (const n of [1, 2]) {
      const r = compare(`runs-${n}`, ["--runs", String(n), "--extra-runs", "0"]);
      assert.deepEqual(made(), [[n, "reference", everything], [n, "current", everything]]);
      assert.equal(r.status, 0, r.out);
      assert.equal(evals(["--from", r.folder]).status, 0);
    }
  });

  test("a run that never works does not go on for ever", () => {
    const broken = { errors: { beta: 9 } };
    const r = compare("never", ["--extra-runs", "0"], { 1: broken, 2: broken, 3: broken, 4: broken, 5: broken });
    assert.equal(calls().length, 5);
    assert.equal(r.status, 2, r.out);
    assert.match(r.out, /beta: 12 runs of the current version stopped with an error \(API Error\), 3 more needed/);
  });

  test("a comparison that was stopped by a cost limit can be completed with the printed commands", () => {
    // The current version stops with two of three cases not started.
    const r = compare("stopped", ["--extra-runs", "0"], { 1: { only: ["alpha"] } });
    assert.equal(r.status, 2, r.out);
    assert.match(r.out, /Stopped: the current version stopped early \(cost_ceiling\)/);
    const end = paste(r.out);
    assert.deepEqual(made(), [[3, "current", "beta,figma-link-review"]]);
    assert.equal(end.status, 0, end.out);
    assert.doesNotMatch(end.out, /incomplete/);
  });

  test("so can one that stopped in the middle of a case, on either side", () => {
    // 1 of 3 runs of beta is good, 1 had no judges, 1 did not start.
    const current = compare("mid-current", ["--extra-runs", "0"], { 1: { stop: { beta: 2 } } });
    assert.equal(current.status, 2, current.out);
    assert.match(current.out, /Missing: 5 runs of the current version \(2 cases\)/);
    const end = paste(current.out);
    assert.deepEqual(made(), [[3, "current", "figma-link-review"], [2, "current", "beta"]]);
    assert.equal(end.status, 0, end.out);

    // The reference stops, so the current version never starts. alpha turns out lower, which takes a second round.
    const reference = compare("mid-reference", [], { 0: { stop: { beta: 1 } } });
    const once = paste(reference.out);
    assert.deepEqual(made(), [[3, "reference", "beta,figma-link-review"], [3, "current", everything]]);
    const twice = paste(once.out);
    assert.deepEqual(made(), [[7, "reference", "alpha"], [7, "current", "alpha"]]);
    assert.equal(twice.status, 1, twice.out);

    // In the extra runs too: 3 of 7 made, the third without its judges.
    const extra = compare("mid-extra", [], { 3: { stop: { alpha: 3 } } });
    const last = paste(extra.out);
    assert.deepEqual(made(), [[5, "current", "alpha"]]);
    assert.equal(last.status, 1, last.out);
  });

  test("the commands for uncommitted work measure the working tree, and notice when it changed", () => {
    const skill = "skills/making-things/SKILL.md";
    const draft = (text, ...args) => {
      write(skill, text);
      return compare(...args);
    };
    try {
      const steps = { 1: { errors: { beta: 1 } }, 2: { die: true } };
      const r = draft("Draft A.\n", "draft", ["--allow-dirty"], steps);
      assert.equal(r.status, 2, r.out);
      assert.match(r.out, /--allow-dirty --case beta --runs 1 --out \S+current-extra\.json/);
      assert.match(r.out, /The current version has uncommitted changes, so its command measures the working tree as it is then/);
      // A new test of the scripts is not what an agent loads.
      write("scripts/test/x.test.mjs", "// new\n");
      const same = paste(r.out);
      assert.equal(calls()[0].skill, "Draft A.");
      assert.equal(same.status, 0, same.out);

      const edited = draft("Draft A.\n", "draft-edited", ["--allow-dirty"], steps);
      write(skill, "Draft B.\n");
      const mixed = paste(edited.out);
      assert.equal(calls()[0].skill, "Draft B.");
      assert.equal(mixed.status, 2, mixed.out);
      assert.match(mixed.out, /current version: the plugin had uncommitted changes and was edited between its files/);

      // Also when the draft is gone and the same commit is measured clean.
      const gone = draft("Draft A.\n", "draft-gone", ["--allow-dirty"], steps);
      git("checkout", "-q", "--", "skills");
      const clean = paste(gone.out);
      assert.equal(clean.status, 2);
      assert.match(clean.out, /edited between its files/);
    } finally {
      rmSync(join(repo, "scripts", "test"), { recursive: true, force: true });
      git("checkout", "-q", "--", "skills");
    }
    // Clean commits need no such note.
    assert.doesNotMatch(compare("clean", [], { 1: { die: true } }).out, /uncommitted/);
  });

  test("the total cost limit covers both versions and all rounds, and lowers the limit of each call", () => {
    const limits = () => calls().map((c) => c.args[c.args.indexOf("--max-cost-usd") + 1]);
    const r = compare("limit", ["--max-total-cost-usd", "10", "--max-cost-usd", "6"], { 0: { cost: 4.5 }, 1: { cost: 3 }, 2: { cost: 2.5 } });
    assert.deepEqual(limits(), ["6.00", "5.50", "2.50"]);
    assert.equal(r.status, 2, r.out);
    assert.match(r.out, /Stopped: the cost limit of \$10\.00 for the whole comparison is used up\. Spent: \$10\.00 of \$10\.00\./);
    assert.match(r.out, /Missing: 7 runs of the current version \(1 case\)\./);
    assert.match(r.out, /lower, needs 7 more runs alpha: 1\.00 to 0\.50 \(10 and 3 runs/);
    assert.doesNotMatch(r.out, /BLOCK/);
    const end = paste(r.out);
    assert.deepEqual(made(), [[7, "current", "alpha"]]);
    assert.equal(end.status, 1, end.out);
    assert.equal(evals(["--max-total-cost-usd", "5"]).status, 2, "one run has no total");
    assert.equal(evals(["--compare", first, "--max-total-cost-usd", "0"]).status, 2);
  });

  test("a folder with results is not written over", () => {
    compare("twice", ["--extra-runs", "0"]);
    const r = compare("twice", ["--extra-runs", "0"]);
    assert.equal(r.status, 2);
    assert.match(r.out, /already holds results/);
    assert.equal(calls().length, 0);
  });

  test("a lower case with 3 runs is unfinished for --from too, unless no extra runs were wanted", () => {
    const { folder } = compare("three", ["--extra-runs", "0"]);
    assert.equal(evals(["--from", folder]).status, 0, "the record says that none were wanted");
    const files = [join(folder, "reference.json"), join(folder, "current.json")];
    const r = evals(["--from", ...files, "--extra-runs", "7"]);
    assert.equal(r.status, 2, r.out);
    assert.match(r.out, /Missing: 7 runs of the reference version/);
    // The two files stay where they are, and the new ones join them.
    const end = paste(r.out);
    assert.equal(end.status, 1, end.out);
    assert.match(r.out, /--from \S+reference\.json,\S+reference-extra\.json \S+current\.json,\S+current-extra\.json --extra-runs 7/);
  });

  test("the table says which command and which cases", () => {
    const { folder } = compare("filter", ["--case", "a*", "--extra-runs", "0"]);
    const table = () => readFileSync(join(repo, folder, "comparison.md"), "utf8");
    const expected = new RegExp(`\`node scripts/run-evals\\.mjs --compare ${first} --case 'a\\*' --extra-runs 0\``);
    assert.match(table(), expected);
    assert.match(table(), /Only a part of the suite:\*\* cases `a\*`/);
    evals(["--from", folder]);
    assert.match(table(), expected);
    assert.match(table(), /Only a part of the suite:\*\* cases `a\*`/);
  });

  test("the first file of a side says what was compared, not the extra one", () => {
    const folder = join("results", "order");
    const save = (name, cases, meta) => {
      write(join(folder, `${name}.json`), JSON.stringify(result(cases)));
      write(join(folder, `${name}.meta.json`), JSON.stringify(meta));
    };
    const all = { runner: "node scripts/run-evals.mjs --ref old", filter: { case: null, tag: null } };
    const some = { runner: "node scripts/run-evals.mjs --ref old --case alpha", filter: { case: "alpha", tag: null } };
    save("reference", { alpha: repeat(3, run(1)), beta: repeat(3, run(1)) }, all);
    save("reference-extra", { alpha: repeat(7, run(0.5)) }, some);
    save("current", { alpha: repeat(3, run(1)), beta: repeat(3, run(1)) }, all);
    save("current-extra", { alpha: repeat(7, run(0.5)) }, some);
    const r = evals(["--from", folder]);
    assert.equal(r.status, 0, r.out);
    const table = readFileSync(join(repo, folder, "comparison.md"), "utf8");
    assert.match(table, /Mean score, 2 cases \| 1\.00 \| 1\.00 \|/);
    assert.doesNotMatch(table, /Only a part of the suite/);
  });

  test("--case takes a list of names", () => {
    forget();
    assert.equal(evals(["--case", "alpha,beta"]).status, 0);
    assert.deepEqual(calls()[0].cases, ["alpha", "beta"]);
    assert.equal(calls()[0].args.includes("--case"), false);
    assert.match(evals(["--case", "alpha,gamma"]).out, /No case named gamma/);
  });

  test("a changed fixture between the two versions is noticed, a changed document is not", () => {
    const measure = (name, ...args) => evals([...args, "--allow-dirty", "--out", join("results", "fixtures", name)]);
    measure("reference.json", "--ref", first, "--case", "beta");
    try {
      write("evals/README.md", "Notes.\n");
      measure("current.json", "--case", "beta");
      assert.equal(evals(["--from", join("results", "fixtures")]).status, 0);
      write("evals/fixtures/page.html", "<p>New</p>\n");
      measure("current.json", "--case", "beta");
      const r = evals(["--from", join("results", "fixtures")]);
      assert.equal(r.status, 2, r.out);
      assert.match(r.out, /different evals folder/);
    } finally {
      rmSync(join(repo, "evals", "README.md"));
      rmSync(join(repo, "evals", "fixtures"), { recursive: true });
    }
  });

  test("prints started and own-skill of the trigger set as two lines", () => {
    const graders = (own) => [{ name: "started", passed: true }, { name: "own-skill", passed: own }];
    const of = (own) => result({ "trigger-yes-a": repeat(3, run(1, { graders: graders(true) })), "trigger-yes-b": repeat(3, run(1, { graders: graders(own) })), work: repeat(3, run(1, { graders: [{ name: "own-skill", passed: false }] })) });
    const files = [["a.json", of(true)], ["b.json", of(false)]].map(([name, r]) => {
      writeFileSync(join(dir, name), JSON.stringify(r));
      return join(dir, name);
    });
    const r = evals(["--from", ...files]);
    assert.match(r.out, /^Trigger set, first runs passed:\n {2}started +reference 6 of 6 \(100%, 2 cases\); current 6 of 6 \(100%, 2 cases\)\n {2}own-skill +reference 6 of 6 \(100%, 2 cases\); current 3 of 6 \(50%, 2 cases\)$/m);
  });

  test("without a total, --max-cost-usd covers the whole comparison", () => {
    forget();
    evals(["--compare", first, "--max-cost-usd", "2"]);
    assert.deepEqual(calls().map((c) => c.args[c.args.indexOf("--max-cost-usd") + 1]), ["2.00", "1.75", "1.50", "1.25"]);
  });
});

// Older versions have other files: 1.2.0 keeps its commands and hooks in .claude-plugin/.
describe("older versions of this repository", posix, () => {
  const has = (ref) => spawnSync("git", ["cat-file", "-e", `${ref}^{commit}`], { cwd: ROOT }).status === 0;
  for (const ref of ["554e8cd", "7fc7a4b"]) {
    test(`${ref} can be prepared`, { skip: !has(ref) && "a shallow clone does not have this commit" }, () => {
      const r = spawnSync("node", [RUNNER, "--ref", ref, "--dry-run"], { cwd: ROOT, encoding: "utf8" });
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.match(r.stdout, /^claude plugin eval /m);
      const copy = /plugin copy: (.*)/i.exec(r.stdout)[1];
      const harness = join(copy, "evals", "figma-link-review", "harness");
      const manifest = JSON.parse(readFileSync(join(harness, ".claude-plugin", "plugin.json"), "utf8"));
      for (const key of ["hooks", "commands", "agents"]) for (const p of [manifest[key] ?? []].flat()) assert.ok(existsSync(join(harness, p)), `${ref}: ${p}`);
      assert.ok(existsSync(join(harness, ".mcp.json")));
      rmSync(dirname(copy), { recursive: true, force: true });
    });
  }
});
