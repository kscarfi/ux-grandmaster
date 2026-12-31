import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv } from "../lib/csv.mjs";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "..", "uxg.mjs");
const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
function tmp(name, content) {
  const f = join(mkdtempSync(join(tmpdir(), "uxg-an-")), name);
  writeFileSync(f, content);
  return f;
}

test("CSV parser handles quotes, commas and CRLF", () => {
  assert.deepEqual(parseCsv('a,b\r\n"x, y","say ""hi"""\n'), [
    ["a", "b"],
    ["x, y", 'say "hi"'],
  ]);
  assert.throws(() => parseCsv('a\n"open'), /unclosed quote/);
});

test("funnel counts users in order and finds the segment behind the drop", () => {
  // 4 users on web all finish; 4 on ios: 3 reach cart, 1 pays.
  const rows = ["user_id,event,timestamp,device"];
  for (let i = 1; i <= 4; i++) {
    rows.push(`w${i},view,2026-01-01T10:00:00Z,web`, `w${i},cart,2026-01-01T10:01:00Z,web`, `w${i},paid,2026-01-01T10:02:00Z,web`);
  }
  for (let i = 1; i <= 4; i++) rows.push(`i${i},view,2026-01-01T10:00:00Z,ios`);
  for (let i = 1; i <= 3; i++) rows.push(`i${i},cart,2026-01-01T10:01:00Z,ios`);
  rows.push("i1,paid,2026-01-01T10:02:00Z,ios");
  // Out of order: paid before view does not count as reaching paid.
  rows.push("x1,paid,2026-01-01T09:00:00Z,web", "x1,view,2026-01-01T10:00:00Z,web", "x1,cart,2026-01-01T10:05:00Z,web");
  const csv = tmp("e.csv", rows.join("\n"));
  const r = run("funnel", csv, "--steps", "view,cart,paid", "--time", "timestamp", "--segment", "device", "--json");
  assert.equal(r.status, 0, r.stderr);
  const data = JSON.parse(r.stdout);
  assert.deepEqual(data.steps.map((s) => s.users), [9, 8, 5]);
  assert.equal(data.biggestDrop.step, "paid");
  const ios = data.segments.find((s) => s.name === "ios");
  assert.equal(ios.steps[2].users, 1);
  assert.equal(ios.steps[2].small, true);
});

test("funnel counts a user who did a later step early and then finished in order", () => {
  // 1.2.0 kept only the earliest time per step, so u1 was lost at "cart".
  const csv = tmp(
    "e.csv",
    [
      "user_id,event,timestamp",
      "u1,paid,2026-01-01T08:00:00Z",
      "u1,cart,2026-01-01T09:00:00Z",
      "u1,view,2026-01-01T10:00:00Z",
      "u1,cart,2026-01-01T10:01:00Z",
      "u1,paid,2026-01-01T10:02:00Z",
      "u2,view,2026-01-01T10:00:00Z",
      "u2,cart,2026-01-01T10:01:00Z",
      "u2,paid,2026-01-01T10:02:00Z",
      "u3,cart,2026-01-01T09:00:00Z",
      "u3,view,2026-01-01T10:00:00Z",
    ].join("\n"),
  );
  const steps = (...extra) => JSON.parse(run("funnel", csv, "--steps", "view,cart,paid", ...extra, "--json").stdout).steps.map((s) => s.users);
  assert.deepEqual(steps("--time", "timestamp"), [3, 2, 2]);
  assert.deepEqual(steps(), [3, 3, 2], "without --time the order is not checked");
});

test("funnel reports missing columns clearly", () => {
  const csv = tmp("e.csv", "uid,event\n1,view\n");
  const r = run("funnel", csv, "--steps", "view,cart");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /missing column\(s\): user_id/);
});

test("cohort leaves future periods empty and counts retention", () => {
  const csv = tmp(
    "a.csv",
    [
      "user_id,signup_date,activity_date",
      "a,2026-01-05,2026-01-05",
      "a,2026-01-05,2026-01-13",
      "b,2026-01-06,2026-01-06",
      "c,2026-01-12,2026-01-12",
    ].join("\n"),
  );
  const r = run("cohort", csv, "--periods", "3", "--json");
  assert.equal(r.status, 0, r.stderr);
  const data = JSON.parse(r.stdout);
  assert.equal(data.cohorts[0].cohort, "2026-01-05");
  assert.equal(data.cohorts[0].size, 2);
  assert.equal(data.cohorts[0].cells[1].active, 1);
  assert.equal(data.cohorts[0].cells[2], null);
  assert.equal(data.cohorts[1].cells[1], null);
});

test("ab-test stops on sample ratio mismatch", () => {
  const r = run("ab-test", "--control", "50000,2500", "--variant", "52000,2700");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /STOP: sample ratio mismatch/);
});

test("ab-test reads a clean result and plans a test", () => {
  const ok = run("ab-test", "--control", "10000,500", "--variant", "10000,600", "--json");
  assert.equal(ok.status, 0);
  const data = JSON.parse(ok.stdout);
  assert.equal(data.test.significant, true);
  assert.ok(Math.abs(data.difference.relativeLift - 0.2) < 1e-9);
  const plan = run("ab-test", "--plan", "--baseline", "0.05", "--mde", "0.01", "--json");
  assert.equal(JSON.parse(plan.stdout).perArm, 8158);
  assert.equal(run("ab-test", "--control", "10,20", "--variant", "10,1").status, 2);
});

test("funnel reads a step that is listed twice, and counts each event once", () => {
  const csv = tmp(
    "e.csv",
    ["user_id,event,time,device", "u1,view,2026-01-01,a", "u1,cart,2026-01-01,a", "u2,view,2026-01-01,b", "u2,cart,2026-01-02,b", "u2,view,2026-01-03,b"].join("\n"),
  );
  const args = ["funnel", csv, "--steps", "view,cart,view", "--time", "time"];
  assert.deepEqual(JSON.parse(run(...args, "--json").stdout).steps.map((s) => s.users), [2, 2, 1]);
  const bySegment = run(...args, "--segment", "device");
  assert.equal(bySegment.status, 0, bySegment.stderr);
  assert.equal(run(...args, "--segment", "device", "--focus", "view").status, 0);
});

/** The difference interval as printed: [low, high] in points. */
const printedInterval = (out) => out.match(/interval ([+-]?[\d.]+) to ([+-]?[\d.]+)/).slice(1).map(Number);

test("ab-test never prints a verdict that contradicts the interval next to it", () => {
  // 1.3.0 took the verdict from a z-test and the interval from another method.
  const win = run("ab-test", "--control", "200,3", "--variant", "200,10");
  assert.match(win.stdout, /p = 0\.0484\. Significant at 95%/);
  assert.ok(printedInterval(win.stdout)[0] > 0, win.stdout);
  const flat = run("ab-test", "--control", "200,66", "--variant", "200,85");
  assert.match(flat.stdout, /Not significant at 95%/);
  assert.ok(printedInterval(flat.stdout)[0] < 0, "the lower end is -0.001, not +0.00");
  for (const r of [win, flat]) assert.match(r.stdout, /Method: .*z-test.*score interval.*Mee 1984/);
});

test("ab-test uses Fisher's exact test when the counts are small, and says so", () => {
  const r = run("ab-test", "--control", "20,1", "--variant", "20,6");
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Fisher's exact test: p = 0\.0915\. Not significant at 95%/);
  assert.match(r.stdout, /Small counts: .*3\.5.*below 5/);
  assert.match(r.stdout, /interval is approximate/);
  assert.match(r.stdout, /leaves out 0/, "the reader learns why the two differ");
  assert.doesNotMatch(r.stdout, /0\.0375/);
  const { test } = JSON.parse(run("ab-test", "--control", "20,1", "--variant", "20,6", "--json").stdout);
  assert.equal(test.method, "fisher-exact");
  assert.equal(test.significant, false);
});

test("ab-test explains an interval that includes 0 next to a significant exact test", () => {
  const r = run("ab-test", "--control", "93,1", "--variant", "638,38", "--split", "0.13");
  assert.match(r.stdout, /Fisher's exact test: p = 0\.0483\. Significant at 95%/);
  assert.match(r.stdout, /The interval includes 0 although/);
});

test("ab-test rounds without crossing the limit", () => {
  // p = 0.0499977 and a lower end of 0.00008 points: two and four digits would hide both sides.
  const r = run("ab-test", "--control", "300,135", "--variant", "300,159");
  assert.match(r.stdout, /p = 0\.049998\. Significant at 95% confidence/);
  assert.match(r.stdout, /interval \+0\.0001 to \+15\.90/);
  assert.match(run("ab-test", "--control", "300,135", "--variant", "300,159", "--confidence", "0.999").stdout, /at 99\.9% confidence/);
  // An expected count of 4.98 is below 5 and must not be printed as 5.0.
  assert.match(run("ab-test", "--control", "250,3", "--variant", "252,7").stdout, /expected count is 4\.9, below 5/);
});

test("ab-test does not call an exact p of 0.05 significant at 95%", () => {
  assert.match(run("ab-test", "--control", "19,0", "--variant", "1,1", "--split", "0.95").stdout, /exact test: p = 0\.0500\. Not significant at 95%/);
});

test("ab-test needs exactly two whole numbers per arm", () => {
  for (const bad of ["1000,", "1000", ",5", "1000,5,7", "1000,5,", "1000,5.5", "1000,-1", "0,0", "10,11", "a,b", "1e3,5"]) {
    const r = run("ab-test", "--control", bad, "--variant", "1000,10");
    assert.equal(r.status, 2, `"${bad}": ${r.stdout}`);
    assert.match(r.stderr, /--control must be two whole numbers/);
  }
  assert.equal(run("ab-test", "--control", "1000, 10", "--variant", "1000,10").status, 0);
});

test("ab-test plans for the planned split", () => {
  const equal = run("ab-test", "--plan", "--baseline", "0.1", "--mde", "0.02");
  assert.match(equal.stdout, /Users needed per arm: 3,841 \(total 7,682\)/);
  const uneven = JSON.parse(run("ab-test", "--plan", "--baseline", "0.1", "--mde", "0.02", "--split", "0.9", "--json").stdout);
  assert.ok(Math.abs(uneven.control / uneven.total - 0.9) < 0.001);
  assert.ok(uneven.total > 7682, "an uneven split needs more users in total");
  assert.equal(uneven.perArm, undefined);
  const text = run("ab-test", "--plan", "--baseline", "0.1", "--mde", "0.02", "--split", "0.9").stdout;
  assert.match(text, /in control and [\d,]+ in the variant/);
  assert.match(text, /A 50\/50 split needs 7,682/);
});

const EVENTS = [
  "user_id,event,time,device",
  "u1,view,2026-01-01T10:00:00Z,ios",
  "u1,paid,2026-01-01T10:05:00Z,ios",
  "u2,view,2026-01-01T10:00:00Z,web",
  "u2,Add to Cart,2026-01-01T10:01:00Z,web",
  "u3,view,2026-01-01T10:00:00Z,android",
  "u3,Paid,2026-01-01T10:05:00Z,android",
].join("\n");

test("funnel refuses a step that never occurs, and lists the events of the file", () => {
  // 1.3.0 printed "payed | 0 | 0.0%" and "Most users lost: into payed", with exit 0.
  const csv = tmp("e.csv", EVENTS);
  for (const extra of [[], ["--json"], ["--segment", "device"]]) {
    const r = run("funnel", csv, "--steps", "view,payed", ...extra);
    assert.equal(r.status, 2, r.stdout);
    assert.equal(r.stdout, "");
    assert.match(r.stderr, /No event is named "payed"/);
    assert.match(r.stderr, /view \(3\), Add to Cart \(1\), Paid \(1\), paid \(1\)/, "most frequent first");
  }
  const near = run("funnel", csv, "--steps", "View,add to  cart,paid");
  assert.equal(near.status, 2);
  assert.match(near.stderr, /No event is named "View"\. Did you mean "view"\?/);
  assert.match(near.stderr, /No event is named "add to  cart"\. Did you mean "Add to Cart"\?/);
  assert.match(run("funnel", csv, "--steps", "view,PAID").stderr, /Did you mean "Paid" or "paid"\?/);
  // Typing mistakes too, but no step that is merely similar.
  assert.match(run("funnel", csv, "--steps", "veiw,paid").stderr, /No event is named "veiw"\. Did you mean "view"\?/);
  assert.match(run("funnel", csv, "--steps", "view,add to crt").stderr, /Did you mean "Add to Cart"\?/);
  assert.doesNotMatch(run("funnel", csv, "--steps", "view,refund").stderr, /Did you mean/);
  const other = tmp("o.csv", "user_id,event\n1,step_1\n1,step_2\n1,unsubscribe\n");
  for (const step of ["step_3", "subscribe"]) assert.doesNotMatch(run("funnel", other, "--steps", `step_1,${step}`).stderr, /Did you mean/, step);
});

test("funnel caps the list of event names", () => {
  const rows = ["user_id,event"];
  for (let i = 0; i < 200; i++) rows.push(`u${i},event_${i}`);
  const r = run("funnel", tmp("e.csv", rows.join("\n")), "--steps", "event_1,nope");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /and 180 more/);
  assert.match(run("funnel", tmp("e.csv", "user_id,event\nu1,\n"), "--steps", "view,paid").stderr, /no names in it/);
});

test("funnel accepts a step without events when the user names it", () => {
  const csv = tmp("e.csv", EVENTS);
  const ok = run("funnel", csv, "--steps", "view,paid,refund", "--allow-empty", "refund", "--json");
  assert.equal(ok.status, 0, ok.stderr);
  assert.deepEqual(JSON.parse(ok.stdout).steps.map((s) => s.users), [3, 1, 0]);
  const text = run("funnel", csv, "--steps", "view,paid,refund", "--allow-empty", "refund").stdout;
  assert.match(text, /Note: "refund" has no events in this file/);
  assert.match(text, /Most users lost: into "paid"/, "a step without events is not a finding");
  assert.match(text, /Lowest step conversion: into "paid"/);
  const only = run("funnel", csv, "--steps", "view,refund", "--allow-empty", "refund", "--segment", "device");
  assert.equal(only.status, 0, only.stderr);
  assert.doesNotMatch(only.stdout, /Most users lost|Into "refund"/);
  // Another missing step is still an error, and so is a name that is not a step.
  assert.equal(run("funnel", csv, "--steps", "view,payed,refund", "--allow-empty", "refund").status, 2);
  assert.match(run("funnel", csv, "--steps", "view,paid", "--allow-empty", "refund").stderr, /--allow-empty/);
});

test("funnel does not give numbers for the steps after a step without events", () => {
  // Every user did cart and paid, and the table said 0 users, 0.0% to 100.0%.
  const rows = ["user_id,event,device"];
  for (let i = 0; i < 40; i++) for (const e of ["view", "cart", "paid"]) rows.push(`u${i},${e},${i % 2 ? "ios" : "web"}`);
  const args = ["funnel", tmp("e.csv", rows.join("\n")), "--steps", "view,trial,cart,paid", "--allow-empty", "trial"];
  const text = run(...args, "--segment", "device", "--focus", "cart").stdout;
  assert.match(text, /\| trial \| 0 \| 0\.0% \| no events \|/);
  for (const step of ["cart", "paid"]) assert.match(text, new RegExp(`\\| ${step} \\|  \\|  \\| not reached \\|  \\|  \\|`));
  assert.match(text, /\| ios \| 20 \| no events \| not reached \| not reached \|/);
  assert.doesNotMatch(text, /Into "cart"|too small|0\.0% to 100\.0%/);
  assert.match(text, /Note: "trial" has no events .* those of the steps after it, say nothing about users\. Leave it out of --steps/);
  assert.deepEqual(JSON.parse(run(...args, "--json").stdout).steps.map((s) => s.notReached), [undefined, undefined, true, true]);
});

test("funnel ignores spaces around values", () => {
  const csv = tmp("e.csv", 'user_id,event,time,device\nu1, view ,2026-01-01T10:00:00Z ,ios\n u1 ,"paid ", 2026-01-01T10:05:00Z,ios \n');
  const d = JSON.parse(run("funnel", csv, "--steps", "view,paid", "--time", "time", "--segment", "device", "--json").stdout);
  assert.deepEqual(d.steps.map((s) => s.users), [1, 1]);
  assert.deepEqual(d.segments.map((s) => s.name), ["ios"]);
  assert.equal(d.warnings.length, 0);
});

test("funnel says when rows have no user id", () => {
  const csv = tmp("e.csv", "user_id,event\nu1,view\n,view\nu1,paid\n");
  assert.match(run("funnel", csv, "--steps", "view,paid").stdout, /Note: 1 row\(s\) without a user_id were left out/);
});

test("funnel says who has a step without the step before it", () => {
  const line = (user, event, device) => `${user},${event},2026-01-05T10:00:00Z,${device}`;
  const rows = ["user_id,event,timestamp,device"];
  for (let i = 0; i < 40; i++) rows.push(line(`a${i}`, "view", "ios"), line(`a${i}`, "cart", "ios"));
  for (let i = 0; i < 7; i++) rows.push(line(`w${i}`, "cart", "web"), line(`w${i}`, "paid", "web"));
  rows.push(line("i1", "cart", "ios"));
  const csv = tmp("e.csv", rows.join("\n"));
  const gap = /Note: 8 user\(s\) have "cart" but no "view" event/;
  assert.match(run("funnel", csv, "--steps", "view,cart,paid").stdout, gap);
  assert.match(run("funnel", csv, "--steps", "view,cart,paid", "--segment", "device").stdout, /no "view" event \(device: web 7, ios 1\), so this funnel does not count them at "cart" or later/);
  const json = JSON.parse(run("funnel", csv, "--steps", "view,cart,paid", "--json").stdout);
  assert.equal(json.warnings.filter((w) => /8 user\(s\) have "cart"/.test(w)).length, 1);
  // Nobody skipped "cart" on the way to "paid", so there is no note for that pair.
  assert.doesNotMatch(run("funnel", csv, "--steps", "view,cart,paid").stdout, /but no "cart" event/);
  // People who stopped before a step that is listed again are no gap, and neither is a step without events.
  assert.doesNotMatch(run("funnel", csv, "--steps", "cart,paid,cart").stdout, /but no "paid" event/);
  assert.doesNotMatch(run("funnel", csv, "--steps", "view,refund,cart", "--allow-empty", "refund").stdout, /but no "refund" event/);
});

test("funnel mentions multiple comparisons when it compares several segments", () => {
  const csv = tmp("e.csv", EVENTS);
  assert.match(run("funnel", csv, "--steps", "view,paid", "--segment", "device").stdout, /multiple comparisons/i);
  assert.doesNotMatch(run("funnel", csv, "--steps", "view,paid").stdout, /multiple comparisons/i);
});

test("funnel reads times like cohort does", () => {
  const file = (a, b) => tmp("e.csv", `user_id,event,time\nu1,view,${a}\nu1,paid,${b}\n`);
  const users = (csv, ...extra) => JSON.parse(run("funnel", csv, "--steps", "view,paid", "--time", "time", ...extra, "--json").stdout).steps.map((s) => s.users);
  // The zone-less time is UTC, so it is after 09:30 in UTC+2.
  assert.deepEqual(users(file("2026-01-01T09:30:00+02:00", "2026-01-01 08:00:00")), [1, 1]);
  assert.deepEqual(users(file("1767261600", "1767261601000")), [1, 1]);
  const slash = file("02/01/2026", "01/02/2026");
  const r = run("funnel", slash, "--steps", "view,paid", "--time", "time");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--date-format dmy/);
  assert.deepEqual(users(slash, "--date-format", "dmy"), [1, 1]);
  assert.deepEqual(users(slash, "--date-format", "mdy"), [1, 0]);
});

test("funnel reads a semicolon export", () => {
  const csv = tmp("e.csv", "\uFEFF" + EVENTS.replaceAll(",", ";"));
  const r = run("funnel", csv, "--steps", "view,paid", "--segment", "device", "--json");
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout).steps.map((s) => s.users), [3, 1]);
  assert.equal(run("funnel", csv, "--steps", "view,paid", "--delimiter", ",").status, 2);
  assert.equal(run("funnel", csv, "--steps", "view,paid", "--delimiter", ";").status, 0);
});
