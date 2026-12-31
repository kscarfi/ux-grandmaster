import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dateReader, parseCsv, parseDate, readCsv } from "../lib/csv.mjs";

function tmp(content) {
  const f = join(mkdtempSync(join(tmpdir(), "uxg-csv-")), "data.csv");
  writeFileSync(f, content);
  return f;
}

test("parses quotes, escaped quotes, line breaks in quotes, CR, LF and CRLF", () => {
  assert.deepEqual(parseCsv('a,b\r\n"x, y","say ""hi"""\n1,"two\nlines"\r3,4'), [
    ["a", "b"],
    ["x, y", 'say "hi"'],
    ["1", "two\nlines"],
    ["3", "4"],
  ]);
  assert.deepEqual(parseCsv('a,b\n"",\n\n"",""\n,'), [["a", "b"], ["", ""], ["", ""], ["", ""]]);
  assert.deepEqual(parseCsv('a;"b;c"\t', { delimiter: ";" }), [["a", "b;c\t"]]);
  assert.throws(() => parseCsv('a\n"open'), /unclosed quote/);
  assert.deepEqual(parseCsv(""), []);
});

test("finds the delimiter from the header line", () => {
  const want = [{ user_id: "u1", event: "view" }];
  for (const d of [",", ";", "\t"]) {
    assert.deepEqual(readCsv(tmp(`user_id${d}event\nu1${d}view\n`), ["user_id", "event"]), want, JSON.stringify(d));
    assert.deepEqual(readCsv(tmp(`\uFEFF"user_id"${d}"event"\r\n"u1"${d}"view"\r\n`), ["user_id", "event"]), want);
  }
});

test("a delimiter inside a quoted header name does not count", () => {
  const f = tmp('"price; tax, total; net; gross",user_id\n5,u1\n');
  assert.deepEqual(readCsv(f, ["user_id"]), [{ user_id: "u1" }]);
});

test("an ambiguous header takes the delimiter that gives the required columns", () => {
  // Three commas and one semicolon: more commas, but only the semicolon gives user_id.
  const f = tmp("user_id;amount, net, in EUR, rounded\nu1;5\n");
  assert.deepEqual(readCsv(f, ["user_id"]), [{ user_id: "u1" }]);
  const g = tmp("user_id,a;b;c;d\nu1,5\n");
  assert.deepEqual(readCsv(g, ["user_id"]), [{ user_id: "u1" }]);
});

test("--delimiter values: a character or a name", () => {
  const f = tmp("user_id|event\nu1|a;b\n");
  assert.deepEqual(readCsv(f, ["event"], { delimiter: "|" }), [{ event: "a;b" }]);
  const t = tmp("user_id\tevent\nu1\tview\n");
  for (const delimiter of ["tab", "\\t", "\t"]) assert.deepEqual(readCsv(t, ["event"], { delimiter }), [{ event: "view" }]);
  assert.deepEqual(readCsv(tmp("a;b\n1;2\n"), ["b"], { delimiter: "semicolon" }), [{ b: "2" }]);
  for (const delimiter of ["", ";;", '"', "\n"]) assert.throws(() => readCsv(f, ["event"], { delimiter }), /--delimiter/);
});

test("missing columns and uneven rows are named", () => {
  assert.throws(() => readCsv(tmp("uid;event\n1;view\n"), ["user_id", "event"]), /missing column\(s\): user_id\. Found: uid, event/);
  assert.throws(() => readCsv(tmp("a,b\n1,2\n1,2,3\n"), ["a"]), /Row 3 .* has 3 fields, the header has 2/);
  assert.throws(() => readCsv(tmp(""), ["a"]), /is empty/);
});

test("ISO 8601 dates, without a zone read as UTC", () => {
  const at = (iso) => Date.parse(iso);
  for (const [text, iso] of [
    ["2026-01-05", "2026-01-05T00:00:00Z"],
    ["2026-01", "2026-01-01T00:00:00Z"],
    ["20260105", "2026-01-05T00:00:00Z"],
    ["2026-01-05T10:30", "2026-01-05T10:30:00Z"],
    ["2026-01-05 10:30:15", "2026-01-05T10:30:15Z"],
    ["2026-01-05 10:30:15.250", "2026-01-05T10:30:15.250Z"],
    ["2026-01-05 10:30:15 UTC", "2026-01-05T10:30:15Z"],
    ["2026-01-05T10:30:15Z", "2026-01-05T10:30:15Z"],
    ["2026-01-05T10:30:15+02:00", "2026-01-05T08:30:15Z"],
    ["2026-01-05 10:30:15-0800", "2026-01-05T18:30:15Z"],
    ["2026-01-05 10:30:15+00", "2026-01-05T10:30:15Z"],
    ["20260105T103015Z", "2026-01-05T10:30:15Z"],
    ["20260105T1030", "2026-01-05T10:30:00Z"],
    ["2026-01-05T24:00:00Z", "2026-01-06T00:00:00Z"],
    ["2026/01/05 10:30", "2026-01-05T10:30:00Z"],
    ["2024-02-29", "2024-02-29T00:00:00Z"],
  ]) {
    assert.equal(parseDate(text), at(iso), text);
  }
  assert.ok(parseDate("2026-01-05T10:00:00.123456Z") < parseDate("2026-01-05T10:00:00.123457Z"), "microseconds keep their order");
});

test("epoch seconds and milliseconds", () => {
  const t = Date.UTC(2026, 0, 5, 10);
  assert.equal(parseDate(String(t)), t);
  assert.equal(parseDate(String(t / 1000)), t);
  assert.equal(parseDate(`${t / 1000}.5`), t + 500);
  // 45678 is a day number of a spreadsheet, 2026 is a year or a count.
  for (const text of ["45678", "2026", "-5", "1767225600000000"]) assert.throws(() => parseDate(text), /cannot read/, text);
});

test("a number that is a real date and hour is not epoch time", () => {
  assert.equal(parseDate("2026010510"), Date.UTC(2026, 0, 5, 10));
  assert.equal(parseDate("202601051030"), Date.UTC(2026, 0, 5, 10, 30));
  assert.equal(parseDate("2024022923"), Date.UTC(2024, 1, 29, 23));
  assert.equal(parseDate("209912312359"), Date.UTC(2099, 11, 31, 23, 59));
  // No date, or outside 1970 to 2099: still epoch time.
  for (const text of ["2051222400", "2025022910", "2026010525", "2100010100", "1767225600"]) assert.equal(parseDate(text), Number(text) * 1000, text);
  assert.equal(parseDate("202601051060"), 202601051060);
});

test("a date and hour as pandas writes it next to an empty cell", () => {
  assert.equal(parseDate("2026010510.0"), Date.UTC(2026, 0, 5, 10));
  assert.equal(parseDate("202601051030.0"), Date.UTC(2026, 0, 5, 10, 30));
  assert.equal(parseDate(" 2026010500.00 "), Date.UTC(2026, 0, 5));
  // No date, or a real fraction: epoch time, as before.
  for (const text of ["2025022910.0", "2026010525.0", "1767607200.0", "2026010510.5"]) assert.equal(parseDate(text), Number(text) * 1000, text);
  assert.equal(parseDate("1767607200000.0"), 1767607200000);
  for (const text of ["2026010510.", "2026010510.0.0", "2026010510,0"]) assert.throws(() => parseDate(text), /cannot read/, text);
});

test("dates with a month name can only be read one way", () => {
  const t = Date.UTC(2026, 0, 5);
  for (const text of ["Jan 5, 2026", "5 Jan 2026", "January 5 2026", "Mon, 05 Jan 2026", "Mon Jan 05 2026"]) assert.equal(parseDate(text), t, text);
  assert.equal(parseDate("Mon, 05 Jan 2026 10:00:00 GMT"), t + 36e5 * 10);
  assert.equal(parseDate("Jan 5, 2026 3:04 PM"), t + 36e5 * 15 + 4 * 6e4);
  assert.equal(parseDate("3 Sept 2026"), Date.UTC(2026, 8, 3));
  assert.equal(parseDate("5-Jan-2026"), t);
  assert.equal(parseDate("05-January-2026 10:00"), t + 36e5 * 10);
  // The text of a JavaScript Date.
  assert.equal(parseDate("Mon Jan 05 2026 10:00:00 GMT+0000 (Coordinated Universal Time)"), t + 36e5 * 10);
  assert.equal(parseDate("Mon Jan 05 2026 10:00:00 GMT+0530 (India Standard Time)"), t + 36e5 * 4.5);
  assert.throws(() => parseDate("5 Foo 2026"), /cannot read/);
});

test("numeric dates need --date-format", () => {
  for (const text of ["05/01/2026", "5.1.2026", "25/01/2026", "05-01-2026 10:00", "1/5/2026 3:04 PM"]) {
    assert.throws(() => parseDate(text), /--date-format dmy .*--date-format mdy/, text);
  }
  assert.equal(parseDate("05/01/2026", "dmy"), Date.UTC(2026, 0, 5));
  assert.equal(parseDate("05/01/2026", "mdy"), Date.UTC(2026, 4, 1));
  assert.equal(parseDate("5.1.2026 10:00", "dmy"), Date.UTC(2026, 0, 5, 10));
  assert.equal(parseDate("1/5/2026 12:04 AM", "mdy"), Date.UTC(2026, 0, 5, 0, 4));
  assert.equal(parseDate("2026-01-05", "dmy"), Date.UTC(2026, 0, 5), "ISO dates still work");
  assert.throws(() => parseDate("01/25/2026", "dmy"), /does not exist.*dmy/);
  assert.throws(() => parseDate("05/01/26", "dmy"), /four digits/);
});

test("a day that does not exist is refused, not moved to the next month", () => {
  for (const text of ["2026-02-30", "2026-13-01", "2025-02-29", "2026-01-05T25:00", "2026-01-05T10:60", "2026-01-05T24:30", "0000-00-00", "0001-01-01"]) {
    assert.throws(() => parseDate(text), /does not exist/, text);
  }
  assert.throws(() => parseDate("30.02.2026", "dmy"), /does not exist/);
  for (const zone of ["+99:99", "+15:00", "-0560", "+15"]) assert.throws(() => parseDate(`2026-01-05T10:00:00${zone}`), /does not exist: no time zone/, zone);
  assert.equal(parseDate("2026-01-05T10:00:00+14:00"), Date.UTC(2026, 0, 4, 20));
  for (const text of ["", "yesterday", "2026-01-05T", "2026-W02-1"]) assert.throws(() => parseDate(text), /cannot read/, text);
});

test("the date reader names the row and the column", () => {
  assert.throws(() => dateReader("ymd"), /--date-format must be dmy or mdy/);
  assert.throws(() => dateReader()("05/01/2026", 4, "signup_date"), /Row 6, column "signup_date"/);
});
