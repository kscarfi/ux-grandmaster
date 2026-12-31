// uxg contrast: WCAG 2.2 ratio and APCA Lc for color pairs or a token file.

import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { evaluatePair, formatRatio, hslChannels } from "../lib/color.mjs";
import { BASE, loadThemes, matchTokens, notRead } from "../lib/tokens.mjs";

export const help = `Usage:
  uxg contrast <foreground> <background> [<foreground> <background> ...] [options]
  uxg contrast --tokens <file> --fg <glob> --bg <glob> [options]
  uxg contrast --pairs <pairs.json> [--tokens <file>] [options]

Checks WCAG 2.2 contrast (the pass bar) and reports APCA Lc (informational).

Options:
  --kind <text|large|ui>   What the foreground is. Default: text.
                           text: normal text, needs 4.5:1 for AA.
                           large: 24px and up, or 18.66px bold and up, needs 3:1.
                           ui: borders, icons, focus rings, needs 3:1 (1.4.11).
  --backdrop <color>       Opaque color behind a translucent background. Default: #ffffff.
                           With --tokens it can be a token name, read in each theme.
  --tokens <file>          CSS file with custom properties, or DTCG JSON. Repeatable:
                           later files override earlier ones (base, then theme).
                           The result names the values that lost to another file
                           and were not checked.
                           See "Token files" for Sass, Less and HTML.
  --selector <text>        Only check the themes with this selector or at-rule, each
                           still over the base. "base" is the base alone. When no
                           theme matches exactly, every theme that contains the text.
  --fg <glob>              Foreground token names, * is a wildcard. Repeatable.
  --bg <glob>              Background token names, * is a wildcard. Repeatable.
                           For CSS tokens, leave out the leading "--" (lw-text-*),
                           or write --fg=--lw-text-*.
  --pairs <file>           JSON array of the pairs that actually appear in the UI:
                           [{"fg": "lw-text-default", "bg": "lw-fill-surface-canvas",
                             "kind": "text", "backdrop": "...", "note": "..."}]
                           fg, bg and backdrop may be token names or colors.
  --only-failures          List failing pairs only.
  --json                   Print JSON instead of a table.

Themes: with a CSS file, every pair is checked in every theme. The base is :root,
html, body, @theme and blocks without a selector. Every other scope ([data-theme=dark],
.dark, @media (prefers-color-scheme: dark), a component class) is laid over the base,
and var() is resolved inside it. Themes that give a pair the same two colors are one
result. Two scopes that do not contain each other are not combined.
A scope is read as if it sits on the root element, so an alias defined in :root follows
it. On an element lower in the page such an alias keeps its :root value. The result
names the themes where this matters.
A theme always wins over :root, html and body here, as it does on an element below them.
On the root element itself, a :root rule that comes later or is more specific wins over
".dark". The result names the themes where this matters too.

Token files: .scss and .less are read as CSS with // comments. The indented syntax of
.sass and Stylus cannot be read. Of .html, .vue, .svelte and .astro files only the
<style> elements are read. Variables, loops and mixins are not run. Listed as NOT READ,
with exit code 2: tokens inside a mixin, a placeholder or a detached ruleset, any other
declaration or block that cannot be read, and a theme with a mixin call or an @extend
whose tokens are not known.
Imports and links are not followed. The result names them, and every file without tokens,
but this does not change the exit code. Give an imported token file with --tokens too.

Colors can be hex, CSS names, rgb(), hsl(), hwb(), lab(), lch(), oklab(), oklch()
or color(). On the command line, hex also works without the #, which some shells
read as a comment. A color outside sRGB is clipped to sRGB first, and the output says so.
A token can also hold the channels of an HSL color, as in shadcn/ui: "222.2 84% 4.9%".
Other bare channels, such as "255 255 255", have more than one meaning and are not measured.

Exit codes: 0 every pair was measured and passes AA in every theme, 1 at least one
fails, 2 usage or input error, a --fg or --bg that matches no token, at least one pair
could not be measured, or a part of the token files could not be read.

Examples:
  uxg contrast "#6b7280" "#ffffff"
  uxg contrast 6b7280 ffffff 9aa0a6 ffffff
  uxg contrast "#8b93a0" "#ffffff" --kind ui
  uxg contrast --tokens tokens.css --fg "lw-text-*" --bg "lw-fill-surface-*"`;

export function run(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      kind: { type: "string", default: "text" },
      backdrop: { type: "string", default: "#ffffff" },
      tokens: { type: "string", multiple: true },
      selector: { type: "string" },
      pairs: { type: "string" },
      fg: { type: "string", multiple: true },
      bg: { type: "string", multiple: true },
      "only-failures": { type: "boolean", default: false },
      json: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) return { output: help, code: 0 };

  const opts = { kind: values.kind, backdrop: values.backdrop && withHash(values.backdrop) };
  let ignored = []; // tokens a glob matched that are plain numbers or sizes
  let requested = []; // [{ fg, bg, kind, backdrop, note }], as token names or colors
  let themes = [null]; // colors without a token file have no theme
  const results = [];
  const skipped = []; // pairs that should have been measured and were not
  const unread = []; // parts of the token files that could not be read
  const notFollowed = []; // imports, links and mixin calls that lead to other files
  const noTokens = []; // token files without a token
  const replaced = []; // base tokens that a later file sets to another value
  const readThemes = () => loadThemes(values.tokens, { selector: values.selector, unread, notFollowed, noTokens, replaced });
  /** An error that also says what was not read: it can be the reason. */
  const failed = (message) => new UsageError([message, ...(unread.length ? [notRead(unread)] : []), ...otherFiles(values.tokens, notFollowed, noTokens)].join("\n"));

  if (values.pairs) {
    let list;
    try {
      list = JSON.parse(readFileSync(values.pairs, "utf8"));
    } catch (err) {
      throw new UsageError(`Cannot read pairs file "${values.pairs}": ${err.message}`);
    }
    if (!Array.isArray(list)) throw new UsageError("The pairs file must be a JSON array.");
    for (const [i, p] of list.entries()) if (!p?.fg || !p?.bg) throw new UsageError(`Pair ${i + 1} needs "fg" and "bg".`);
    if (values.tokens) themes = readThemes();
    requested = list.map((p) => ({ ...p, kind: p.kind ?? opts.kind, backdrop: p.backdrop || opts.backdrop }));
  } else if (values.tokens) {
    if (!values.fg?.length || !values.bg?.length) {
      throw new UsageError("With --tokens, give at least one --fg and one --bg glob, or a --pairs file.");
    }
    themes = readThemes();
    const names = new Map(themes.flatMap((t) => [...t.tokens.keys()]).map((name) => [name, true]));
    // CSS names start with "--", which shells and argument parsers read as options,
    // so names may be given without the leading dashes.
    const find = (g) => {
      const direct = matchTokens(names, g);
      return direct.length || g.startsWith("--") ? direct : matchTokens(names, `--${g}`);
    };
    // A glob such as "text-*" also matches sizes. Those are not colors nobody measured.
    const isSize = (name) => {
      const read = themes.map((t) => readToken(t, name)).filter((v) => v.value !== undefined || v.error);
      return read.length > 0 && read.every((v) => v.value !== undefined && SIZE.test(v.value));
    };
    // A misspelled glob would leave out all of its pairs.
    const unmatched = [["foreground", values.fg], ["background", values.bg]]
      .map(([what, globs]) => [what, globs.filter((g) => !find(g).length)])
      .filter(([, globs]) => globs.length)
      .map(([what, globs]) => `No ${what} tokens match ${globs.map((g) => g || '""').join(", ")}`);
    if (unmatched.length) throw failed(unmatched.join("\n"));
    const allFgs = unique(values.fg.flatMap(find));
    const allBgs = unique(values.bg.flatMap(find));
    ignored = [...allFgs, ...allBgs].filter(isSize);
    const fgs = allFgs.filter((n) => !isSize(n));
    const bgs = allBgs.filter((n) => !isSize(n));
    if (!fgs.length) throw failed(`No foreground tokens match ${values.fg.join(", ")}`);
    if (!bgs.length) throw failed(`No background tokens match ${values.bg.join(", ")}`);
    requested = fgs.flatMap((fg) => bgs.map((bg) => ({ fg, bg, ...opts })));
  } else {
    // One argument may hold a whole pair: "#6b7280 #ffffff".
    const colors = positionals
      .flatMap((p) => p.match(/[a-z]+\([^)]*\)|\S+/gi) ?? [])
      .map(withHash);
    if (!colors.length || colors.length % 2) {
      throw new UsageError("Give two colors for each pair, foreground first, or use --tokens with --fg and --bg.");
    }
    for (let i = 0; i < colors.length; i += 2) results.push(evaluatePair(colors[i], colors[i + 1], opts));
  }

  const read = tokenReader(themes);
  const overruled = usedOf(replaced, themes, requested, read);
  const rooted = themesWhere(themes, requested, read, (theme, name) => theme.assumesRoot(name));
  const beaten = themesWhere(themes, requested, read, (theme, name) => theme.rootWins(name));
  themes = mergeThemes(themes, requested, read);
  for (const pair of requested) {
    const measured = measure(pair, themes, read);
    results.push(...measured.results);
    skipped.push(...measured.skipped);
  }

  // Never report success for pairs nobody measured.
  if (!results.length) {
    throw failed(`No pair could be measured.\n${skipped.slice(0, 5).join("\n")}`.trim());
  }

  const failures = results.filter((r) => !r.passAA);
  const shown = values["only-failures"] ? failures : results;
  const code = skipped.length || unread.length ? 2 : failures.length ? 1 : 0;
  const themed = themes.filter(Boolean);
  const byTheme = unique(results.map((r) => r.themes?.join())).length > 1;

  if (values.json) {
    return {
      output: JSON.stringify(
        {
          standard: "WCAG 2.2",
          kind: opts.kind,
          checked: results.length,
          failures: failures.length,
          complete: skipped.length === 0 && unread.length === 0,
          skipped,
          ignored,
          ...(themed.length
            ? {
                unread,
                notFollowed,
                noTokens,
                replaced: overruled,
                themes: themed.map(({ name, sameAs }) => ({ name, sameAs })),
                readAsRoot: rooted,
                rootWins: beaten,
                readAsHsl: read.channels(),
              }
            : {}),
          pairs: shown,
        },
        null,
        2,
      ),
      code,
    };
  }

  const lines = [
    `| Foreground | Background | ${byTheme ? "Theme | " : ""}Ratio | Needs (AA) | AA | AAA | APCA Lc |`,
    `|---|---|---|---|---|---|---|${byTheme ? "---|" : ""}`,
    ...shown.map(
      (r) =>
        `| ${label(r.foreground, r.resolvedForeground)} | ${label(r.background, r.resolvedBackground)} | ` +
        (byTheme ? `${themeNames(r.themes)} | ` : "") +
        `${formatRatio(r.ratio)}:1 | ${r.requiredAA}:1 | ${r.passAA ? "pass" : "FAIL"} | ` +
        `${r.passAAA === null ? "n/a" : r.passAAA ? "pass" : "fail"} | ${r.apcaLc.toFixed(1)} |`,
    ),
    "",
    `Checked ${results.length} pair(s) as ${opts.kind}. WCAG 2.2 AA failures: ${failures.length}.` +
      (results.some((r) => r.composited) ? ` Translucent colors were composited over ${opts.backdrop}.` : "") +
      (byTheme && results.some((r) => r.composited) && !read.isToken(opts.backdrop) ? ` Pass a token as --backdrop to use the background of each theme.` : "") +
      (results.some((r) => r.clipped) ? ` Colors outside sRGB were clipped to sRGB: ${clippedNames(results)}.` : ""),
    ...(byTheme ? [`Themes: ${themeList(themed.filter((t) => results.some((r) => r.themes.includes(t.name))))}.`] : []),
    `APCA Lc is informational. WCAG 2.2 AA is the pass bar.`,
    ...(skipped.length
      ? [
          `NOT MEASURED: ${skipped.length} pair(s). This check is incomplete, so do not report it as a pass.`,
          ...skipped.map((s) => `- ${s}`),
        ]
      : []),
    ...(unread.length ? [notRead(unread)] : []),
    ...otherFiles(values.tokens, notFollowed, noTokens),
    ...overruled.map(
      (r) =>
        `${firstOf(r.names, 3)}: the value in ${r.by} counts, so the one in ${r.file} was not checked. If the two files are two themes, ` +
        `also run the check without ${r.by}.`,
    ),
    ...(rooted.themes.length
      ? [
          `Read as if on the root element: ${firstOf(rooted.themes.map(themeName), 5)}. On an element lower in the page, ` +
            `an alias defined in :root (${firstOf(rooted.tokens, 3)}) keeps its :root value, so check the pair on the page itself.`,
        ]
      : []),
    ...(beaten.themes.length
      ? [
          `Beaten by :root on the root element itself: ${firstOf(beaten.themes.map(themeName), 5)}. A :root rule for ${firstOf(beaten.tokens, 3)} ` +
            `wins there by order, specificity or layer. The result holds on an element lower in the page.`,
        ]
      : []),
    ...(read.channels().length ? [`Read as hsl(): ${read.channels().join(", ")}. These tokens hold the three channels only.`] : []),
    ...(ignored.length ? [`Ignored ${ignored.length} matching token(s) that are sizes, not colors: ${ignored.join(", ")}.`] : []),
  ];
  return { output: lines.join("\n"), code };
}

/** The value of a token in a theme: { value }, {} when the theme does not have it, or { error }. */
function readToken(theme, name) {
  try {
    const value = theme.tokens.get(name);
    return value === undefined ? {} : { value };
  } catch (err) {
    return { error: err.message };
  }
}

/**
 * Reads what a pair names, in one theme. A name that is a token somewhere in the file is
 * a token everywhere; anything else is a color.
 */
function tokenReader(themes) {
  const names = new Set(themes.flatMap((t) => (t ? [...t.tokens.keys()] : [])));
  const channels = new Set();
  const read = (theme, ref) => {
    const token = read.token(ref);
    if (!token) return { value: ref };
    const found = readToken(theme, token);
    const hsl = found.value !== undefined && hslChannels(found.value);
    if (hsl) channels.add(token);
    return { token, ...found, ...(hsl ? { value: hsl } : {}) };
  };
  read.token = (ref) => (names.has(ref) ? ref : names.has(`--${ref}`) ? `--${ref}` : null);
  read.isToken = (ref) => read.token(ref) !== null;
  read.channels = () => [...channels];
  return read;
}

/** The files that a token file points to and that were not read, and the ones without a token. */
function otherFiles(files, notFollowed, noTokens) {
  const from = (file) => notFollowed.filter((l) => l.startsWith(`${file}: `)).map((l) => l.slice(file.length + 2));
  const places = unique(files ?? []).filter((file) => from(file).length).map((file) => `${firstOf(from(file), 10)} in ${file}`);
  return [
    ...(places.length ? [`Not followed: ${places.join("; ")}. If tokens are set there, give that file with --tokens too.`] : []),
    ...(noTokens.length ? [`No tokens in ${noTokens.join(", ")}.`] : []),
  ];
}

/** Of the replaced tokens the ones that the requested pairs use, themselves or through an alias. */
function usedOf(replaced, themes, requested, read) {
  if (!replaced.length) return [];
  const used = new Set();
  const queue = requested.flatMap((p) => [p.fg, p.bg, p.backdrop]).map(read.token).filter(Boolean);
  while (queue.length) {
    const name = queue.pop();
    if (used.has(name)) continue;
    used.add(name);
    for (const { tokens } of themes) {
      for (const [, css, dtcg] of (tokens.raw.get(name) ?? "").matchAll(/var\(\s*(--[^\s,()]+)|\{([^{}]+)\}/g)) queue.push(css ?? dtcg);
    }
  }
  return replaced.map((r) => ({ ...r, names: r.names.filter((n) => used.has(n)) })).filter((r) => r.names.length);
}

/** The themes, and the requested tokens in them, for which `test` holds. */
function themesWhere(themes, requested, read, test) {
  if (!themes[0]) return { themes: [], tokens: [] };
  const names = unique(requested.flatMap((p) => [p.fg, p.bg, p.backdrop]).map(read.token)).filter(Boolean);
  const found = names.map((name) => ({ name, themes: themes.filter((t) => test(t, name)).map((t) => t.name) }));
  return { themes: unique(found.flatMap((f) => f.themes)), tokens: found.filter((f) => f.themes.length).map((f) => f.name) };
}

/** Themes that give every requested token the same value are one theme: the first, with the others in sameAs. */
function mergeThemes(themes, requested, read) {
  if (!themes[0]) return themes;
  const names = unique(requested.flatMap((p) => [p.fg, p.bg, p.backdrop])).filter(read.isToken);
  const merged = new Map();
  for (const theme of themes) {
    const key = JSON.stringify(names.map((n) => read(theme, n)));
    if (!merged.has(key)) merged.set(key, { ...theme, sameAs: [] });
    // A scope that sets none of the requested tokens is not worth a mention.
    else if (names.some((n) => theme.declares(read.token(n)))) merged.get(key).sameAs.push(theme.name);
  }
  return [...merged.values()];
}

/**
 * Measure one pair in every theme. Themes with the same two colors give one result. A
 * theme that lacks a color of the pair is left out, unless it changes the other color:
 * then nobody can say what the pair looks like there.
 */
function measure(pair, themes, read) {
  const results = new Map();
  const problems = new Map();
  const problem = (message, theme) => problems.set(message, [...(problems.get(message) ?? []), ...(theme ? [theme.name] : [])]);
  for (const theme of themes) {
    const [fg, bg, backdrop] = [pair.fg, pair.bg, pair.backdrop].map((ref) => read(theme, ref));
    const missing = [fg, bg].filter((c) => c.value === undefined && !c.error);
    if (missing.length) {
      const changed = [fg, bg].some((c) => c.token && !missing.includes(c) && theme.changes(c.token));
      if (missing.length === 1 && changed) problem(`${missing[0].token} has no value there`, theme);
      continue;
    }
    try {
      for (const c of [fg, bg, backdrop]) if (c.error) throw new Error(c.error);
      if (backdrop.value === undefined) throw new Error(`the backdrop ${backdrop.token} has no value there`);
      const r = evaluatePair(fg.value, bg.value, { kind: pair.kind, backdrop: backdrop.value });
      const key = `${r.resolvedForeground} ${r.resolvedBackground} ${r.passAA}`;
      if (results.has(key)) results.get(key).themes.push(theme.name);
      else results.set(key, { ...r, foreground: pair.fg, background: pair.bg, ...(theme ? { themes: [theme.name] } : {}), note: pair.note });
    } catch (err) {
      problem(err.message, theme);
    }
  }
  if (!results.size && !problems.size) problem(`no theme has a value for both`);
  const where = (names) => (themes.length > 1 && names.length ? ` in ${firstOf(names, 5)}` : "");
  return {
    results: [...results.values()],
    skipped: [...problems].map(([message, names]) => `${pair.fg} on ${pair.bg}${where(names)}: ${message}`),
  };
}

/** A single number or CSS length, percentage, time or angle, or a calculated one. */
const SIZE = /^([+-]?(\d+\.?\d*|\.\d+)(px|rem|em|ch|ex|lh|rlh|vw|vh|pt|%|ms|s|deg|fr)?|(calc|clamp|min|max)\(.*\))$/is;

/** On the command line a hex color may come without its #. */
const withHash = (c) => (/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c) ? `#${c}` : c);

function clippedNames(results) {
  return unique(results.filter((r) => r.clipped).map((r) => `${r.foreground} on ${r.background}`)).slice(0, 5).join(", ");
}

function label(name, hex) {
  return name.toLowerCase() === hex ? `\`${hex}\`` : `\`${name}\` (${hex})`;
}

/** A theme for a table cell. A selector may hold a pipe, which would end the cell. */
function themeName(name) {
  return name === BASE ? name : `\`${name.replaceAll("|", "\\|")}\``;
}

function themeNames(names) {
  return firstOf(names.map(themeName), 3);
}

/** The themes of the table, with the scopes that hold the same values. */
function themeList(themes) {
  return firstOf(themes.map(({ name, sameAs }) => themeName(name) + (sameAs.length && name !== BASE ? ` (also ${themeNames(sameAs)})` : "")), 10);
}

function firstOf(names, count) {
  const more = names.length - count;
  return names.slice(0, count).join(", ") + (more > 0 ? ` and ${more} more` : "");
}

function unique(list) {
  return [...new Set(list)];
}

export class UsageError extends Error {}
