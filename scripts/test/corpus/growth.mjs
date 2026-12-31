// Time tests that do not depend on the speed of the machine: they compare the time for a
// text with the time for a part of it.

/** The first `size` characters of `unit` repeated. */
export const fill = (unit, size) => unit.repeat(Math.ceil(size / unit.length)).slice(0, size);

/**
 * Null when the time of run(make(size)) grows about as fast as the size, or a sentence.
 * Four times the text takes about 4 times as long when each part is read a fixed number of
 * times, and 16 times as long when each part is compared with all others. `sizes` go up in
 * steps of four, so slow code fails at a small size and does not run for minutes.
 */
export function growsTooFast(run, make, sizes = [16_000, 64_000, 256_000, 1_000_000]) {
  const texts = sizes.map(make);
  const time = (text) => {
    const start = performance.now();
    run(text);
    return performance.now() - start;
  };
  run(texts[0]); // the first run also pays for compiling the code
  let last = time(texts[0]);
  for (let n = 1; n < texts.length; n++) {
    let ms = time(texts[n]);
    // Another program can take the processor for a moment: only a result that comes back counts.
    for (let retry = 0; retry < 3 && ms > MIN_MS && ms > last * MAX_GROWTH; retry++) {
      last = Math.max(last, time(texts[n - 1]));
      ms = Math.min(ms, time(texts[n]));
    }
    if (ms > MIN_MS && ms > last * MAX_GROWTH) return `${texts[n - 1].length} characters took ${Math.round(last)} ms, ${texts[n].length} took ${Math.round(ms)} ms`;
    last = ms;
  }
  return null;
}
const MAX_GROWTH = 10;
const MIN_MS = 100; // below this a pause of the machine weighs more than the code
