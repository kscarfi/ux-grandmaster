// uxg cohort: retention table from an activity CSV.

import { parseArgs } from "node:util";
import { dateReader, readCsv } from "../lib/csv.mjs";
import { pct } from "../lib/stats.mjs";

export const help = `Usage:
  uxg cohort <activity.csv> [options]

Groups users by the period they started in, then shows the share still
active in each later period. Period 0 is the start period, so it is 100%.

Options:
  --user <column>       User id column. Default: user_id.
  --start <column>      Start date column (sign-up, first purchase). Default: signup_date.
  --activity <column>   Activity date column. Default: activity_date.
  --period <week|month> Default: week. Weeks start on Monday, in UTC.
  --periods <n>         Number of periods to show. Default: 8.
  --date-format <order> dmy or mdy, for dates such as 05/01/2026.
  --delimiter <char>    comma, semicolon, tab or another character. Default: found
                        from the header line.
  --json                Print JSON.

Dates can be ISO 8601 (2026-01-31, 2026-01-31T10:00:00Z), epoch seconds or epoch
milliseconds. A time without a zone is read as UTC. A numeric date that does not
start with the year needs --date-format. 2026013110 and 202601311030 are read as a date
with its hour and minute, not as epoch time.

Recent cohorts have not had time to reach later periods. Those cells are left
empty, not shown as 0%. The last period is over when the newest date in the file
is on its last day. Until then its rates are marked "so far": they can still rise.
In JSON such a cell has unfinished: true, rate: null and rateSoFar.

Exit codes: 0 done, 2 usage or input error.

Example:
  uxg cohort activity.csv --period month --periods 6`;

export function run(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      user: { type: "string", default: "user_id" },
      start: { type: "string", default: "signup_date" },
      activity: { type: "string", default: "activity_date" },
      period: { type: "string", default: "week" },
      periods: { type: "string", default: "8" },
      "date-format": { type: "string" },
      delimiter: { type: "string" },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) return { output: help, code: 0 };
  if (positionals.length !== 1) throw usage("Give one CSV file.");
  if (!["week", "month"].includes(values.period)) throw usage("--period must be week or month.");
  const periods = Number.parseInt(values.periods, 10);
  if (!Number.isInteger(periods) || periods < 1) throw usage("--periods must be a positive whole number.");

  const readDate = dateReader(values["date-format"]);
  const rows = readCsv(positionals[0], [values.user, values.start, values.activity], { delimiter: values.delimiter });
  const bucket = values.period === "week" ? weekIndex : monthIndex;
  const label = values.period === "week" ? weekLabel : monthLabel;

  const users = new Map();
  let newest = -Infinity;
  for (const [i, r] of rows.entries()) {
    const id = r[values.user].trim();
    if (!id) continue;
    const start = readDate(r[values.start], i, values.start);
    const act = r[values.activity].trim() ? readDate(r[values.activity], i, values.activity) : null;
    let u = users.get(id);
    if (!u) {
      u = { start: bucket(start), active: new Set() };
      users.set(id, u);
    } else {
      u.start = Math.min(u.start, bucket(start));
    }
    if (act !== null) u.active.add(bucket(act));
    newest = Math.max(newest, start, act ?? -Infinity);
  }
  const latest = bucket(newest);
  const unfinished = bucket(newest + DAY) === latest;

  const cohorts = new Map();
  for (const u of users.values()) {
    if (!cohorts.has(u.start)) cohorts.set(u.start, []);
    cohorts.get(u.start).push(u);
  }

  const table = [...cohorts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([start, list]) => {
      const cells = [];
      for (let k = 0; k < periods; k++) {
        if (start + k > latest) {
          cells.push(null);
          continue;
        }
        const active = k === 0 ? list.length : list.filter((u) => u.active.has(start + k)).length;
        const rate = active / list.length;
        cells.push(k > 0 && unfinished && start + k === latest ? { active, rate: null, rateSoFar: rate, unfinished } : { active, rate });
      }
      return { cohort: label(start), size: list.length, ...(unfinished && start === latest ? { sizeSoFar: true } : {}), cells };
    });

  const newestDate = users.size ? new Date(newest).toISOString().slice(0, 10) : null;
  if (values.json) return { output: JSON.stringify({ period: values.period, newestDate, cohorts: table }, null, 2), code: 0 };

  const head = Array.from({ length: periods }, (_, k) => `${values.period === "week" ? "W" : "M"}${k}`);
  const cell = (x) => (!x ? "" : x.unfinished ? `${pct(x.rateSoFar, 0)} so far` : pct(x.rate, 0));
  const marked = table.some((c) => c.sizeSoFar || c.cells.some((x) => x?.unfinished));
  const lines = [
    `| Cohort | Users | ${head.join(" | ")} |`,
    `|---|---|${head.map(() => "---").join("|")}|`,
    ...table.map((c) => `| ${c.cohort} | ${c.size}${c.sizeSoFar ? " so far" : ""} | ${c.cells.map(cell).join(" | ")} |`),
    ``,
    `Period 0 counts every user in the cohort. Later periods count users with any activity in that ${values.period}.`,
    `Empty cells: the period has not happened yet for that cohort. Small cohorts swing a lot, read them with care.`,
    ...(marked
      ? [
          `"So far": the ${values.period} of ${label(latest)} is not over: the newest date in the file is ${newestDate}. ` +
            `Do not compare these numbers with finished ${values.period}s, they can still rise.`,
        ]
      : []),
  ];
  return { output: lines.join("\n"), code: 0 };
}

const DAY = 86400000;
// 1970-01-05 was a Monday; counting weeks from it gives Monday-start weeks.
const MONDAY_EPOCH = Date.UTC(1970, 0, 5);

function weekIndex(t) {
  return Math.floor((t - MONDAY_EPOCH) / (7 * DAY));
}
function weekLabel(i) {
  return new Date(MONDAY_EPOCH + i * 7 * DAY).toISOString().slice(0, 10);
}
function monthIndex(t) {
  const d = new Date(t);
  return d.getUTCFullYear() * 12 + d.getUTCMonth();
}
function monthLabel(i) {
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
}

function usage(msg) {
  const e = new Error(msg);
  e.name = "UsageError";
  return e;
}
