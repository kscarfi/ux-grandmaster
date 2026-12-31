// CSV reader (RFC 4180: quoted fields, escaped quotes, CRLF or LF; comma, semicolon or
// tab) and the date reader for its columns.

import { readFileSync } from "node:fs";

const QUOTE = 34;
const LF = 10;
const CR = 13;

/** Parse CSV text into rows of strings. `limit` stops after that many rows. */
export function parseCsv(text, { delimiter = ",", limit = Infinity } = {}) {
  const cut = delimiter.charCodeAt(0);
  const rows = [];
  let row = [];
  let field = ""; // the part of the field that was read before `from`
  let from = 0;
  const endRow = (to) => {
    row.push(field + text.slice(from, to));
    field = "";
    if (row.length > 1 || row[0] !== "") rows.push(row);
    row = [];
  };
  let i = 0;
  for (; i < text.length && rows.length < limit; i++) {
    const c = text.charCodeAt(i);
    if (c === cut) {
      row.push(field + text.slice(from, i));
      field = "";
      from = i + 1;
    } else if (c === LF || c === CR) {
      endRow(i);
      if (c === CR && text.charCodeAt(i + 1) === LF) i++;
      from = i + 1;
    } else if (c === QUOTE) {
      field += text.slice(from, i);
      from = i + 1;
      for (;;) {
        i = text.indexOf('"', i + 1);
        if (i === -1) throw new Error("CSV has an unclosed quote.");
        field += text.slice(from, i);
        from = i + 1;
        if (text.charCodeAt(from) !== QUOTE) break;
        i++; // two quotes are one: the next slice starts with the second
      }
    }
  }
  if (rows.length < limit && (from < text.length || field !== "" || row.length)) endRow(text.length);
  return rows;
}

const DELIMITERS = { comma: ",", semicolon: ";", tab: "\t", "\\t": "\t" };

/** The delimiter a user asked for, as a character or a name. Undefined when not given. */
function readDelimiter(value) {
  if (value === undefined) return undefined;
  const d = DELIMITERS[value] ?? value;
  if (d.length !== 1 || /["\r\n]/.test(d)) throw usage(`--delimiter must be one character, or comma, semicolon or tab. Got "${value}".`);
  return d;
}

/**
 * The delimiter of a file, from its header line. The one that gives the most required
 * columns wins, then the one that gives the most columns, then the comma.
 */
function detectDelimiter(text, requiredColumns) {
  const score = (delimiter) => {
    const [header = []] = parseCsv(text, { delimiter, limit: 1 });
    const names = header.map((h) => h.trim());
    return [requiredColumns.filter((c) => names.includes(c)).length, names.length];
  };
  return [",", ";", "\t"]
    .map((delimiter) => ({ delimiter, score: score(delimiter) }))
    .reduce((a, b) => (b.score[0] - a.score[0] || b.score[1] - a.score[1]) > 0 ? b : a).delimiter;
}

/**
 * Read a CSV file into an array of objects, keyed by the header row. They hold the
 * required columns, or every column when none are required.
 */
export function readCsv(file, requiredColumns = [], { delimiter } = {}) {
  const given = readDelimiter(delimiter);
  let text;
  try {
    text = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
  } catch (err) {
    throw new Error(`Cannot read CSV "${file}": ${err.code ?? err.message}`);
  }
  const rows = parseCsv(text, { delimiter: given ?? detectDelimiter(text, requiredColumns) });
  if (!rows.length) throw new Error(`"${file}" is empty.`);
  const header = rows[0].map((h) => h.trim());
  const missing = requiredColumns.filter((c) => !header.includes(c));
  if (missing.length) {
    throw new Error(
      `"${file}" is missing column(s): ${missing.join(", ")}. Found: ${header.join(", ")}` +
        (header.length === 1 ? `. If these are several columns, pass --delimiter.` : ""),
    );
  }
  const columns = (requiredColumns.length ? requiredColumns : header).map((name) => [name, header.lastIndexOf(name)]);
  const records = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.length !== header.length) {
      throw new Error(`Row ${i + 1} of "${file}" has ${r.length} fields, the header has ${header.length}.`);
    }
    const record = {};
    for (const [name, at] of columns) record[name] = r[at];
    records.push(record);
  }
  return records;
}

// ---------------------------------------------------------------------------
// Dates. Date.parse is not used: it reads a time without a zone in the time zone
// of the machine, and 05/01/2026 as May 1.
// ---------------------------------------------------------------------------

// "GMT+0100 (Central European Standard Time)" is how JavaScript writes a zone.
const ZONE = "(?:(Z|(?:UTC|GMT)?[+-]\\d\\d(?::?\\d\\d)?|UTC|GMT)(?: \\([^)]*\\))?)";
const TIME = `(\\d{1,2}):(\\d\\d)(?::(\\d\\d(?:[.,]\\d+)?))?(?: ?([ap])m)?(?: ?${ZONE})?`;
const YEAR_FIRST = new RegExp(`^(\\d{4})([-/.])(\\d{1,2})\\2(\\d{1,2})(?:(?:T| +)${TIME})?$`, "i");
const YEAR_MONTH = /^(\d{4})-(\d\d)$/;
const BASIC = new RegExp(`^(\\d{4})(\\d\\d)(\\d\\d)(?:T(\\d\\d)(\\d\\d)(\\d\\d)?${ZONE}?)?$`, "i");
const YEAR_LAST = new RegExp(`^(\\d{1,2})([-/.])(\\d{1,2})\\2(\\d{4}|\\d\\d)(?:,? +${TIME})?$`, "i");
const DAY_NAME = "(?:[a-z]{3,9},? +)?";
const DAY_MONTH_NAME = new RegExp(`^${DAY_NAME}(\\d{1,2})(?: +|-)([a-z]{3,9})(?:,? +|-)(\\d{4})(?:,? +${TIME})?$`, "i");
const MONTH_NAME_DAY = new RegExp(`^${DAY_NAME}([a-z]{3,9}) +(\\d{1,2}),? +(\\d{4})(?:,? +${TIME})?$`, "i");
const EPOCH = /^(\d{9,10}|\d{12,13})(\.\d+)?$/; // from 1973 to 2286
// YYYYMMDDHH and YYYYMMDDHHMM, as analytics exports write an hour or a minute. Read as
// epoch time they would be dates from 2032 to 2036, or in 1976. pandas writes a column of
// whole numbers with an empty cell as 2026010510.0.
const COMPACT = /^((?:19[7-9]|20\d)\d)(\d\d)(\d\d)(\d\d)(\d\d)?(?:\.0+)?$/;

const MONTHS = "january february march april may june july august september october november december".split(" ");
/** 1 to 12 for a name of three letters or more, 0 for anything else. */
const monthNumber = (name) => MONTHS.findIndex((m) => m.startsWith(name.toLowerCase())) + 1;

/**
 * A date or time as milliseconds since 1970. Reads ISO 8601, epoch seconds and
 * milliseconds, and dates with a month name. A time without a zone is UTC. A date such
 * as 05/01/2026 needs `order`: "dmy" or "mdy". A number that is a real date and hour,
 * such as 2026010510, is that hour and not epoch time.
 */
export function parseDate(value, order) {
  const text = value.trim();
  let m;
  if ((m = YEAR_FIRST.exec(text))) return toTime(text, m[1], m[3], m[4], m.slice(5));
  if ((m = COMPACT.exec(text)) && isReal(...m.slice(1, 5), m[5])) return toTime(text, m[1], m[2], m[3], [m[4], m[5]]);
  if ((m = EPOCH.exec(text))) return Number(text) * (m[1].length < 12 ? 1000 : 1);
  if ((m = YEAR_MONTH.exec(text))) return toTime(text, m[1], m[2], 1, []);
  if ((m = BASIC.exec(text))) return toTime(text, m[1], m[2], m[3], [m[4], m[5], m[6], undefined, m[7]]);
  if ((m = YEAR_LAST.exec(text))) {
    if (!order) {
      throw new Error(
        `"${text}" does not say whether the day or the month comes first. Pass --date-format dmy (day first) or --date-format mdy (month first).`,
      );
    }
    if (m[4].length !== 4) throw new Error(`cannot read the year in "${text}". Write it with four digits.`);
    const [day, month] = order === "dmy" ? [m[1], m[3]] : [m[3], m[1]];
    return toTime(text, m[4], month, day, m.slice(5), ` as ${order}`);
  }
  if ((m = DAY_MONTH_NAME.exec(text)) && monthNumber(m[2])) return toTime(text, m[3], monthNumber(m[2]), m[1], m.slice(4));
  if ((m = MONTH_NAME_DAY.exec(text)) && monthNumber(m[1])) return toTime(text, m[3], monthNumber(m[1]), m[2], m.slice(4));
  throw new Error(`cannot read date "${text}". Use ISO 8601 (2026-01-31 or 2026-01-31T10:00:00Z), epoch seconds or epoch milliseconds.`);
}

/** Whether the calendar has this day, and the day this time. */
function isReal(year, month, day, h, min = 0, s = 0) {
  if (!(year >= 100 && month >= 1 && month <= 12 && day >= 1)) return false;
  if (day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return false;
  return min < 60 && s < 60 && (h < 24 || (Number(h) === 24 && Number(min) === 0 && s === 0));
}

function toTime(text, year, month, day, [hour = 0, minute = 0, second = 0, half, zone], how = "") {
  let h = Number(hour);
  const min = Number(minute);
  const s = typeof second === "string" ? Number(second.replace(",", ".")) : second;
  let real = true;
  if (half) {
    real = h >= 1 && h <= 12;
    h = (h % 12) + (half.toLowerCase() === "p" ? 12 : 0);
  }
  if (!real || !isReal(year, month, day, h, min, s)) throw new Error(`"${text}" does not exist${how}: check the day, the month and the time.`);
  const [, sign, zoneHours = 0, zoneMinutes = 0] = /([+-])(\d\d):?(\d\d)?$/.exec(zone ?? "") ?? [];
  if (zoneHours > 14 || zoneMinutes > 59) throw new Error(`"${text}" does not exist: no time zone is ${sign}${zoneHours}:${zoneMinutes || "00"} from UTC.`);
  const offset = Number(`${sign ?? ""}1`) * (zoneHours * 60 + Number(zoneMinutes));
  return Date.UTC(year, month - 1, day, h, min - offset) + Math.round(s * 1e6) / 1e3;
}

/** A reader for one file. It names the row and the column when a date cannot be read. */
export function dateReader(order) {
  if (order !== undefined && order !== "dmy" && order !== "mdy") throw usage(`--date-format must be dmy or mdy, got "${order}".`);
  const seen = new Map(); // a file of daily dates repeats a few values many times
  return (value, index, column) => {
    let time = seen.get(value);
    if (time !== undefined) return time;
    try {
      time = parseDate(value, order);
    } catch (err) {
      throw new Error(`Row ${index + 2}, column "${column}": ${err.message}`);
    }
    if (seen.size < 5000) seen.set(value, time);
    return time;
  };
}

function usage(msg) {
  const e = new Error(msg);
  e.name = "UsageError";
  return e;
}
