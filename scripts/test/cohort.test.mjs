import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "..", "uxg.mjs");
const run = (args, env = {}) => spawnSync(process.execPath, [CLI, "cohort", ...args], { encoding: "utf8", env: { ...process.env, ...env } });
function tmp(rows) {
  const f = join(mkdtempSync(join(tmpdir(), "uxg-cohort-")), "a.csv");
  writeFileSync(f, Array.isArray(rows) ? ["user_id,signup_date,activity_date", ...rows].join("\n") : rows);
  return f;
}

test("times without a zone are UTC on every machine", () => {
  // Sunday 23:30 and Monday 00:30, UTC. In Los Angeles time they would move by a day.
  const csv = tmp(["a,2026-01-04 23:30:00,2026-01-04 23:30:00", "b,2026-01-05T00:30:00,2026-01-05T00:30:00"]);
  for (const TZ of ["America/Los_Angeles", "UTC", "Pacific/Auckland"]) {
    const r = run([csv, "--json"], { TZ });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout).cohorts.map((c) => c.cohort), ["2025-12-29", "2026-01-05"], TZ);
  }
});

test("a date that can be read two ways is refused, and --date-format decides", () => {
  // 1.3.0 read 05/01/2026 as May 1 without a word.
  const csv = tmp(["a,05/01/2026,05/01/2026", "b,06/01/2026,07/01/2026"]);
  const r = run([csv, "--period", "month"]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Row 2, column "signup_date": .*05\/01\/2026/);
  assert.match(r.stderr, /--date-format dmy/);
  const cohorts = (order) => JSON.parse(run([csv, "--period", "month", "--date-format", order, "--json"]).stdout).cohorts.map((c) => c.cohort);
  assert.deepEqual(cohorts("dmy"), ["2026-01"]);
  assert.deepEqual(cohorts("mdy"), ["2026-05", "2026-06"]);
  assert.equal(run([csv, "--date-format", "iso"]).status, 2);
});

test("epoch seconds and milliseconds work", () => {
  const t = Date.UTC(2026, 0, 6);
  const r = run([tmp([`a,${t / 1000},${t}`]), "--json"]);
  assert.equal(JSON.parse(r.stdout).cohorts[0].cohort, "2026-01-05");
});

test("a date with its hour, written as one number, gives the right cohort", () => {
  // Read as epoch seconds, all three users started in March 2034.
  const csv = tmp(["1,2026010510,2026011310", "2,2026020110,2026020110", "3,202603011030,202603151030"]);
  const r = run([csv, "--period", "month", "--json"]);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout).cohorts.map((c) => c.cohort), ["2026-01", "2026-02", "2026-03"]);
});

test("a column of date-hours with an empty cell, as pandas writes it, gives the right rates", () => {
  // pandas writes the whole column as floats. Read as epoch seconds, nobody came back.
  const csv = tmp(["1,2026010510,2026010510.0", "1,2026010510,2026011310.0", "2,2026020110,", "3,2026030110,2026031510.0"]);
  const r = run([csv, "--periods", "3", "--json"]);
  assert.equal(r.status, 0, r.stderr);
  const { cohorts, newestDate } = JSON.parse(r.stdout);
  assert.equal(newestDate, "2026-03-15");
  assert.deepEqual(cohorts.map((c) => [c.cohort, ...c.cells.map((x) => x.rate)]), [["2026-01-05", 1, 1, 0], ["2026-01-26", 1, 0, 0], ["2026-02-23", 1, 0, 1]]);
});

test("a period that is not over yet is marked and has no final rate", () => {
  // The newest event is on Wednesday of the week that starts on 2026-01-12.
  const rows = ["a,2026-01-05,2026-01-12", "b,2026-01-05,2026-01-06", "c,2026-01-12,2026-01-14"];
  const csv = tmp(rows);
  const [first, second] = JSON.parse(run([csv, "--periods", "3", "--json"]).stdout).cohorts;
  assert.deepEqual(first.cells[0], { active: 2, rate: 1 });
  assert.deepEqual(first.cells[1], { active: 1, rate: null, rateSoFar: 0.5, unfinished: true });
  assert.equal(first.cells[2], null);
  assert.equal(second.sizeSoFar, true, "more users can still join the newest cohort");
  const text = run([csv, "--periods", "3"]).stdout;
  assert.match(text, /\| 2026-01-05 \| 2 \| 100% \| 50% so far \|/);
  assert.match(text, /\| 2026-01-12 \| 1 so far \| 100% \|/);
  assert.match(text, /week of 2026-01-12 is not over: the newest date in the file is 2026-01-14/);
});

test("a period counts as over when the newest date is on its last day", () => {
  const rows = ["a,2026-01-05,2026-01-12", "b,2026-01-05,2026-01-06"];
  for (const last of ["2026-01-18", "2026-01-18T09:00:00Z"]) {
    const text = run([tmp([...rows, `c,2026-01-12,${last}`]), "--periods", "3"]).stdout;
    assert.doesNotMatch(text, /so far|not over/, last);
  }
  const month = (last) => run([tmp(["a,2026-01-05,2026-02-03", `b,2026-01-05,${last}`]), "--period", "month"]).stdout;
  assert.doesNotMatch(month("2026-02-28"), /so far/);
  assert.match(month("2026-02-27"), /100% so far/);
});

test("cohort reads semicolon and tab exports, quoted, with a BOM", () => {
  for (const d of [";", "\t"]) {
    const text = "\uFEFF" + [["user_id", "signup_date", "activity_date"], ["a; b", "2026-01-05", " 2026-01-06 "]].map((r) => r.map((v) => `"${v}"`).join(d)).join("\r\n");
    const r = run([tmp(text), "--json"]);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(JSON.parse(r.stdout).cohorts[0].size, 1);
    assert.equal(run([tmp(text), "--delimiter", d === ";" ? ";" : "tab"]).status, 0);
  }
});
