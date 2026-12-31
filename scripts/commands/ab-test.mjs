// uxg ab-test: read an A/B test result, or plan the sample size for one.

import { parseArgs } from "node:util";
import {
  compareProportions,
  pct,
  sampleRatioMismatch,
  sampleSizes,
  wilsonInterval,
  MIN_EXPECTED_COUNT,
  SRM_THRESHOLD,
} from "../lib/stats.mjs";

export const help = `Usage:
  uxg ab-test --control <users>,<conversions> --variant <users>,<conversions> [options]
  uxg ab-test --plan --baseline <rate> --mde <change> [--relative] [options]

Result mode checks the sample ratio first, then reports both rates with
Wilson intervals, the difference with its interval, the relative lift and a
two-sided test. The test is the pooled two-proportion z-test, and the interval
is the score interval that inverts it (Mee 1984), so the interval excludes 0
exactly when the test is significant. When an expected count is below ${MIN_EXPECTED_COUNT}, the
verdict comes from Fisher's exact test and the interval is only approximate.

Plan mode gives the users needed in each arm to detect the change.

Options:
  --split <share>        Planned share of users in control. Default: 0.5.
                         Plan mode sizes both arms for this split.
  --confidence <level>   Confidence level for intervals and the verdict. Default: 0.95.
  --alpha <a>            Plan mode: significance level. Default: 0.05.
  --power <p>            Plan mode: power. Default: 0.8.
  --relative             Plan mode: --mde is relative (0.1 = +10%), not absolute.
  --json                 Print JSON.

Exit codes: 0 done, 1 sample ratio mismatch found, 2 usage error.

Examples:
  uxg ab-test --control 10000,520 --variant 10050,580
  uxg ab-test --plan --baseline 0.052 --mde 0.1 --relative
  uxg ab-test --plan --baseline 0.1 --mde 0.02 --split 0.9`;

export function run(argv) {
  const { values } = parseArgs({
    args: argv,
    options: {
      control: { type: "string" },
      variant: { type: "string" },
      split: { type: "string", default: "0.5" },
      confidence: { type: "string", default: "0.95" },
      plan: { type: "boolean", default: false },
      baseline: { type: "string" },
      mde: { type: "string" },
      relative: { type: "boolean", default: false },
      alpha: { type: "string", default: "0.05" },
      power: { type: "string", default: "0.8" },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) return { output: help, code: 0 };

  if (values.plan) {
    const baseline = rate(values.baseline, "--baseline");
    const mde = num(values.mde, "--mde");
    const target = values.relative ? baseline * (1 + mde) : baseline + mde;
    if (!(target > 0 && target < 1)) throw usage(`The target rate ${target} is outside 0..1.`);
    const alpha = rate(values.alpha, "--alpha");
    const power = rate(values.power, "--power");
    const share = rate(values.split, "--split");
    const { control, variant } = sampleSizes(baseline, target, { share, alpha, power });
    const total = control + variant;
    const equal = share === 0.5;
    const out = { baseline, target, alpha, power, split: share, ...(equal ? { perArm: control } : {}), control, variant, total };
    if (values.json) return { output: JSON.stringify(out, null, 2), code: 0 };
    const count = (n) => n.toLocaleString("en-US");
    const evenTotal = sampleSizes(baseline, target, { alpha, power }).control * 2;
    return {
      output: [
        `Baseline ${pct(baseline, 2)} -> target ${pct(target, 2)} (${values.relative ? "relative" : "absolute"} change).`,
        equal
          ? `Users needed per arm: ${count(control)} (total ${count(total)}),`
          : `Users needed: ${count(control)} in control and ${count(variant)} in the variant (total ${count(total)}),`,
        `for a two-sided test at alpha ${alpha} with power ${power}` +
          (equal ? "." : `, with ${percent(share)} of users in control. A 50/50 split needs ${count(evenTotal)}.`),
        `Run for whole weeks to cover weekday and weekend behavior, and decide the stop date before you start.`,
      ].join("\n"),
      code: 0,
    };
  }

  const [n1, x1] = pair(values.control, "--control");
  const [n2, x2] = pair(values.variant, "--variant");
  const split = rate(values.split, "--split");
  const confidence = rate(values.confidence, "--confidence");

  const srm = sampleRatioMismatch(n1, n2, split);
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const ci1 = wilsonInterval(x1, n1, confidence);
  const ci2 = wilsonInterval(x2, n2, confidence);
  const { interval: diff, ...test } = compareProportions(x1, n1, x2, n2, confidence);
  const small = test.method === "fisher-exact";
  const lift = p1 === 0 ? null : (p2 - p1) / p1;

  const result = {
    srm: { ...srm, threshold: SRM_THRESHOLD, expectedControlShare: split, observedControlShare: n1 / (n1 + n2) },
    control: { users: n1, conversions: x1, rate: p1, interval: ci1 },
    variant: { users: n2, conversions: x2, rate: p2, interval: ci2 },
    difference: { absolute: p2 - p1, interval: { ...diff, method: "score", approximate: small }, relativeLift: lift },
    test: { ...test, confidence },
  };
  const code = srm.mismatch ? 1 : 0;
  if (values.json) return { output: JSON.stringify(result, null, 2), code };

  const level = percent(confidence);
  const lines = [];
  if (srm.mismatch) {
    lines.push(
      `STOP: sample ratio mismatch. Control has ${pct(n1 / (n1 + n2), 2)} of users, planned ${pct(split, 2)} ` +
        `(chi-square p = ${srm.p.toExponential(2)}, threshold ${SRM_THRESHOLD}).`,
      `Do not read the result below until assignment, logging and bot filtering are checked.`,
      ``,
    );
  } else {
    lines.push(`Sample ratio check: pass (p = ${srm.p.toFixed(3)}).`, ``);
  }
  lines.push(
    `| Arm | Users | Conversions | Rate | ${level} interval |`,
    `|---|---|---|---|---|`,
    `| Control | ${n1} | ${x1} | ${pct(p1, 2)} | ${pct(ci1.low, 2)} to ${pct(ci1.high, 2)} |`,
    `| Variant | ${n2} | ${x2} | ${pct(p2, 2)} | ${pct(ci2.low, 2)} to ${pct(ci2.high, 2)} |`,
    ``,
    `Difference: ${signed(p2 - p1)} points (${level} interval ${signed(diff.low)} to ${signed(diff.high)}).`,
    `Relative lift: ${lift === null ? "n/a (control rate is 0)" : signed(lift, 1) + "%"}.`,
    (small ? `Fisher's exact test: ` : `Two-sided z-test: z = ${test.z.toFixed(2)}, `) +
      `p = ${pValue(test.p, Number((1 - confidence).toFixed(12)), test.significant)}. ` +
      (test.significant
        ? `Significant at ${level} confidence.`
        : `Not significant at ${level} confidence${small ? "" : ": the interval includes no change"}.`),
    small ? smallCounts(test, diff) : `Method: pooled two-proportion z-test, with the score interval that inverts it (Mee 1984).`,
    `Check before acting: was the stop date fixed in advance, did the test run whole weeks, and is a novelty effect possible?`,
  );
  return { output: lines.join("\n"), code };
}

/** Why the exact test decides, and what to make of an interval that says something else. */
function smallCounts(test, { low, high }) {
  const excludes = low > 0 || high < 0;
  const expected = (Math.floor(test.minExpected * 10) / 10).toFixed(1); // 4.97 is not "5.0, below 5"
  const lines = [
    `Small counts: an expected count is ${expected}, below ${MIN_EXPECTED_COUNT}. The verdict uses the exact test, and the interval is approximate (score interval, Mee 1984).`,
  ];
  if (excludes && !test.significant) lines.push(`The interval leaves out 0, but the exact test does not confirm a difference. Do not report a winner from it.`);
  if (!excludes && test.significant) lines.push(`The interval includes 0 although the exact test finds a difference. Collect more users before you act on it.`);
  return lines.join("\n");
}

/** Points or percent with a sign. A value that rounds to 0 gets the digits that show its side. */
function signed(x, digits = 2) {
  const v = x * 100;
  if (v === 0) return v.toFixed(digits);
  let text = v.toFixed(digits);
  for (let d = digits + 1; Number(text) === 0 && d <= 6; d++) text = v.toFixed(d);
  if (Number(text) === 0) return v > 0 ? "just above 0" : "just below 0";
  return v > 0 ? `+${text}` : text;
}

/** A p-value with enough digits to show the verdict: a significant 0.04997 is not "0.0500". */
function pValue(p, alpha, significant) {
  const [write, digits] = p < 0.0001 ? [(d) => p.toExponential(d), 2] : [(d) => p.toFixed(d), 4];
  let text = write(digits);
  for (let d = digits + 1; Number(text) < alpha !== significant && d <= 12; d++) text = write(d);
  return text;
}

/** 0.999 as 99.9%, without the noise of floating point. */
function percent(x) {
  return `${Number((x * 100).toFixed(6))}%`;
}

function usage(msg) {
  const e = new Error(msg);
  e.name = "UsageError";
  return e;
}

function num(v, flag) {
  const n = Number(v);
  if (v === undefined || Number.isNaN(n)) throw usage(`${flag} needs a number.`);
  return n;
}

function rate(v, flag) {
  const n = num(v, flag);
  if (!(n > 0 && n < 1)) throw usage(`${flag} must be between 0 and 1, got ${v}.`);
  return n;
}

function pair(v, flag) {
  if (!v) throw usage(`${flag} is required, as <users>,<conversions>.`);
  const [a, b] = /^\s*\d+\s*,\s*\d+\s*$/.test(v) ? v.split(",").map(Number) : [];
  if (!(a > 0 && b <= a)) {
    throw usage(`${flag} must be two whole numbers, users then conversions, with conversions <= users. Got "${v}".`);
  }
  return [a, b];
}
