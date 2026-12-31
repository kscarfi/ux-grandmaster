// Statistics for UX analytics. No dependencies. Each method names its source.

/**
 * Standard normal CDF.
 * Uses the complementary error function approximation from W. J. Cody's rational
 * Chebyshev approximation as given in Numerical Recipes (erfc, fractional error
 * below 1.2e-7 everywhere).
 */
export function normalCdf(z) {
  return 1 - 0.5 * erfc(z / Math.SQRT2);
}

function erfc(x) {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r =
    t *
    Math.exp(
      -z * z -
        1.26551223 +
        t *
          (1.00002368 +
            t *
              (0.37409196 +
                t *
                  (0.09678418 +
                    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))),
    );
  return x >= 0 ? r : 2 - r;
}

/**
 * Inverse standard normal CDF.
 * Peter J. Acklam's algorithm (relative error below 1.15e-9), refined with one
 * Newton step.
 */
export function normalQuantile(p) {
  if (!(p > 0 && p < 1)) throw new Error(`Probability must be between 0 and 1, got ${p}`);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pLow = 0.02425;
  let q;
  let x;
  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= 1 - pLow) {
    q = p - 0.5;
    const r = q * q;
    x = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  const e = normalCdf(x) - p;
  const u = e * Math.sqrt(2 * Math.PI) * Math.exp((x * x) / 2);
  return x - u / (1 + (x * u) / 2);
}

/**
 * Wilson score interval for a proportion (Wilson 1927). Better than the normal
 * approximation for small samples and rates near 0 or 1.
 */
export function wilsonInterval(successes, n, confidence = 0.95) {
  if (n === 0) return { low: 0, high: 1 };
  const z = normalQuantile(1 - (1 - confidence) / 2);
  const p = successes / n;
  const denom = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return { low: Math.max(0, center - half), high: Math.min(1, center + half) };
}

/**
 * Newcombe's hybrid score interval for a difference of two proportions
 * (Newcombe 1998, method 10). Interval for p2 - p1.
 */
export function newcombeInterval(x1, n1, x2, n2, confidence = 0.95) {
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const w1 = wilsonInterval(x1, n1, confidence);
  const w2 = wilsonInterval(x2, n2, confidence);
  const d = p2 - p1;
  const low = d - Math.sqrt((p2 - w2.low) ** 2 + (w1.high - p1) ** 2);
  const high = d + Math.sqrt((w2.high - p2) ** 2 + (p1 - w1.low) ** 2);
  return { low, high };
}

/** Two-sided two-proportion z-test with pooled variance. Returns z and p-value. */
export function twoProportionTest(x1, n1, x2, n2) {
  const pPool = (x1 + x2) / (n1 + n2);
  const se = Math.sqrt(pPool * (1 - pPool) * (1 / n1 + 1 / n2));
  if (se === 0) return { z: 0, p: 1 };
  const z = (x2 / n2 - x1 / n1) / se;
  return { z, p: twoSidedP(z) };
}

/** Taken from the tail itself: 1 minus the CDF would round a very small p-value to 0. */
function twoSidedP(z) {
  return erfc(Math.abs(z) / Math.SQRT2);
}

/**
 * The control rate that fits both arms best when the variant rate is exactly `delta`
 * higher (restricted maximum likelihood). The likelihood has one peak, so the point
 * where its slope changes sign is found by bisection.
 */
function restrictedRate(x1, n1, x2, n2, delta) {
  let lo = Math.max(0, -delta);
  let hi = Math.min(1, 1 - delta);
  for (let i = 0; i < 60; i++) {
    const p = (lo + hi) / 2;
    const q = p + delta;
    const slope = x1 / p - (n1 - x1) / (1 - p) + x2 / q - (n2 - x2) / (1 - q);
    if (slope > 0) lo = p;
    else hi = p;
  }
  return (lo + hi) / 2;
}

/** The z statistic for "the variant rate is exactly delta higher". At delta 0 it is the pooled z-test. */
function scoreZ(x1, n1, x2, n2, delta) {
  if (delta === 0) return twoProportionTest(x1, n1, x2, n2).z;
  const p = restrictedRate(x1, n1, x2, n2, delta);
  const q = p + delta;
  return (x2 / n2 - x1 / n1 - delta) / Math.sqrt(Math.max(0, (p * (1 - p)) / n1 + (q * (1 - q)) / n2));
}

/**
 * Score interval for a difference of two proportions, p2 - p1: every difference that
 * the z-test does not reject (Mee 1984; the interval of Miettinen and Nurminen 1985
 * without the n/(n-1) factor). The pooled z-test is this test at a difference of 0,
 * so the interval excludes 0 exactly when that test is significant.
 */
export function scoreInterval(x1, n1, x2, n2, confidence = 0.95) {
  const limit = criticalZ(confidence);
  const observed = x2 / n2 - x1 / n1;
  const rejected = (delta) => Math.abs(scoreZ(x1, n1, x2, n2, delta)) > limit;
  const bound = (outer) => {
    if (observed === outer) return outer;
    let inside = observed;
    let outside = outer;
    // Look at 0 first, so that the bound and the test agree on it to the last digit.
    if (observed * outer < 0) {
      if (rejected(0)) outside = 0;
      else inside = 0;
    }
    for (let i = 0; i < 60; i++) {
      const mid = (inside + outside) / 2;
      if (rejected(mid)) outside = mid;
      else inside = mid;
    }
    return inside;
  };
  return { low: bound(-1), high: bound(1) };
}

function criticalZ(confidence) {
  return normalQuantile(1 - (1 - confidence) / 2);
}

/**
 * Fisher's exact test, two-sided: the chance of a table that is no more likely than the
 * observed one, given the row and column totals (Fisher 1935). Same rule as fisher.test in R.
 */
export function fisherExact(x1, n1, x2, n2) {
  const total = x1 + x2;
  // The chance of a + 1 conversions in arm 1, as a multiple of the chance of a.
  const step = (a) => ((total - a) * (n1 - a)) / ((a + 1) * (n2 - total + a + 1));
  const tolerance = 1 + 1e-7;
  let all = 1; // everything is relative to the observed table
  let asRare = 1;
  const add = (weight) => {
    all += weight;
    if (weight <= tolerance) asRare += weight;
  };
  for (let a = x1, w = 1; a < Math.min(n1, total); a++) add((w *= step(a)));
  for (let a = x1, w = 1; a > Math.max(0, total - n2); a--) add((w /= step(a - 1)));
  return Math.min(1, asRare / all);
}

/** Below this expected count the normal approximation is poor (the usual rule, see Cochran 1954). */
export const MIN_EXPECTED_COUNT = 5;

/**
 * Compare two arms with one method for the verdict and the interval. The verdict comes
 * from the pooled z-test, or from Fisher's exact test when an expected count is small;
 * the interval is only an approximation then.
 */
export function compareProportions(x1, n1, x2, n2, confidence = 0.95) {
  const pooled = (x1 + x2) / (n1 + n2);
  const minExpected = Math.min(n1, n2) * Math.min(pooled, 1 - pooled);
  const small = minExpected < MIN_EXPECTED_COUNT;
  const { z, p: zTestP } = twoProportionTest(x1, n1, x2, n2);
  const p = small ? fisherExact(x1, n1, x2, n2) : zTestP;
  return {
    method: small ? "fisher-exact" : "z-test",
    z,
    p,
    zTestP,
    minExpected,
    // 1 - 0.95 is a little more than 0.05 in floating point, and an exact p can be 0.05.
    significant: small ? p * (1 + 1e-9) < 1 - confidence : Math.abs(z) > criticalZ(confidence),
    interval: scoreInterval(x1, n1, x2, n2, confidence),
  };
}

/**
 * Chi-square goodness-of-fit p-value for df = 1, via the normal distribution
 * (a chi-square with one degree of freedom is the square of a standard normal).
 */
export function chiSquareP1(stat) {
  return twoSidedP(Math.sqrt(stat));
}

/**
 * Sample ratio mismatch check. A tiny p-value means the observed split differs
 * from the planned split by more than chance, so the experiment is likely broken
 * (assignment, logging or bot filtering) and its results should not be trusted.
 * Threshold 0.001 follows common industry practice (Kohavi, Tang and Xu,
 * "Trustworthy Online Controlled Experiments", 2020, chapter 21).
 */
export const SRM_THRESHOLD = 0.001;

export function sampleRatioMismatch(n1, n2, expectedShare1 = 0.5) {
  const total = n1 + n2;
  const e1 = total * expectedShare1;
  const e2 = total - e1;
  const stat = (n1 - e1) ** 2 / e1 + (n2 - e2) ** 2 / e2;
  const p = chiSquareP1(stat);
  return { stat, p, mismatch: p < SRM_THRESHOLD };
}

/**
 * Users needed in each arm to detect a change from baseline rate p1 to p2 with a
 * two-sided test (standard two-proportion formula, e.g. Fleiss, Levin and Paik,
 * "Statistical Methods for Rates and Proportions", 2003, with their extension to
 * unequal samples). `share` is the control arm's share of all users.
 */
export function sampleSizes(p1, p2, { share = 0.5, alpha = 0.05, power = 0.8 } = {}) {
  if (p1 === p2) throw new Error("The baseline and target rates must differ.");
  const za = normalQuantile(1 - alpha / 2);
  const zb = normalQuantile(power);
  const ratio = (1 - share) / share;
  const pBar = (p1 + ratio * p2) / (1 + ratio);
  const control =
    (za * Math.sqrt((1 + ratio) * pBar * (1 - pBar)) + zb * Math.sqrt(ratio * p1 * (1 - p1) + p2 * (1 - p2))) ** 2 /
    (ratio * (p2 - p1) ** 2);
  return { control: Math.ceil(control), variant: Math.ceil(control * ratio) };
}

/** Users needed per arm for a 50/50 split. */
export function sampleSizePerArm(p1, p2, options = {}) {
  return sampleSizes(p1, p2, { ...options, share: 0.5 }).control;
}

export function pct(x, digits = 1) {
  return `${(x * 100).toFixed(digits)}%`;
}
