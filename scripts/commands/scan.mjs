// uxg scan: find likely UX and accessibility problems in a codebase, and the
// platform guidelines that apply to it.

import { extname, resolve } from "node:path";
import { readFileSync, statSync } from "node:fs";
import { parseArgs } from "node:util";
import { detectPlatforms, listFiles, projectNames, shownPath } from "../lib/platforms.mjs";
import { RULES, scanText } from "../lib/ux-rules.mjs";

const ORDER = { high: 0, medium: 1, low: 2 };
const MAX_FILE_BYTES = 1_000_000;
const MAX_FILES = 20_000;
const EXTENSIONS = new Set(RULES.flatMap((r) => r.exts));

export const help = `Usage:
  uxg scan [folder] [options]

Reads the source code of a web, iOS, visionOS, watchOS, Android, Wear OS,
Android XR, Flutter or React Native app and lists likely UX and accessibility
problems with file and line, the principle behind each, and a fix. It also
detects which platforms the project targets and links their official design
guidelines.

Findings are candidates. Confirm each one by reading the code and, where
possible, the running UI (uxg screenshot, uxg axe). Static checks cannot see
everything: flows, copy quality and visual hierarchy need a review.

Options:
  --min <high|medium|low>  Lowest severity to list. Default: low.
  --fail-on <level>        Exit with code 1 when a listed finding has this severity
                           or higher. For CI. Default: never.
  --rule <id>              Only this rule. Repeatable.
  --limit <n>              Findings to list per rule. Default: 20.
  --max-files <n>          Source files to read at most. Default: 20000. When there are
                           more, the output says that the scan is partial.
  --rules                  List all rules and exit.
  --json                   Print JSON.

Skipped: node_modules, hidden folders, minified files, and build output (dist, build,
out, vendor and the like) next to a project file such as package.json or when git
ignores it. Files over 1 MB are listed but not read, and do not change the exit code.

Exit codes: 0 done, 1 a finding reached --fail-on, 2 usage error, or no finding reached
--fail-on but the check is not complete: no source files, more than --max-files, or a
file or folder that cannot be read. The output says which.`;

export function run(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      min: { type: "string", default: "low" },
      "fail-on": { type: "string" },
      rule: { type: "string", multiple: true },
      limit: { type: "string", default: "20" },
      "max-files": { type: "string", default: String(MAX_FILES) },
      rules: { type: "boolean", default: false },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) return { output: help, code: 0 };
  if (values.rules) {
    return {
      output: RULES.map((r) => `${r.id} [${r.severity}] ${r.title}. ${r.principle}`).join("\n"),
      code: 0,
    };
  }
  if (!Object.hasOwn(ORDER, values.min)) throw usage("--min must be high, medium or low.");
  const failOn = values["fail-on"];
  if (failOn !== undefined) {
    if (!Object.hasOwn(ORDER, failOn)) throw usage("--fail-on must be high, medium or low.");
    if (ORDER[failOn] > ORDER[values.min]) throw usage(`--fail-on ${failOn} needs --min ${failOn} or lower, or those findings are never listed.`);
  }
  const limit = Number.parseInt(values.limit, 10);
  if (!Number.isInteger(limit) || limit < 1) throw usage("--limit must be a positive whole number.");
  const maxFiles = /^\d+$/.test(values["max-files"]) ? Number(values["max-files"]) : 0;
  if (maxFiles < 1) throw usage("--max-files must be a positive whole number.");
  if (values.rule) {
    const unknown = values.rule.filter((r) => !RULES.some((x) => x.id === r));
    if (unknown.length) throw usage(`Unknown rule(s): ${unknown.join(", ")}. Run uxg scan --rules.`);
  }

  if (positionals.length > 1) throw usage("Give one folder. Run the command once for each.");
  const root = resolve(positionals[0] ?? ".");
  try {
    if (!statSync(root).isDirectory()) throw new Error();
  } catch {
    throw usage(`Not a folder: ${shownPath(root)}`);
  }

  const isSource = (name) => EXTENSIONS.has(extname(name).toLowerCase()) && !/\.min\.(?:js|css)$/.test(name);
  const { files, sources, capped, unreadable } = listFiles(root, { isSource, maxSources: maxFiles });
  const platforms = detectPlatforms(root, files);
  const context = { platforms: platforms.map((p) => p.key) };
  const names = projectNames(root, sources);
  const tooLarge = [];
  const failed = projectNames(root, unreadable).map((name) => name || ".");
  let scanned = 0;
  const findings = [];
  sources.forEach((file, i) => {
    const { text, problem } = readSource(file);
    if (problem) {
      (problem === "large" ? tooLarge : failed).push(names[i]);
      return;
    }
    scanned++;
    for (const f of scanText(text, extname(file).toLowerCase(), context)) {
      if (ORDER[f.severity] > ORDER[values.min]) continue;
      if (values.rule && !values.rule.includes(f.rule)) continue;
      findings.push({ ...f, file: names[i] });
    }
  });
  findings.sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || a.rule.localeCompare(b.rule) || a.file.localeCompare(b.file) || a.line - b.line);

  const counts = { high: 0, medium: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;

  const warnings = [];
  if (capped) warnings.push(`Partial scan: there are more than ${maxFiles} source files, and the rest was not read. Scan a subfolder, or raise the limit with --max-files.`);
  if (failed.length) warnings.push(`Partial scan: ${failed.length} file(s) or folder(s) could not be read: ${some(failed)}`);
  if (tooLarge.length) warnings.push(`Partial scan: ${tooLarge.length} file(s) over 1 MB not read: ${some(tooLarge)}`);
  const partial = warnings.length > 0;
  if (!sources.length) warnings.push(`No source files found, so nothing was checked. The scan reads ${[...EXTENSIONS].sort().join(", ")} files.`);
  else if (!scanned) warnings.push("No source file could be read, so nothing was checked.");
  // A gate cannot pass on code that was not read, but that is no finding either.
  let code = 0;
  if (failOn && findings.some((f) => ORDER[f.severity] <= ORDER[failOn])) code = 1;
  else if (failOn) {
    const unchecked = [
      ...(!sources.length ? ["there are no source files"] : !scanned ? ["no source file could be read"] : []),
      ...(capped ? [`only ${maxFiles} source files were read`] : []),
      ...(failed.length && (scanned || !sources.length) ? [`${failed.length} file(s) or folder(s) could not be read`] : []),
    ];
    if (unchecked.length) {
      code = 2;
      warnings.push(`--fail-on ${failOn} could not be checked (exit code 2): ${unchecked.join(", and ")}.`);
    }
  }

  if (values.json) {
    return { output: JSON.stringify({ root: shownPath(root), scannedFiles: scanned, partial, notRead: [...tooLarge, ...failed], warnings, platforms, counts, findings }, null, 2), code };
  }

  const lines = [];
  lines.push(`Scanned ${scanned} source file(s) in ${shownPath(root)}.`, ...warnings);
  if (platforms.length) {
    lines.push("", "Platforms detected, and the guidelines to check against:");
    for (const p of platforms) {
      lines.push(`- ${p.name} (${p.evidence.join("; ")})`);
      for (const [title, url] of p.guidelines) lines.push(`  - ${title}: ${url}`);
    }
  } else {
    lines.push("", "No known UI platform detected.");
  }
  if (!scanned) return { output: lines.join("\n"), code };
  lines.push("", `Candidates${partial ? " in the files that were read" : ""}: ${counts.high} high, ${counts.medium} medium, ${counts.low} low.`);

  const byRule = new Map();
  for (const f of findings) {
    if (!byRule.has(f.rule)) byRule.set(f.rule, []);
    byRule.get(f.rule).push(f);
  }
  for (const [, list] of byRule) {
    const r = list[0];
    lines.push("", `[${r.severity}] ${r.title} (${r.rule}), ${list.length} place(s)`, `  Why: ${r.principle}`, `  Fix: ${r.fix}`);
    for (const f of list.slice(0, limit)) lines.push(`  - ${f.file}:${f.line}  ${f.snippet}`);
    if (list.length > limit) lines.push(`  - and ${list.length - limit} more`);
  }
  lines.push(
    "",
    "These are candidates from static checks. Confirm each in the code and the running UI.",
    "Not covered by static checks: flows, copy quality, visual hierarchy, layout at each width. Use a review for those.",
  );
  return { output: lines.join("\n"), code };
}

/** The text of a file: { text }, or { problem: "large" | "unreadable" }. */
function readSource(file) {
  try {
    const text = readFileSync(file, "utf8");
    // A byte count is only needed for text that can reach the limit.
    return text.length * 3 > MAX_FILE_BYTES && Buffer.byteLength(text) > MAX_FILE_BYTES ? { problem: "large" } : { text };
  } catch (err) {
    return { problem: err.code === "ERR_STRING_TOO_LONG" || err.code === "ERR_FS_FILE_TOO_LARGE" ? "large" : "unreadable" };
  }
}

const some = (names) => names.slice(0, 5).join(", ") + (names.length > 5 ? ` and ${names.length - 5} more` : "");

function usage(msg) {
  const e = new Error(msg);
  e.name = "UsageError";
  return e;
}
