// The release gate's arithmetic: are the eval scores of one version clearly lower
// than those of another? Pure functions on result objects of `claude plugin eval
// --json`; scripts/run-evals.mjs does the running, reading and writing.
//
// Per case: a one-sided permutation test on the run scores. For the suite: a
// bootstrap interval over the cases. Random numbers start from a fixed seed, so
// the same files always give the same answer.

/**
 * Both versions run every case `first` times, and the cases in which the new one is
 * lower `extra` times more. A case blocks when its mean over all runs is lower by more
 * than `margin` and p is under `alpha`. Every noisy case is another chance to block for
 * nothing: on the saved 1.2.0 and 1.3.0 runs (59 cases), an unchanged version was
 * blocked in 43 of 100 simulated comparisons with an alpha of 0.10 and in 12 with 0.02.
 * The suite needs `suiteCases` cases before it can block: with few, the bootstrap
 * interval is too narrow (with 5 cases drawn twice from the same 1.2.0 and 1.3.0 runs,
 * 7 of 100 comparisons blocked; with 10 or more, 3 to 5).
 */
export const RULES = { first: 3, extra: 7, margin: 0.05, alpha: 0.02, level: 0.95, power: 0.8, suiteCases: 10 };
const ROUTER = "using-ux-grandmaster";
const EPS = 1e-9;

const sum = (a) => a.reduce((n, x) => n + x, 0);
const mean = (a) => (a.length ? sum(a) / a.length : 0);

/** Small seeded generator (mulberry32). */
function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Statistics

function choose(n, k) {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return Math.round(c);
}

const MAX_SPLITS = 200000;

/**
 * Chance of a drop at least this large if both versions were the same: the share
 * of all ways to split the pooled scores in which the new side is as low or lower.
 * Equal scores are counted together, so 10 against 10 runs is always exact.
 */
export function permutationTest(oldScores, newScores, { rounds = 20000, seed = 1 } = {}) {
  const pooled = [...oldScores, ...newScores].sort((a, b) => a - b);
  const take = newScores.length;
  const limit = sum(newScores) + EPS;
  if (!oldScores.length || !take) return { p: 1, exact: true };
  const groups = [];
  for (const v of pooled) {
    if (groups.length && v - groups.at(-1).v < EPS) groups.at(-1).n++;
    else groups.push({ v, n: 1 });
  }
  if (groups.length === 1) return { p: 1, exact: true };

  // How many ways to take `take` runs out of the groups, before counting them all.
  let ways = Array(take + 1).fill(0);
  ways[0] = 1;
  for (const { n } of groups) ways = ways.map((_, k) => sum(ways.slice(Math.max(0, k - n), k + 1)));
  if (ways[take] <= MAX_SPLITS) {
    const left = groups.map((_, i) => sum(groups.slice(i).map((g) => g.n)));
    let low = 0;
    const walk = (i, need, total, weight) => {
      if (need === 0) {
        if (total <= limit) low += weight;
        return;
      }
      if (i === groups.length || left[i] < need) return;
      const { v, n } = groups[i];
      for (let k = 0; k <= Math.min(n, need); k++) walk(i + 1, need - k, total + k * v, weight * choose(n, k));
    };
    walk(0, take, 0, 1);
    return { p: low / choose(pooled.length, take), exact: true };
  }

  const next = random(seed);
  let low = 0;
  for (let r = 0; r < rounds; r++) {
    let total = 0;
    for (let i = 0; i < take; i++) {
      const j = i + Math.floor(next() * (pooled.length - i));
      [pooled[i], pooled[j]] = [pooled[j], pooled[i]];
      total += pooled[i];
    }
    if (total <= limit) low++;
  }
  return { p: (low + 1) / (rounds + 1), exact: false };
}

/** Percentile interval of the mean, resampling the values (here: one difference per case). */
export function bootstrapInterval(values, { level = RULES.level, rounds = 10000, seed = 1 } = {}) {
  if (!values.length) return [0, 0];
  const next = random(seed);
  const means = Array.from({ length: rounds }, () => {
    let t = 0;
    for (let i = 0; i < values.length; i++) t += values[Math.floor(next() * values.length)];
    return t / values.length;
  }).sort((a, b) => a - b);
  const at = (q) => means[Math.min(rounds - 1, Math.max(0, Math.round(q * (rounds - 1))))];
  return [at((1 - level) / 2), at((1 + level) / 2)];
}

const blocks = (oldScores, newScores) =>
  mean(oldScores) - mean(newScores) > RULES.margin + EPS && permutationTest(oldScores, newScores).p < RULES.alpha;

const isFull = (score) => score > 1 - EPS;
const fullShare = (scores) => scores.filter(isFull).length / scores.length;

/** A lower mean or fewer full passes: a case that gets extra runs. */
const isLower = (oldScores, newScores) =>
  mean(newScores) < mean(oldScores) - EPS || fullShare(newScores) < fullShare(oldScores) - EPS;

// The way a comparison runs: the first runs, and the extra ones only when the new side is lower.
const blocksInTwoSteps = (oldScores, newScores, first) =>
  isLower(oldScores.slice(0, first), newScores.slice(0, first)) && blocks(oldScores, newScores);

/** How many of n runs must get worse before a case blocks that always scored the same. */
export function failedRunsToBlock(n) {
  for (let k = 1; k <= n; k++) if (choose(n, k) / choose(2 * n, k) < RULES.alpha) return k;
  return null;
}

/**
 * Smallest drop in one case that blocks in 80% of simulated comparisons, when the
 * scores of a case scatter with standard deviation `sd` (normal, in steps of sd / 2).
 */
export function detectableDrop({ first, extra = 0, sd, rounds = 1000, seed = 1 }) {
  if (sd < EPS) return failedRunsToBlock(first + extra) ? RULES.margin + 0.01 : null;
  const n = first + extra;
  const next = random(seed);
  const normal = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  const step = sd / 2;
  const noise = Array.from({ length: rounds }, () => [0, 1].map(() => Array.from({ length: n }, () => Math.round(normal() * 2))));
  const power = (k) => noise.filter(([a, b]) => blocksInTwoSteps(a.map((x) => x * step), b.map((x) => (x - k) * step), first)).length / rounds;
  let before = 0;
  for (let k = 1; k * step <= 1 + RULES.margin; k++) {
    const now = power(k);
    if (now >= RULES.power) return (k - 1 + (RULES.power - before) / (now - before)) * step;
    before = now;
  }
  return null;
}

/**
 * Chance that at least one case blocks although nothing changed: both sides are
 * drawn from the same pool, which holds every run of the case.
 */
export const falseBlockRate = (pools, design) => falseBlocks(pools, { rounds: 1000, ...design, suite: false }).cases;

/** The same chance for the mean of the suite. */
export const falseSuiteBlockRate = (pools, design) => falseBlocks(pools, { ...design, extra: 0, cases: false }).suite;

/** Both chances, and the chance that either rule blocks, from the same simulated comparisons. */
export function falseBlocks(pools, { first, extra = 0, rounds = 400, seed = 1, cases = true, suite = pools.length >= RULES.suiteCases }) {
  const next = random(seed);
  const noisy = (pool) => pool.some((x) => Math.abs(x - pool[0]) > EPS);
  const hits = { cases: 0, suite: 0, any: 0 };
  for (let r = 0; r < rounds; r++) {
    let one = false;
    const differences = pools.map((pool) => {
      if (!noisy(pool)) return 0;
      const draw = () => Array.from({ length: first + extra }, () => pool[Math.floor(next() * pool.length)]);
      const [a, b] = [draw(), draw()];
      if (cases && !one) one = blocksInTwoSteps(a, b, first);
      return mean(b.slice(0, first)) - mean(a.slice(0, first));
    });
    const all = suite && pools.length >= RULES.suiteCases && suiteBlocks(differences, bootstrapInterval(differences, { rounds: 400, seed: r }));
    hits.cases += one;
    hits.suite += all;
    hits.any += one || all;
  }
  return { cases: hits.cases / rounds, suite: hits.suite / rounds, any: hits.any / rounds };
}

// ---------------------------------------------------------------------------
// Reading results

// A run that used up its turns was graded on what it did, so it counts. Everything
// else that stops a run or a judge says nothing about the plugin. A grader also throws
// when the file it reads is missing or unusable, and that file is the plugin's work.
const unanswered = (g) => !g.passed && /^grader threw:|judge call failed|skipped: cost ceiling/.test(g.explanation ?? "") && !/grader focus file/.test(g.explanation);
function brokenBecause(run) {
  if (run.error && !/Reached maximum number of turns/.test(run.error)) return run.error.split(" · ")[0].slice(0, 120);
  if (run.skippedPaidGraders) return "graders skipped at the cost limit";
  if (typeof run.score !== "number") return "no score";
  const silent = (run.graders ?? []).find(unanswered);
  return silent ? `the judge did not answer for "${silent.name}"` : null;
}

// Skills that the graders of a case ask for, without the router: `"(a-skill|using-ux-grandmaster)"`.
const skillsNamed = (graders) => [
  ...new Set(
    graders
      .filter((g) => g.config?.tool === "Skill")
      .flatMap((g) => g.config.input_match?.match(/\b[a-z]+ing-[a-z-]*[a-z]\b/g) ?? [])
      .filter((s) => s !== ROUTER),
  ),
];

const only = (values) => [...new Set(values.filter((v) => v !== undefined && v !== null))];

// The evals folder a result was made with. The hash also covers fixtures and scaffolds,
// which the result file does not show.
const evalsOf = (meta) => meta?.evals && (meta.evals.hash ?? `commit ${meta.evals.commit?.slice(0, 7)}${meta.evals.dirty ? " with uncommitted changes" : ""}`);

/**
 * One version's result files as one set of runs per case. `files` is a list of
 * { result, meta }; meta is the record that run-evals.mjs writes next to a result.
 */
export function mergeSide(files) {
  const sorted = [...files].sort((a, b) => String(a.result.startedAt).localeCompare(String(b.result.startedAt)));
  const cases = new Map();
  const problems = [];
  const planned = [];
  for (const { result, meta } of sorted) {
    if (result.partial) {
      // The cases that had not started are not in the result. The record names them.
      if (meta?.cases) planned.push(...meta.cases);
      else problems.push(`a run stopped early (${result.partialReason ?? "no reason given"}), and no record says which cases it had not started, so its file cannot be completed`);
    }
    for (const c of result.cases) {
      const runs = c.arms?.with ?? [];
      const good = runs.filter((r) => !brokenBecause(r));
      const bad = runs.filter((r) => brokenBecause(r)).map(brokenBecause);
      // A file that did not stop early has every run that was asked for. `runsPerCase` is the
      // number in the case's own files, whatever --runs said, so the record comes first.
      const asked = Math.max(runs.length, result.partial ? (meta?.runs ?? c.runsPerCase ?? 0) : 0);
      const task = JSON.stringify([c.promptMarkdown, c.graders]);
      const seen = cases.get(c.name) ?? { name: c.name, runs: [], setAside: [], owed: 0, planned: asked, task, skills: skillsNamed(c.graders ?? []) };
      if (seen.task !== task) seen.mixed = true;
      seen.runs.push(...good);
      seen.setAside.push(...bad);
      // Later good runs make up for broken and missing ones, runs of the same file do not.
      seen.owed = Math.max(0, Math.max(seen.owed, asked) - good.length);
      cases.set(c.name, seen);
    }
  }
  const metas = sorted.map((f) => f.meta);
  const facts = {
    commit: only(metas.map((m) => m?.commit)),
    edition: only(metas.map((m) => m?.edition)),
    model: only(sorted.map((f) => f.result.suite?.modelOverride)),
    judgeModel: only(sorted.map((f) => f.result.suite?.judgeModel)),
    claudeVersion: only(sorted.map((f) => f.result.claudeVersion)),
    evals: only(metas.map(evalsOf)),
  };
  for (const [what, found] of Object.entries(facts)) if (found.length > 1) problems.push(`its files differ in ${what} (${found.join(", ")})`);
  // No commit names uncommitted work, so the hash of the measured plugin has to.
  const texts = metas.some((m) => m?.dirty) ? only(metas.map((m) => m?.pluginHash)) : [];
  if (texts.length > 1) problems.push(`the plugin had uncommitted changes and was edited between its files (plugin hash ${texts.join(", ")}), so their runs cannot be counted together. Start a new comparison`);
  return {
    cases,
    planned: only(planned),
    problems,
    ...Object.fromEntries(Object.entries(facts).map(([k, v]) => [k, v[0] ?? null])),
    version: metas.find((m) => m?.version)?.version ?? sorted[0]?.result.suite?.plugins?.[0]?.version ?? null,
    dirty: metas.some((m) => m?.dirty),
    skills: metas.find((m) => m?.skills)?.skills ?? null,
    date: sorted[0]?.result.startedAt?.slice(0, 10) ?? "",
    costUsd: sum(sorted.map((f) => f.result.costUsd ?? 0)),
  };
}

/** Share of runs that passed, for each grader name that at least `minCases` cases use. */
export function graderShares(side, { minCases = 5, cases = /^/, runs = Infinity } = {}) {
  const byName = new Map();
  for (const c of side.cases.values()) {
    if (!cases.test(c.name)) continue;
    for (const r of c.runs.slice(0, runs)) {
      for (const g of r.graders ?? []) {
        const e = byName.get(g.name) ?? { cases: new Set(), runs: 0, passed: 0 };
        e.cases.add(c.name);
        e.runs++;
        if (g.passed) e.passed++;
        byName.set(g.name, e);
      }
    }
  }
  return [...byName]
    .map(([name, e]) => ({ name, ...e, cases: e.cases.size }))
    .filter((e) => e.cases >= minCases)
    .sort((a, b) => b.cases - a.cases || a.name.localeCompare(b.name));
}

/**
 * The two graders that tell noticing from routing, over the trigger set: `started` passes
 * when any skill of the plugin loads, `own-skill` when one loads that fits the request.
 */
export function triggerShares(side, { runs } = {}) {
  const shares = graderShares(side, { minCases: 1, cases: /^trigger-(yes|no)-/, runs });
  return ["started", "own-skill"].map((name) => shares.find((g) => g.name === name) ?? { name, cases: 0, runs: 0, passed: 0 });
}

// ---------------------------------------------------------------------------
// The decision

const SIDES = { reference: "reference version", current: "current version" };
const scores = (c) => c.runs.map((r) => r.score);
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function failedGraders(runs) {
  const n = {};
  for (const r of runs) for (const g of r.graders ?? []) if (!g.passed) n[g.name] = (n[g.name] ?? 0) + 1;
  return n;
}
const summary = (c) => ({
  mean: mean(scores(c)),
  runs: c.runs.length,
  full: scores(c).filter(isFull).length,
  setAside: c.setAside.length,
  failed: failedGraders(c.runs),
});

/** Runs per case that both sides started with, for files that do not say what was planned. */
export function firstRuns(...sides) {
  const most = sides.filter((s) => s.cases.size).map((s) => Math.max(...[...s.cases.values()].map((c) => c.planned)));
  return most.length ? Math.min(...most) : RULES.first;
}

/**
 * Compares two sides from mergeSide(). `decision` is "pass", "block" or "broken".
 * `first` and `extra` are the planned runs: a case that is lower after its first runs is
 * unfinished until both sides have the extra ones too. `missing` lists the runs that a
 * finished comparison still needs. `planned` names cases that no file may have.
 */
export function compareSides(reference, current, { first, extra = 0, planned = [] } = {}) {
  const sides = { reference, current };
  const problems = [];
  const missing = [];
  for (const [key, side] of Object.entries(sides)) for (const p of side.problems) problems.push(`${SIDES[key]}: ${p}`);
  const settings = { model: "model", judgeModel: "judge", claudeVersion: "Claude Code version", edition: "edition", evals: "evals folder" };
  for (const [key, word] of Object.entries(settings)) {
    if (reference[key] && current[key] && reference[key] !== current[key]) {
      problems.push(`the two versions ran with a different ${word} (${reference[key]}, ${current[key]}), so their scores cannot be compared`);
    }
  }
  first ??= firstRuns(reference, current);

  // What one side of a case still needs, in words and in runs.
  const none = { reference: [], current: [] };
  const lowerUnfinished = [];
  const lacks = (name, key, c, need) => {
    const runs = Math.max(need - (c?.runs.length ?? 0), c?.owed ?? 0);
    if (runs <= 0) return false;
    missing.push({ side: key, name, runs });
    if (!c?.runs.length && !c?.setAside.length) none[key].push(name);
    else if (c.setAside.length) problems.push(`${name}: ${plural(c.setAside.length, "run")} of the ${SIDES[key]} stopped with an error (${c.setAside[0]}), ${runs} more needed`);
    else problems.push(`${name}: ${plural(runs, "run")} of the ${SIDES[key]} did not run`);
    return true;
  };

  const cases = [];
  for (const name of [...new Set([...reference.cases.keys(), ...current.cases.keys(), ...reference.planned, ...current.planned, ...planned])].sort()) {
    const a = reference.cases.get(name);
    const b = current.cases.get(name);
    const asksFor = b?.skills ?? [];
    if (reference.skills && current.skills && asksFor.some((s) => current.skills.includes(s)) && !asksFor.some((s) => reference.skills.includes(s))) {
      cases.push({ name, status: "new", reference: a ? summary(a) : null, current: summary(b) });
      lacks(name, "current", b, first);
      continue;
    }
    const firsts = [a, b].map((c) => (c ? scores(c).slice(0, first) : []));
    const lowerFirst = firsts.every((s) => s.length) && isLower(...firsts);
    // A case that lacks first runs gets its extra runs in the same round.
    const short = [a, b].some((c) => !c || c.owed || c.runs.length < first);
    const need = first + (lowerFirst ? extra : 0);
    let complete = true;
    if (short) {
      if (lacks(name, "reference", a, need)) complete = false;
      if (lacks(name, "current", b, need)) complete = false;
    }
    for (const [key, c] of [["reference", a], ["current", b]]) {
      if (!c?.mixed) continue;
      problems.push(`${name}: the prompt or the graders differ between the files of the ${SIDES[key]}`);
      complete = false;
    }
    if (a && b && a.task !== b.task) {
      problems.push(`${name}: the prompt or the graders differ between the versions`);
      complete = false;
    }
    if (!complete) {
      cases.push({ name, status: "incomplete", lowerFirst, reference: a ? summary(a) : null, current: b ? summary(b) : null });
      continue;
    }
    const needs = Math.max(0, need - Math.min(a.runs.length, b.runs.length));
    if (needs) lowerUnfinished.push(name);
    for (const [side, c] of [["reference", a], ["current", b]]) if (c.runs.length < need) missing.push({ side, name, runs: need - c.runs.length });
    const old = summary(a);
    const now = summary(b);
    const difference = now.mean - old.mean;
    const { p, exact } = permutationTest(scores(a), scores(b));
    const certain = p < RULES.alpha;
    const status = !needs && -difference > RULES.margin + EPS && certain ? "block" : isLower(scores(a), scores(b)) ? "lower" : difference > EPS ? "higher" : "ok";
    cases.push({ name, status, lowerFirst, needs, certain, reference: old, current: now, difference, p, exact });
  }

  for (const [key, names] of Object.entries(none)) if (names.length) problems.push(`${names.length > 5 ? plural(names.length, "case") : names.join(", ")}: no runs of the ${SIDES[key]}`);
  if (lowerUnfinished.length) problems.push(`${lowerUnfinished.join(", ")}: lower after the first ${plural(first, "run")}, and the extra runs that decide are missing`);

  const compared = cases.filter((c) => !["new", "incomplete"].includes(c.status));
  if (!compared.length) problems.push("no case could be compared");
  const suite = compareSuite(sides, compared.map((c) => c.name), first);
  const blocked = suite.status === "block" || compared.some((c) => c.status === "block");
  return { reference, current, first, extra, cases, suite, problems, missing, decision: problems.length ? "broken" : blocked ? "block" : "pass" };
}

const suiteBlocks = (differences, interval) => mean(differences) < -EPS && interval[1] < -EPS;

// Extra runs go only to lower cases. If they counted here, unlucky cases would move
// up and lucky ones would stay, so the suite uses the first `k` runs of every case.
// compareSides() leaves out the cases that have fewer.
function compareSuite({ reference, current }, names, k) {
  const first = names.map((n) => [reference, current].map((s) => scores(s.cases.get(n)).slice(0, k)));
  const full = (runs) => runs.filter(isFull).length;
  const differences = first.map(([a, b]) => mean(b) - mean(a));
  const interval = bootstrapInterval(differences);
  const total = (i) => ({ mean: mean(first.map((p) => mean(p[i]))), full: sum(first.map((p) => full(p[i]))), runs: k * names.length });
  return {
    cases: names.length,
    runsPerCase: k,
    reference: total(0),
    current: total(1),
    difference: mean(differences),
    interval,
    fullInterval: bootstrapInterval(first.map(([a, b]) => (full(b) - full(a)) / k)),
    status: names.length < RULES.suiteCases ? "too few" : suiteBlocks(differences, interval) ? "block" : "ok",
  };
}

/** Names of the cases that deserve a second look: a lower mean or fewer full passes in the first runs. */
export const casesForExtraRuns = (comparison) => comparison.cases.filter((c) => c.lowerFirst).map((c) => c.name);

/** The missing runs of each version, added up in words. */
export function missingInWords({ missing }) {
  const count = (side) => {
    const of = missing.filter((m) => m.side === side);
    return of.length ? [`${plural(sum(of.map((m) => m.runs)), "run")} of the ${SIDES[side]} (${plural(of.length, "case")})`] : [];
  };
  return Object.keys(SIDES).flatMap(count).join(" and ");
}

/** The missing runs as calls: one per version and number of runs, each with its cases. */
export function missingCalls({ missing }) {
  const calls = new Map();
  for (const { side, name, runs } of missing) {
    const key = `${side} ${runs}`;
    calls.set(key, { side, runs, cases: [...(calls.get(key)?.cases ?? []), name] });
  }
  return [...calls.values()].sort((a, b) => b.runs - a.runs || b.side.localeCompare(a.side));
}

// ---------------------------------------------------------------------------
// The report

const two = (x) => x.toFixed(2);
const signed = (x) => (Math.abs(x) < 0.005 ? "0.00" : `${x > 0 ? "+" : "-"}${two(Math.abs(x))}`);
const pValue = (p) => (p < 0.001 ? "<0.001" : p.toFixed(3));
const code = (names) => names.map((n) => `\`${n}\``).join(", ");

/** What the planned comparison can and cannot find, from the noise in these runs. */
function sight({ cases, first, extra, reference, current }) {
  const names = cases.filter((c) => !["new", "incomplete"].includes(c.status)).map((c) => c.name);
  const both = names.map((n) => [reference, current].map((s) => scores(s.cases.get(n))));
  // Files from elsewhere can hold more runs than the plan says.
  extra = Math.max(extra, Math.max(first, ...both.flat().map((s) => s.length)) - first);
  const spread = both.flat().map((s) => (s.length > 1 ? sum(s.map((x) => (x - mean(s)) ** 2)) / (s.length - 1) : 0)).filter((v) => v > EPS);
  const sd = Math.sqrt(mean(spread));
  return { first, extra, sd, drop: detectableDrop({ first, extra, sd }), chance: falseBlocks(both.map((b) => b.flat()), { first, extra, rounds: 2000 }), few: names.length < RULES.suiteCases };
}

function sightText(s) {
  const n = s.first + s.extra;
  const runs = (k) => `${plural(k, "run")} a side`;
  const design = s.extra ? `${runs(s.first)}, and ${s.extra} more for the cases that are lower after those` : `${runs(s.first)} and no extra runs`;
  const k = failedRunsToBlock(n);
  const steady = k === null ? `${runs(n)} ${n === 1 ? "is" : "are"} too few to block a case` : `with ${runs(n)}, a case that always scored the same blocks when ${k} of ${n} runs get worse`;
  const noise = s.sd < EPS
    ? "No case scored differently from run to run here."
    : `Cases that scored differently from run to run scattered with a standard deviation of ${two(s.sd)}. At that noise, the gate finds ${s.drop === null ? "no drop reliably" : `a drop of about ${two(s.drop)} in one case in 8 of 10 comparisons`} (simulated). A smaller drop can pass, so read the lower cases.`;
  const rate = (x) => `${Math.round(100 * x)}`;
  return [
    `The gate finds clear drops, not every drop. A case blocks when its mean is lower by more than ${two(RULES.margin)} and p is under ${two(RULES.alpha)} (one-sided permutation test on the run scores). ${s.few ? `The suite does not decide here: that takes ${RULES.suiteCases} cases.` : "The suite blocks when its mean is lower and the whole 95% interval is below 0 (bootstrap over the cases, first runs only)."}`,
    `Planned: ${design}; ${steady}.`,
    noise,
    `If nothing had changed, this plan would still block about ${rate(s.chance.any)} of 100 comparisons${s.few ? "" : ` (a case in ${rate(s.chance.cases)}, the suite in ${rate(s.chance.suite)})`}, simulated from these runs.`,
  ];
}

const verdict = (x) => {
  if (x.status === "block") return "BLOCK";
  if (x.needs) return `lower, needs ${x.needs} more run${x.needs === 1 ? "" : "s"}`;
  return x.certain ? "lower, small" : "lower, within noise";
};

/** `markdown` goes into evals/RESULTS.md as it is; `text` is for the terminal. */
export function renderComparison(c, { command, filter } = {}) {
  const { reference: a, current: b, suite } = c;
  const settings = b.model ? b : a; // A comparison that stopped early may have one side only.
  const same = a.version === b.version;
  const label = (s, fallback) => (s.version ? (same && s.commit ? `${s.version} (${s.commit.slice(0, 7)})` : same ? `${s.version} (${fallback})` : s.version) : fallback);
  const old = label(a, "reference");
  const now = label(b, "current");
  const where = (s) => `${s.commit ? `commit \`${s.commit}\`` : "commit not recorded"}${s.dirty ? ", with uncommitted changes" : ""}`;
  const by = (status) => c.cases.filter((x) => x.status === status);
  const lower = [...by("block"), ...by("lower")].sort((x, y) => x.difference - y.difference);
  const blocked = [...by("block").map((x) => `\`${x.name}\``), ...(suite.status === "block" ? ["the suite mean"] : [])];
  const small = by("lower").filter((x) => x.certain).length;
  const s = sight(c);
  const shares = [a, b].map((x) => triggerShares(x, { runs: c.first }));
  const trigger = shares[0].map((x, i) => [x, shares[1][i]]).filter((pair) => pair.every((g) => g.runs));

  const decision =
    c.decision === "broken"
      ? `none, the comparison is incomplete.${blocked.length ? ` BLOCK so far: ${blocked.join(", ")}.` : ""}`
      : c.decision === "block"
        ? `BLOCK: ${blocked.join(", ")}.`
        : `no clear drop.${lower.length > small ? ` ${plural(lower.length - small, "case")} lower, within noise.` : ""}${small ? ` ${plural(small, "case")} lower for certain, by ${two(RULES.margin)} or less.` : ""}${lower.length ? "" : " No case is lower."}`;
  const failedMore = (x) =>
    [...new Set([...Object.keys(x.reference.failed), ...Object.keys(x.current.failed)])]
      .filter((g) => (x.current.failed[g] ?? 0) / x.current.runs > (x.reference.failed[g] ?? 0) / x.reference.runs)
      .sort()
      .map((g) => `\`${g}\` ${x.reference.failed[g] ?? 0} to ${x.current.failed[g] ?? 0}`)
      .join(", ") || "None.";
  const move = (x) => `\`${x.name}\` (${two(x.reference.mean)} to ${two(x.current.mean)})`;
  const setAside = c.cases.flatMap((x) => (x.reference?.setAside || x.current?.setAside ? [`\`${x.name}\` ${(x.reference?.setAside ?? 0) + (x.current?.setAside ?? 0)}`] : []));

  const md = [
    `## ${b.date || a.date}: ${now} against ${old}`,
    "",
    `- **Decision:** ${decision}`,
    `- **Versions:** ${old}: ${where(a)}. ${now}: ${where(b)}. Both got the same requests and graders${a.evals && b.evals ? ", from the same evals folder" : ". Whether the fixtures were the same was not recorded"}.`,
    `- **Settings:** ${settings.edition ?? "full"} edition, agent \`${settings.model}\`, judge \`${settings.judgeModel}\`, Claude Code ${settings.claudeVersion}${command ? `, \`${command}\`` : ". The command was not recorded"}.`,
    ...(filter ? [`- **Only a part of the suite:** ${filter}.`] : []),
    `- **Runs:** ${plural(s.first, "run")} per case and version${s.extra ? `, ${s.first + s.extra} for the cases that were lower after those` : ""}.`,
    `- **Cost:** $${two(a.costUsd + b.costUsd)}.`,
    ...(setAside.length ? [`- **Runs set aside** because they stopped with an error: ${setAside.join(", ")}.`] : []),
    "",
    `| | ${old} | ${now} | Difference (95% interval) |`,
    "|---|---|---|---|",
    `| Mean score, ${plural(suite.cases, "case")} | ${two(suite.reference.mean)} | ${two(suite.current.mean)} | ${signed(suite.difference)} (${suite.interval.map(signed).join(" to ")}) |`,
    `| Runs that passed every grader | ${suite.reference.full} of ${suite.reference.runs} | ${suite.current.full} of ${suite.current.runs} | ${signed((suite.current.full - suite.reference.full) / (suite.current.runs || 1))} (${suite.fullInterval.map(signed).join(" to ")}) |`,
    ...trigger.map(([x, y]) => `| Trigger set, runs that passed \`${x.name}\` | ${x.passed} of ${x.runs} | ${y.passed} of ${y.runs} | ${signed(y.passed / y.runs - x.passed / x.runs)} |`),
    "",
    ...(s.extra ? [`This table counts the first ${plural(s.first, "run")} of every case. Extra runs went only to lower cases, so counting them would favor ${now}.`, ""] : []),
  ];
  if (c.problems.length) md.push("Incomplete:", "", ...c.problems.map((p) => `- ${p}`), "");
  if (lower.length) {
    md.push(
      `### Lower than ${old}`,
      "",
      `| Case | ${old} | ${now} | Difference | p | Runs that passed everything | Decision | Graders that failed more often (runs) |`,
      "|---|---|---|---|---|---|---|---|",
      ...lower.map(
        (x) =>
          `| \`${x.name}\` | ${two(x.reference.mean)} | ${two(x.current.mean)} | ${signed(x.difference)} | ${pValue(x.p)} | ${x.reference.full} of ${x.reference.runs} to ${x.current.full} of ${x.current.runs} | ${verdict(x)} | ${failedMore(x)} |`,
      ),
      "",
    );
  }
  const higher = by("higher").sort((x, y) => y.difference - x.difference);
  if (higher.length) md.push(`Higher than ${old}: ${higher.map(move).join(", ")}.`, "");
  const equal = by("ok");
  const perfect = equal.filter((x) => x.current.mean > 1 - EPS).map((x) => x.name);
  const other = equal.filter((x) => x.current.mean <= 1 - EPS);
  if (perfect.length) md.push(`${plural(perfect.length, "case")} scored 1.00 in both versions: ${code(perfect)}.`, "");
  if (other.length) md.push(`Same score in both versions: ${other.map((x) => `\`${x.name}\` (${two(x.current.mean)})`).join(", ")}.`, "");
  const fresh = by("new");
  if (fresh.length) md.push(`Not compared, because ${old} does not have the skill: ${fresh.map((x) => `\`${x.name}\` (${two(x.current.mean)})`).join(", ")}.`, "");
  md.push("### What this comparison can find", "", sightText(s).join(" "), "");

  const text = [
    `${now} against ${old}: ${decision.replaceAll("`", "")}`,
    `Suite: ${two(suite.reference.mean)} to ${two(suite.current.mean)}, ${signed(suite.difference)} (95% interval ${suite.interval.map(signed).join(" to ")}); runs that passed everything: ${suite.reference.full} to ${suite.current.full} of ${suite.current.runs}`,
    ...lower.map((x) => `  ${verdict(x).padEnd(20)} ${x.name}: ${two(x.reference.mean)} to ${two(x.current.mean)} (${x.reference.runs} and ${x.current.runs} runs, p ${pValue(x.p)})`),
    ...c.problems.map((p) => `  incomplete           ${p}`),
    ...sightText(s),
  ].join("\n");
  return { markdown: md.join("\n"), text };
}
