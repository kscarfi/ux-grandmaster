// uxg funnel: step-by-step conversion from an event CSV, with segments.

import { parseArgs } from "node:util";
import { dateReader, readCsv } from "../lib/csv.mjs";
import { pct, wilsonInterval } from "../lib/stats.mjs";

/** Segments with fewer users than this at a step are flagged as too small to read. */
export const MIN_SEGMENT_USERS = 30;

/** Event names listed when a step does not exist. */
const MAX_EVENT_NAMES = 20;

export const help = `Usage:
  uxg funnel <events.csv> --steps <step1,step2,...> [options]

Counts users who reach each step. A user reaches step k only after reaching
every earlier step. With --time, each step must also happen at or after the
step before it. A user who does a later step first and then completes the
steps in order still counts.

Every step must be an event name in the file. A step that never occurs is an
error, because a misspelled name looks like a 100% drop.

Options:
  --user <column>      User id column. Default: user_id.
  --event <column>     Event name column. Default: event.
  --time <column>      Timestamp column. When set, steps must happen in order.
  --segment <column>   Break the funnel down by this column (device, country, ...).
  --focus <step>       Step to show segment intervals for. Default: the step
                       with the lowest step conversion.
  --allow-empty <step> Accept that this step has no events yet. Repeatable. The steps
                       after it are shown as "not reached".
  --date-format <order>
                       dmy or mdy, for --time values such as 05/01/2026.
  --delimiter <char>   comma, semicolon, tab or another character. Default: found
                       from the header line.
  --json               Print JSON.

Times can be ISO 8601 (2026-01-31T10:00:00Z), epoch seconds or epoch milliseconds.
A time without a zone is read as UTC. A numeric date that does not start with the
year needs --date-format. 2026013110 and 202601311030 are read as a date with its hour
and minute, not as epoch time. Spaces around values are ignored.

Segments with fewer than ${MIN_SEGMENT_USERS} users entering a step are flagged.

Exit codes: 0 done, 1 no user reached the first step, 2 usage or input error, or a
step that never occurs in the file.

Example:
  uxg funnel events.csv --steps view_product,add_to_cart,checkout,paid --segment device`;

export function run(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      steps: { type: "string" },
      user: { type: "string", default: "user_id" },
      event: { type: "string", default: "event" },
      time: { type: "string" },
      segment: { type: "string" },
      focus: { type: "string" },
      "allow-empty": { type: "string", multiple: true, default: [] },
      "date-format": { type: "string" },
      delimiter: { type: "string" },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) return { output: help, code: 0 };
  if (positionals.length !== 1) throw usage("Give one CSV file.");
  if (!values.steps) throw usage("--steps is required, as a comma-separated list in funnel order.");
  const steps = values.steps.split(",").map((s) => s.trim()).filter(Boolean);
  if (steps.length < 2) throw usage("A funnel needs at least two steps.");

  const allowEmpty = values["allow-empty"].map((name) => name.trim());
  const notSteps = allowEmpty.filter((name) => !steps.includes(name));
  if (notSteps.length) throw usage(`--allow-empty must name a step from --steps. Got "${notSteps[0]}".`);

  const readTime = dateReader(values["date-format"]);
  const required = [values.user, values.event, values.time, values.segment].filter(Boolean);
  const rows = readCsv(positionals[0], required, { delimiter: values.delimiter });

  // Collect, per user, the times of each step and their segment.
  const users = new Map();
  const eventCounts = new Map();
  const segmentConflicts = new Set();
  let withoutUser = 0;
  for (const [i, r] of rows.entries()) {
    const step = r[values.event].trim();
    eventCounts.set(step, (eventCounts.get(step) ?? 0) + 1);
    const id = r[values.user].trim();
    if (!id) {
      withoutUser++;
      continue;
    }
    const segment = values.segment ? r[values.segment].trim() : null;
    let u = users.get(id);
    if (!u) {
      u = { times: new Map(), segment };
      users.set(id, u);
    } else if (u.segment !== segment) {
      segmentConflicts.add(id);
    }
    if (!steps.includes(step)) continue;
    const t = values.time ? readTime(r[values.time], i, values.time) : 0;
    if (!u.times.has(step)) u.times.set(step, []);
    u.times.get(step).push(t);
  }
  for (const u of users.values()) for (const list of u.times.values()) list.sort((a, b) => a - b);

  const empty = [...new Set(steps)].filter((s) => !eventCounts.has(s));
  const firstEmpty = steps.findIndex((s) => empty.includes(s));
  const unknown = empty.filter((s) => !allowEmpty.includes(s));
  if (unknown.length) throw usage(unknownSteps(unknown, eventCounts, steps));

  const reached = (u) => {
    let k = 0;
    let last = -Infinity;
    const used = new Map(); // a step may be listed twice; each event counts once
    for (const s of steps) {
      // The first time this step happens at or after the previous step.
      const times = u.times.get(s) ?? [];
      const i = times.findIndex((x, n) => n >= (used.get(s) ?? 0) && x >= last);
      if (i === -1) break;
      used.set(s, i + 1);
      last = times[i];
      k++;
    }
    return k;
  };

  const tally = (group) => {
    const counts = steps.map(() => 0);
    for (const u of group) {
      const k = reached(u);
      for (let i = 0; i < k; i++) counts[i]++;
    }
    return steps.map((s, i) => {
      const entered = i === 0 ? counts[0] : counts[i - 1];
      const ci = i === 0 ? null : wilsonInterval(counts[i], entered);
      return {
        step: s,
        users: counts[i],
        ofStart: counts[0] ? counts[i] / counts[0] : 0,
        stepConversion: i === 0 ? null : entered ? counts[i] / entered : 0,
        interval: ci,
        dropOff: i === 0 ? 0 : entered - counts[i],
        entered,
        ...(empty.includes(s) ? { noEvents: true } : firstEmpty !== -1 && i > firstEmpty ? { notReached: true } : {}),
        small: i > 0 && entered < MIN_SEGMENT_USERS,
      };
    });
  };

  // Users who have a step but never the step before it: often a tracking gap. A step that is
  // listed again (a,b,a) says nothing here: its users without the step before just stopped.
  const skipped = steps.flatMap((step, i) => {
    const before = steps[i - 1];
    if (i === 0 || steps.indexOf(step) < i || empty.includes(before)) return [];
    const without = [...users.values()].filter((u) => u.times.has(step) && !u.times.has(before));
    if (!without.length) return [];
    const bySegment = new Map();
    for (const u of without) bySegment.set(u.segment || "(blank)", (bySegment.get(u.segment || "(blank)") ?? 0) + 1);
    const largest = [...bySegment].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([name, n]) => `${name} ${n}`);
    return [{ step, before, users: without.length, where: values.segment ? ` (${values.segment}: ${largest.join(", ")})` : "" }];
  });

  const all = tally(users.values());
  if (all[0].users === 0) {
    return { output: `No user reached the first step "${steps[0]}". Check --steps and --event.`, code: 1 };
  }
  // The step with the biggest absolute loss, and the one with the lowest rate. A step
  // without events, and the steps after it, say nothing about users.
  const readable = all.slice(1).filter((s) => !unreadable(s) && s.entered > 0);
  const worst = readable.length ? readable.reduce((a, b) => (b.dropOff > a.dropOff ? b : a)) : null;
  const lowest = readable.length ? readable.reduce((a, b) => (b.stepConversion < a.stepConversion ? b : a)) : null;
  let focus = lowest ?? all[1];
  if (values.focus) {
    if (!steps.slice(1).includes(values.focus)) throw usage(`--focus must be one of: ${steps.slice(1).join(", ")}.`);
    focus = all[steps.indexOf(values.focus, 1)];
  }

  let segments = null;
  if (values.segment) {
    const groups = new Map();
    for (const u of users.values()) {
      const key = u.segment || "(blank)";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(u);
    }
    segments = [...groups.entries()]
      .map(([name, list]) => ({ name, steps: tally(list) }))
      .sort((a, b) => b.steps[0].users - a.steps[0].users);
  }

  const result = {
    users: users.size,
    steps: all,
    biggestDrop: worst && { step: worst.step, lost: worst.dropOff, conversion: worst.stepConversion },
    lowestConversion: lowest && { step: lowest.step, conversion: lowest.stepConversion },
    focus: focus.step,
    segments,
    warnings: [
      ...(segmentConflicts.size
        ? [`${segmentConflicts.size} user(s) appear in more than one ${values.segment}; their first value was used.`]
        : []),
      ...(withoutUser ? [`${withoutUser} row(s) without a ${values.user} were left out.`] : []),
      ...skipped.map(
        ({ step, before, users: n, where }) =>
          `${n} user(s) have "${step}" but no "${before}" event${where}, so this funnel does not count them at "${step}" or later. ` +
          `If "${before}" is not optional, check whether it was not recorded for some users or from some date on.`,
      ),
      ...empty.map(
        (s) =>
          `"${s}" has no events in this file (--allow-empty). ` +
          (steps.slice(steps.indexOf(s) + 1).some((later) => !empty.includes(later))
            ? `Its numbers, and those of the steps after it, say nothing about users. Leave it out of --steps to read the later steps.`
            : `Its numbers say nothing about users.`),
      ),
      ...(segments?.length > 1 && segments.length * (steps.length - 1) > 2
        ? [`${segments.length} segments are compared (multiple comparisons), so one can stand out by chance. Confirm it on other data.`]
        : []),
      ...(values.time ? [] : ["No --time column: step order inside a user's history was not checked."]),
    ],
  };
  if (values.json) return { output: JSON.stringify(result, null, 2), code: 0 };

  const lines = [
    `| Step | Users | Of start | Step conversion | 95% interval | Lost |`,
    `|---|---|---|---|---|---|`,
    ...all.map((s) => {
      if (s.noEvents) return `| ${s.step} | 0 | ${pct(0)} | no events |  |  |`;
      if (s.notReached) return `| ${s.step} |  |  | not reached |  |  |`;
      return (
        `| ${s.step} | ${s.users} | ${pct(s.ofStart)} | ${s.stepConversion === null ? "" : pct(s.stepConversion)} | ` +
        `${s.interval ? `${pct(s.interval.low)} to ${pct(s.interval.high)}` : ""} | ${s.dropOff || ""} |`
      );
    }),
    ...(worst
      ? [
          ``,
          `Most users lost: into "${worst.step}", ${worst.dropOff} users (${pct(worst.stepConversion)} step conversion).`,
          `Lowest step conversion: into "${lowest.step}" (${pct(lowest.stepConversion)}).`,
        ]
      : []),
  ];
  if (segments) {
    lines.push(
      ``,
      `Step conversion by ${values.segment}:`,
      ``,
      `| ${values.segment} | Users | ${steps.slice(1).join(" | ")} |`,
      `|---|---|${steps.slice(1).map(() => "---").join("|")}|`,
      ...segments.map(
        (seg) =>
          `| ${seg.name} | ${seg.steps[0].users} | ` +
          seg.steps
            .slice(1)
            .map((s) => (unreadable(s) ? (s.noEvents ? "no events" : "not reached") : `${pct(s.stepConversion)}${s.small ? "*" : ""}`))
            .join(" | ") +
          " |",
      ),
    );
    if (segments.some((seg) => seg.steps.some((s) => s.small && !unreadable(s)))) {
      lines.push(`* fewer than ${MIN_SEGMENT_USERS} users entered this step: too small to read.`);
    }
    const idx = all.indexOf(focus);
    if (!unreadable(focus)) lines.push(``, `Into "${focus.step}" by ${values.segment}, with 95% intervals:`, ``, `| ${values.segment} | Entered | Converted | Rate | 95% interval |`, `|---|---|---|---|---|`);
    for (const seg of unreadable(focus) ? [] : segments) {
      const s = seg.steps[idx];
      lines.push(
        `| ${seg.name} | ${s.entered} | ${s.users} | ${pct(s.stepConversion)} | ` +
          `${pct(s.interval.low)} to ${pct(s.interval.high)} |`,
      );
    }
  }
  if (result.warnings.length) lines.push(``, ...result.warnings.map((w) => `Note: ${w}`));
  lines.push(
    `Before concluding: check for a tracking change on these dates, and compare segments of similar size. ` +
      `A gap that disappears when you split by another column (Simpson's paradox) is not a real gap.`,
  );
  return { output: lines.join("\n"), code: 0 };
}

/** Whether the numbers of a step come from a step without events, not from users. */
const unreadable = (step) => step.noEvents || step.notReached;

/** The error for steps that never occur: what the file has, and the names that come closest. */
function unknownSteps(unknown, eventCounts, steps) {
  const names = [...eventCounts].filter(([name]) => name).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const fold = (name) => name.toLowerCase().replace(/[\s_-]+/g, "");
  const listed = names.slice(0, MAX_EVENT_NAMES).map(([name, count]) => `${name} (${count})`);
  const more = names.length - listed.length;
  return [
    ...unknown.map((step) => {
      const near = nearNames(names.map(([name]) => name).filter((name) => !steps.includes(name)), step, fold).map((name) => `"${name}"`);
      return `No event is named "${step}".` + (near.length ? ` Did you mean ${near.join(" or ")}?` : "");
    }),
    names.length
      ? `Event names in the file: ${listed.join(", ")}${more > 0 ? `, and ${more} more` : ""}.`
      : `The event column has no names in it. Check --event.`,
    `If a step really has no events yet, add --allow-empty "${unknown[0]}".`,
  ].join("\n");
}

/** The names that differ from `step` only in case or separators, or else the up to 3 with the fewest typing mistakes. */
function nearNames(names, step, fold) {
  const wanted = fold(step);
  const same = names.filter((name) => fold(name) === wanted);
  if (same.length) return same;
  // One mistake in a short name, two in a longer one. More would suggest other steps.
  const allowed = wanted.length < 4 ? 0 : wanted.length < 8 ? 1 : 2;
  // step_2 is not a mistyped step_3, and "unsubscribe" is not a mistyped "subscribe".
  const digits = (text) => text.replace(/\D+/g, " ").trim();
  const isPrefixed = (a, b) => Math.abs(a.length - b.length) === 2 && (a.endsWith(b) || b.endsWith(a));
  return names
    .filter((name) => digits(name) === digits(step) && !isPrefixed(fold(name), wanted))
    .map((name) => ({ name, mistakes: mistakesBetween(fold(name), wanted) }))
    .filter((n) => n.mistakes <= allowed)
    .sort((a, b) => a.mistakes - b.mistakes)
    .slice(0, 3)
    .map((n) => n.name);
}

/** How many letters are missing, added, wrong or swapped with their neighbor. */
function mistakesBetween(a, b) {
  if (Math.abs(a.length - b.length) > 2) return Infinity;
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    rows.push([i]);
    for (let j = 1; j <= b.length; j++) {
      const wrong = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + wrong);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, rows[i - 2][j - 2] + 1);
      rows[i].push(best);
    }
  }
  return rows[a.length][b.length];
}

function usage(msg) {
  const e = new Error(msg);
  e.name = "UsageError";
  return e;
}
