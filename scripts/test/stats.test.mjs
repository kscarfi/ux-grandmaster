import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalCdf,
  normalQuantile,
  wilsonInterval,
  newcombeInterval,
  scoreInterval,
  fisherExact,
  compareProportions,
  twoProportionTest,
  sampleRatioMismatch,
  sampleSizePerArm,
  sampleSizes,
} from "../lib/stats.mjs";

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) < tol, `${msg ?? ""} ${a} != ${b}`);

function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Random counts, from a handful of users to a million, with rates of every size. */
function randomArms(rand) {
  const arm = (rate) => {
    const n = Math.ceil(10 ** (0.5 + rand() * 5.5));
    return [Math.min(n, Math.max(0, Math.round(n * rate + (rand() - 0.5) * 4 * Math.sqrt(n * rate * (1 - rate))))), n];
  };
  const rate = rand() < 0.3 ? rand() * 0.02 : rand();
  return [...arm(rate), ...arm(rate)];
}

test("normal CDF and quantile match published table values", () => {
  close(normalCdf(0), 0.5, 1e-7);
  close(normalCdf(1.96), 0.9750021, 1e-6);
  close(normalCdf(-1.645), 0.0499849, 1e-6);
  close(normalQuantile(0.975), 1.959964, 1e-6);
  close(normalQuantile(0.8), 0.8416212, 1e-6);
  close(normalQuantile(0.001), -3.090232, 1e-6);
  assert.throws(() => normalQuantile(1), /between 0 and 1/);
});

test("quantile inverts the CDF across the range", () => {
  for (const p of [0.0001, 0.01, 0.1, 0.3, 0.5, 0.7, 0.9, 0.99, 0.9999]) {
    close(normalCdf(normalQuantile(p)), p, 1e-6, `p=${p}`);
  }
});

test("Wilson interval matches Newcombe (1998) table I examples", () => {
  // 81 of 263: 0.2553 to 0.3662
  const a = wilsonInterval(81, 263);
  close(a.low, 0.2553, 5e-5);
  close(a.high, 0.3662, 5e-5);
  // 0 of 10: 0 to 0.2775
  const b = wilsonInterval(0, 10);
  close(b.low, 0, 1e-9);
  close(b.high, 0.2775, 5e-5);
});

test("Newcombe difference interval matches the published worked example", () => {
  // Newcombe (1998), example (a): 56/70 vs 48/80, method 10: 0.0524 to 0.3339
  const d = newcombeInterval(48, 80, 56, 70);
  close(d.low, 0.0524, 5e-5);
  close(d.high, 0.3339, 5e-5);
});

test("two-proportion z-test", () => {
  // Hand computation: pooled p = 1100/20000 = 0.055,
  // se = sqrt(0.055 * 0.945 * 2/10000) = 0.0032241, z = 0.01 / se = 3.1016.
  const t = twoProportionTest(500, 10000, 600, 10000);
  close(t.z, 3.1016, 1e-3);
  assert.ok(t.p < 0.01);
  assert.deepEqual(twoProportionTest(0, 10, 0, 10), { z: 0, p: 1 });
});

test("sample ratio mismatch flags a broken split and passes a normal one", () => {
  assert.equal(sampleRatioMismatch(50000, 50300).mismatch, false);
  const bad = sampleRatioMismatch(50000, 52000);
  assert.equal(bad.mismatch, true);
  close(bad.stat, 39.2157, 1e-3);
  assert.equal(sampleRatioMismatch(30000, 70000, 0.3).mismatch, false);
});

test("sample size follows the two-proportion formula", () => {
  // Hand computation with z(0.975) = 1.959964 and z(0.8) = 0.841621:
  // p1 = 0.05, p2 = 0.06, p-bar = 0.055 -> 8157.73, rounded up to 8158.
  assert.equal(sampleSizePerArm(0.05, 0.06), 8158);
  assert.throws(() => sampleSizePerArm(0.1, 0.1), /must differ/);
});

/**
 * The score statistic by brute force: search the restricted likelihood itself, on a grid that
 * narrows around the best rate. `factor` is the n/(n-1) of Miettinen and Nurminen, 1 for Mee.
 */
function bruteForceZ(x1, n1, x2, n2, delta, factor = 1) {
  const part = (x, p) => (x === 0 ? 0 : p <= 0 ? -Infinity : x * Math.log(p));
  const logLik = (p) => part(x1, p) + part(n1 - x1, 1 - p) + part(x2, p + delta) + part(n2 - x2, 1 - p - delta);
  let lo = Math.max(0, -delta);
  let hi = Math.min(1, 1 - delta);
  for (let round = 0; round < 12; round++) {
    const step = (hi - lo) / 40;
    let best = lo;
    for (let i = 1; i <= 40; i++) if (logLik(lo + i * step) > logLik(best)) best = lo + i * step;
    [lo, hi] = [Math.max(lo, best - step), Math.min(hi, best + step)];
  }
  const p = (lo + hi) / 2;
  const q = p + delta;
  return (x2 / n2 - x1 / n1 - delta) / Math.sqrt(factor * ((p * (1 - p)) / n1 + (q * (1 - q)) / n2));
}

function bruteForceInterval(x1, n1, x2, n2, factor = 1) {
  const d = x2 / n2 - x1 / n1;
  const edge = (outer) => {
    let [inside, outside] = [d, outer];
    for (let i = 0; i < 60; i++) {
      const mid = (inside + outside) / 2;
      if (Math.abs(bruteForceZ(x1, n1, x2, n2, mid, factor)) > 1.959963984540054) outside = mid;
      else inside = mid;
    }
    return inside;
  };
  return { low: edge(-1), high: edge(1) };
}

test("the brute force reference reproduces the published Miettinen-Nurminen interval", () => {
  // R, PropCIs: diffscoreci(7, 34, 1, 34, 0.95) gives 0.0270416 to 0.3452912. It uses the n/(n-1) factor.
  const mn = bruteForceInterval(1, 34, 7, 34, 68 / 67);
  close(mn.low, 0.0270416, 1e-6);
  close(mn.high, 0.3452912, 1e-6);
  // The z statistics that R, gsDesign, gives with a rate at 0 or 1 under the null (adj = 0).
  close(bruteForceZ(84, 300, 0, 150, -0.2), -3.4641016, 1e-6);
  close(bruteForceZ(81, 100, 100, 100, 0.1), 3, 1e-6);
});

test("score interval matches the brute force reference and a published example", () => {
  // Fagerland, Lydersen and Laake (2015) print 0.028 to 0.34 for 7/34 and 1/34, without the factor.
  const f = scoreInterval(1, 34, 7, 34);
  close(f.low, 0.028, 5e-4);
  close(f.high, 0.34, 5e-3);
  const cases = [[48, 80, 56, 70], [3, 200, 10, 200], [66, 200, 85, 200], [1, 20, 6, 20], [520, 10000, 580, 10050], [0, 30, 4, 30], [2, 50000, 12, 50000]];
  const rand = seededRandom(11);
  for (let i = 0; i < 60; i++) {
    const n1 = 5 + Math.floor(rand() * 300);
    const n2 = 5 + Math.floor(rand() * 300);
    cases.push([Math.floor(rand() * (n1 + 1)), n1, Math.floor(rand() * (n2 + 1)), n2]);
  }
  for (const c of cases) {
    const got = scoreInterval(...c);
    const want = bruteForceInterval(...c);
    close(got.low, want.low, 1e-6, `low ${c}`);
    close(got.high, want.high, 1e-6, `high ${c}`);
  }
});

test("score interval holds every difference the test accepts, and no other", () => {
  const rand = seededRandom(5);
  for (let i = 0; i < 40; i++) {
    const n1 = 5 + Math.floor(rand() * 60);
    const n2 = 5 + Math.floor(rand() * 60);
    const c = [Math.floor(rand() * (n1 + 1)), n1, Math.floor(rand() * (n2 + 1)), n2];
    const { low, high } = scoreInterval(...c);
    for (let delta = -0.995; delta < 1; delta += 0.01) {
      if (Math.abs(delta - low) < 1e-6 || Math.abs(delta - high) < 1e-6) continue;
      const accepted = Math.abs(bruteForceZ(...c, delta)) <= 1.959963984540054;
      assert.equal(accepted, delta > low && delta < high, `${c} at ${delta}: ${low} to ${high}`);
    }
  }
});

test("the interval excludes 0 exactly when the z-test is significant", () => {
  const rand = seededRandom(42);
  let significant = 0;
  for (let i = 0; i < 8000; i++) {
    const c = randomArms(rand);
    const confidence = [0.8, 0.9, 0.95, 0.99][i % 4];
    const { low, high } = scoreInterval(...c, confidence);
    const { p } = twoProportionTest(...c);
    const excludes = low > 0 || high < 0;
    assert.equal(excludes, p < 1 - confidence, `${c} at ${confidence}: p = ${p}, ${low} to ${high}`);
    assert.ok(low >= -1 && high <= 1 && low <= high);
    if (excludes) significant++;
  }
  assert.ok(significant > 500 && significant < 7500, `the counts cover both sides: ${significant}`);
});

test("score interval works at rates of 0 and 1", () => {
  const none = scoreInterval(0, 10, 0, 10);
  close(none.low, -0.277533, 1e-6);
  close(none.high, 0.277533, 1e-6);
  assert.equal(scoreInterval(0, 10, 10, 10).high, 1);
  assert.equal(scoreInterval(10, 10, 0, 10).low, -1);
});

test("Fisher's exact test matches exact fractions", () => {
  // Fisher's tea tasting table: 34/70.
  close(fisherExact(1, 4, 3, 4), 34 / 70, 1e-12);
  // scipy.stats.fisher_exact([[1, 19], [6, 14]])
  close(fisherExact(1, 20, 6, 20), 0.09147609148, 1e-10);
  assert.equal(fisherExact(0, 10, 0, 10), 1);
  const choose = (n, k) => {
    let r = 1n;
    for (let i = 1n; i <= BigInt(k); i++) r = (r * (BigInt(n) - i + 1n)) / i;
    return r;
  };
  const rand = seededRandom(9);
  for (let i = 0; i < 300; i++) {
    const n1 = 1 + Math.floor(rand() * 40);
    const n2 = 1 + Math.floor(rand() * 40);
    const x1 = Math.floor(rand() * (n1 + 1));
    const x2 = Math.floor(rand() * (n2 + 1));
    const k = x1 + x2;
    const ways = (a) => (a > n1 || k - a > n2 ? 0n : choose(n1, a) * choose(n2, k - a));
    let sum = 0n;
    for (let a = 0; a <= k; a++) if (ways(a) <= ways(x1)) sum += ways(a);
    close(fisherExact(x1, n1, x2, n2), Number((sum * 10n ** 15n) / choose(n1 + n2, k)) / 1e15, 1e-9, `${x1}/${n1} ${x2}/${n2}`);
  }
  assert.ok(fisherExact(0, 1000000, 40, 1000000) < 1e-10);
});

test("small expected counts switch the verdict to the exact test", () => {
  const small = compareProportions(1, 20, 6, 20);
  assert.equal(small.method, "fisher-exact");
  close(small.minExpected, 3.5, 1e-12);
  assert.equal(small.significant, false);
  close(small.zTestP, 0.0375, 1e-4);
  const large = compareProportions(3, 200, 10, 200);
  assert.equal(large.method, "z-test");
  assert.equal(large.significant, true);
  assert.ok(large.interval.low > 0);
});

test("an exact p-value that equals the limit is not significant at any confidence", () => {
  // 0 of n - 1 against 1 of 1: the exact test gives p = 1/n.
  for (const [n, confidence] of [[5, 0.8], [10, 0.9], [20, 0.95], [100, 0.99]]) {
    const r = compareProportions(0, n - 1, 1, 1, confidence);
    close(r.p, 1 / n, 1e-12);
    assert.equal(r.significant, false, `p = 1/${n} at ${confidence}`);
    assert.equal(compareProportions(0, n, 1, 1, confidence).significant, true, `p = 1/${n + 1} at ${confidence}`);
  }
});

test("a very small p-value is not rounded to 0", () => {
  const { p } = twoProportionTest(500, 10000, 1000, 10000);
  assert.ok(p > 0 && p < 1e-30, String(p));
});

test("sample size for an unequal split reaches the power, and one user less does not", () => {
  const za = normalQuantile(0.975);
  const power = (p1, p2, n1, n2) => {
    const pooled = (n1 * p1 + n2 * p2) / (n1 + n2);
    const sd0 = Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2));
    const sd1 = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);
    return normalCdf((Math.abs(p2 - p1) - za * sd0) / sd1);
  };
  for (const share of [0.1, 0.25, 0.5, 0.8, 0.9]) {
    for (const [p1, p2] of [[0.1, 0.12], [0.05, 0.04], [0.5, 0.6]]) {
      const { control, variant } = sampleSizes(p1, p2, { share });
      close(control / (control + variant), share, 0.002, `share ${share}`);
      assert.ok(power(p1, p2, control, variant) >= 0.8 - 1e-6);
      assert.ok(power(p1, p2, control - 3, variant - 3) < 0.8);
    }
  }
  assert.deepEqual(sampleSizes(0.1, 0.12), { control: 3841, variant: 3841 });
  assert.equal(sampleSizePerArm(0.1, 0.12), 3841);
});
