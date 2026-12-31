// Compare scan rules with the labelled files next to this script.
//
//   node scripts/test/corpus/score.mjs [set ...] [--rules <path to a ux-rules.mjs>] [--misses]
//
// Without a set, all sets are scored. The label format is described in main/labels.txt.

import { readFileSync, readdirSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const HERE = dirname(fileURLToPath(import.meta.url));

export const sets = () =>
  readdirSync(HERE, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();

/** Read the labels of a set: [{ file, sign, line, rule, quote }]. */
export function readLabels(set) {
  const labels = [];
  let file = null;
  for (const raw of readFileSync(join(HERE, set, "labels.txt"), "utf8").split(/\r?\n/)) {
    if (!raw.trim() || raw.startsWith("#")) continue;
    const m = raw.match(/^ {2}([+?-]) (\d+) ([a-z-]+) \| (.*)$/);
    if (m) labels.push({ file, sign: m[1], line: Number(m[2]), rule: m[3], quote: m[4] });
    else file = raw.trim();
  }
  return labels;
}

export const readSource = (set, file) => readFileSync(join(HERE, set, file), "utf8");

/**
 * Run scanText on every file of a set. Returns counts per rule and the misses:
 * tp, fp and fn, where any finding without a + or ? label is a false positive.
 */
export function score(set, scanText) {
  const labels = readLabels(set);
  const byFile = Map.groupBy ? Map.groupBy(labels, (l) => l.file) : groupBy(labels, (l) => l.file);
  const rules = new Map();
  const misses = [];
  const at = (id) => rules.get(id) ?? rules.set(id, { tp: 0, fp: 0, fn: 0 }).get(id);
  for (const [file, list] of byFile) {
    const text = readSource(set, file);
    const found = new Set(scanText(text, extname(file)).map((f) => `${f.rule}:${f.line}`));
    for (const l of list) {
      const hit = found.delete(`${l.rule}:${l.line}`);
      if (l.sign === "?") continue;
      const c = at(l.rule);
      if (l.sign === "+") c[hit ? "tp" : "fn"]++;
      else if (hit) c.fp++;
      if (hit !== (l.sign === "+")) misses.push(`${hit ? "false alarm" : "missed"}  ${l.rule}  ${file}:${l.line}  ${l.quote}`);
    }
    for (const key of found) {
      const [rule, line] = key.split(":");
      at(rule).fp++;
      misses.push(`false alarm  ${rule}  ${file}:${line}  ${text.split("\n")[line - 1].trim().slice(0, 70)}`);
    }
  }
  return { rules, misses, labels: labels.filter((l) => l.sign !== "?").length };
}

function groupBy(list, key) {
  const out = new Map();
  for (const x of list) (out.get(key(x)) ?? out.set(key(x), []).get(key(x))).push(x);
  return out;
}

const ratio = (a, b) => (a + b === 0 ? 1 : a / (a + b));
export const precision = (c) => ratio(c.tp, c.fp);
export const recall = (c) => ratio(c.tp, c.fn);

export function total(results) {
  const sum = { tp: 0, fp: 0, fn: 0 };
  for (const r of results) for (const c of r.rules.values()) for (const k of Object.keys(sum)) sum[k] += c[k];
  return sum;
}

/** Add up several sets per rule. */
export function merge(results) {
  const rules = new Map();
  for (const r of results) {
    for (const [id, c] of r.rules) {
      const into = rules.get(id) ?? rules.set(id, { tp: 0, fp: 0, fn: 0 }).get(id);
      for (const k of Object.keys(into)) into[k] += c[k];
    }
  }
  return { rules, misses: results.flatMap((r) => r.misses), labels: results.reduce((n, r) => n + r.labels, 0) };
}

export function table(result) {
  const row = (name, c) =>
    `${name.padEnd(30)} ${[c.tp, c.fp, c.fn].map((n) => String(n).padStart(5)).join(" ")} ${precision(c).toFixed(2).padStart(9)} ${recall(c).toFixed(2).padStart(7)}`;
  return [
    `${"rule".padEnd(30)} found wrong  miss precision  recall`,
    ...[...result.rules].sort(([a], [b]) => a.localeCompare(b)).map(([id, c]) => row(id, c)),
    row(`all (${result.labels} labels)`, total([result])),
  ].join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { rules: { type: "string" }, misses: { type: "boolean", default: false } },
  });
  const rules = resolve(values.rules ?? join(HERE, "..", "..", "lib", "ux-rules.mjs"));
  const { scanText } = await import(pathToFileURL(rules).href);
  for (const set of positionals.length ? positionals : sets()) {
    const result = score(set, scanText);
    console.log(`Set: ${set}\n${table(result)}\n`);
    if (values.misses && result.misses.length) console.log(result.misses.join("\n") + "\n");
  }
}
