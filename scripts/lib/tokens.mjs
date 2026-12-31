// Read design tokens from CSS custom properties, theme by theme, or DTCG JSON, and resolve aliases.
// No dependencies.

import { readFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { parseColor } from "./color.mjs";

/** The name of the theme that :root, html, body and blocks without a selector give. */
export const BASE = "base";

/**
 * Load the themes of a token file. Returns [{ name, tokens, changes, assumesRoot, rootWins,
 * declares }], the base first.
 * CSS: a theme is the base scope, or another scope (a selector, an at-rule or both) laid
 * over it. Aliases are resolved inside each theme, so that --text: var(--ink) from :root
 * takes the --ink of the dark theme. `selector` keeps the scopes with exactly that name,
 * selector or at-rule, or else the ones that contain the text. `unread` is an array that
 * gets a line for every declaration or block that could not be read; without it they throw.
 * `notFollowed` gets the imports, links and mixin calls that lead to a file that was not
 * given, and `noTokens` the files that hold no token.
 * JSON: one theme. DTCG format ($value, with {group.token} aliases). Names are joined with ".".
 */
export function loadThemes(files, { selector, unread, notFollowed, noTokens, replaced } = {}) {
  const list = Array.isArray(files) ? files : [files];
  const sources = list.map((file) => {
    try {
      return { file, text: readFileSync(file, "utf8"), type: extname(file).slice(1).toLowerCase() };
    } catch (err) {
      throw new Error(`Cannot read token file "${file}": ${err.code ?? err.message}`);
    }
  });
  const json = sources.filter((s) => s.type === "json").length;
  if (json && json < sources.length) throw new Error("Do not mix CSS and JSON token files in one check.");
  // Later files override earlier ones, like a theme file loaded after a base file.
  if (!json) return cssThemes(sources, { selector, unread, notFollowed, noTokens, replaced });
  const raw = new Map();
  const perFile = [];
  const winning = new Map();
  const modes = [];
  for (const s of sources) {
    const tokens = parseDtcg(s.text, s.file, modes);
    if (!tokens.size) noTokens?.push(s.file);
    perFile.push([s.file, tokens]);
    for (const [name, value] of tokens) {
      raw.set(name, value);
      winning.set(name, [value, s.file]);
    }
  }
  replaced?.push(...replacedTokens(perFile, winning));
  const lost = unreadModes(modes, raw);
  if (lost.length && !unread) throw new Error(notRead(lost));
  unread?.push(...lost);
  const no = () => false;
  return [{ name: BASE, tokens: new ResolvedTokens(raw, "dtcg"), changes: no, assumesRoot: no, rootWins: no, declares: (name) => raw.has(name) }];
}

/**
 * The base tokens whose value in one file loses to a value in another file: { file, by, names }.
 * Only the winning value is checked, which is a surprise when the two files are two themes.
 * `perFile` has a [file, Map of name -> value] for each file, `winning` a [value, file] for each name.
 */
function replacedTokens(perFile, winning) {
  const pairs = new Map();
  for (const [file, tokens] of perFile) {
    for (const [name, value] of tokens) {
      const [best, by] = winning.get(name);
      if (by === file || sameText(best) === sameText(value)) continue;
      const key = JSON.stringify([file, by]);
      if (!pairs.has(key)) pairs.set(key, { file, by, names: [] });
      pairs.get(key).names.push(name);
    }
  }
  return [...pairs.values()];
}

/** A value in one notation, so that #FFF, #ffffff and rgb(255 255 255) are the same. */
function sameText(value) {
  return colorKey(value) ?? value.toLowerCase().replace(/\s+/g, "");
}

/** The channels of a color as text, or null when the text is not a color. */
function colorKey(text) {
  try {
    const { r, g, b, a } = parseColor(text);
    return [r, g, b, a].map((n) => n.toFixed(3)).join();
  } catch {
    return null;
  }
}

/** The tokens of the base theme, or of the first theme that `selector` keeps. */
export function loadTokens(files, options) {
  return loadThemes(files, options)[0]?.tokens ?? new ResolvedTokens(new Map(), "css");
}

/** Like loadTokens, from CSS text and without resolving aliases: a Map of name -> raw value. */
export function parseCssCustomProperties(css, selector) {
  return cssThemes([{ file: "CSS", text: css, type: "css" }], { selector })[0]?.tokens.raw ?? new Map();
}

/**
 * A read-only view over raw tokens that resolves aliases when a token is read.
 * A broken alias only fails the tokens that depend on it, not the whole file.
 * `own` names the tokens that are set on the element itself. The others arrive from `above`,
 * the tokens of the element around it, as finished values with their var() filled in.
 */
class ResolvedTokens {
  constructor(raw, syntax, above, own) {
    this.raw = raw;
    this.syntax = syntax;
    this.above = above;
    this.own = own;
    this.cache = new Map();
  }
  keys() {
    return this.raw.keys();
  }
  has(name) {
    return this.raw.has(name);
  }
  get size() {
    return this.raw.size;
  }
  get(name) {
    if (!this.cache.has(name)) this.cache.set(name, resolveValue(name, this, []));
    return this.cache.get(name);
  }
}

// ---------------------------------------------------------------------------
// CSS scopes
// ---------------------------------------------------------------------------

/** One theme for the base and for every scope that declares a custom property. */
function cssThemes(sources, { selector, unread, notFollowed = [], noTokens = [], replaced }) {
  const file = { layers: new Map(), declarations: [], blocks: [] }; // layers: path -> place in the layer order
  const lost = [];
  for (const source of sources) {
    const [declared, before] = [file.declarations.length, lost.length];
    const report = {
      lose: (text, part) => lost.push(`${source.file}: "${excerpt(text, part)}"`),
      follow: (text, part) => notFollowed.push(`${source.file}: ${part ? excerpt(text, part) : text}`),
      isGiven: (target) => sources.some((s) => isSameFile(target, source.file, s.file)),
    };
    for (const css of cssOf(source, report)) parseCss(css, file, report);
    if (file.declarations.length === declared && lost.length === before) noTokens.push(source.file);
    for (const d of file.declarations.slice(declared)) d.file = source.file;
  }
  const scopes = new Map();
  for (const d of file.declarations) {
    const key = scopeKey(d.conditions, d.selector);
    if (!scopes.has(key)) {
      scopes.set(key, {
        name: [...d.conditions, ...(d.selector.base ? [] : [d.selector.text])].join(" ") || BASE,
        conditions: new Set(d.conditions.map(conditionKey)),
        selector: d.selector,
        texts: new Set(),
        parts: new Set(),
        declarations: [],
      });
    }
    const scope = scopes.get(key);
    for (const text of [d.selector.text, d.selector.source]) {
      scope.texts.add([...d.atRules, text].join(" "));
      scope.parts.add(text);
    }
    for (const atRule of d.atRules) scope.parts.add(atRule);
    scope.declarations.push(d);
  }
  reportCalls(file.blocks, (conditions, s) => s.base || scopes.has(scopeKey(conditions, s)));
  if (lost.length && !unread) throw new Error(notRead(lost));
  unread?.push(...lost);

  const all = [...scopes.values()].sort((a, b) => (b.name === BASE) - (a.name === BASE));
  const chosen = selector === undefined ? all : chooseScopes(all, selector);
  if (!chosen.length && all.length) {
    const found = all.slice(0, 10).map((s) => [...s.texts][0]);
    const message = `No block of the token file has a selector or at-rule with "${selector}". Found: ${found.join(", ")}.`;
    throw new Error(lost.length ? `${message}\n${notRead(lost)}` : message);
  }

  // The cascade: the closer element first, then !important, layer, specificity and order.
  // For !important the order of the layers is the other way around.
  const compare = (a, b) =>
    a.depth - b.depth ||
    a.important - b.important ||
    compareLayers(a.layer, b.layer, file.layers) * (a.important ? -1 : 1) ||
    a.selector.specificity - b.selector.specificity ||
    a.order - b.order;
  /**
   * The declarations that apply in a scope. `depth` is the element they are set on: ROOT,
   * BODY or EVERY for the base, or the index of a compound of the scope's selector.
   */
  const reaching = (scope) =>
    all.flatMap((s) => {
      if (![...s.conditions].every((c) => scope.conditions.has(c))) return [];
      if (s.selector.base) return s.declarations;
      const depth = reach(s.selector, scope.selector);
      return depth === null ? [] : s.declarations.map((d) => ({ ...d, depth }));
    });
  /** The declarations that count, one for each name, in file order, which is the order of the report. */
  const winners = (list) => {
    const out = new Map();
    for (const d of list) {
      const current = out.get(d.name);
      if (!current || compare(d, current) > 0) out.set(d.name, d);
    }
    return [...out.values()].sort((a, b) => a.order - b.order);
  };
  if (replaced && sources.length > 1) {
    const base = all.filter((s) => s.selector.base && !s.conditions.size).flatMap((s) => s.declarations);
    const valuesIn = (file) => new Map(winners(base.filter((d) => d.file === file)).map((d) => [d.name, d.value]));
    replaced.push(
      ...replacedTokens(
        [...new Set(sources.map((s) => s.file))].map((file) => [file, valuesIn(file)]),
        new Map(winners(base).map((d) => [d.name, [d.value, d.file]])),
      ),
    );
  }
  /**
   * The tokens on the innermost element of a scope, read from the root element inward. What
   * one element sets arrives at the elements inside it as a finished value. With `asRoot`
   * the outermost element of the scope counts as root and body too, so that their aliases
   * follow it. Tailwind writes the text of an "@theme inline" token into each utility class,
   * so that one follows the element.
   */
  const tokensOf = (scope, found, asRoot) => {
    let tokens = new ResolvedTokens(new Map(), "css");
    const depths = new Set(found.map((d) => d.depth));
    const onPage = asRoot && [ROOT, BODY, EVERY].some((at) => depths.has(at));
    for (let at = ROOT; at < Math.max(0, scope.selector.compounds.length); at++) {
      if (!depths.has(at) && !depths.has(EVERY)) continue;
      if (at === 0 && onPage) continue; // it was a part of every element of the page
      const isHere = (d) => d.depth === at || d.depth === EVERY || (onPage && at < 0 && d.depth === 0) || d.inline;
      const here = new Set(found.filter(isHere).map((d) => (d.depth === EVERY ? { ...d, depth: at } : d)));
      const list = winners([...found.filter((d) => d.depth < at && !isHere(d)), ...here]);
      const own = new Set(list.filter((d) => here.has(d)).map((d) => d.name));
      tokens = new ResolvedTokens(new Map(list.map((d) => [d.name, d.value])), "css", tokens, own);
    }
    return tokens;
  };
  /** The declarations that lose to one of :root when their element is the root element. */
  const losers = (found) => {
    const own = found.filter((d) => d.depth === 0 && d.selector.canBeRoot);
    const names = new Set(own.map((d) => d.name));
    const root = new Map(winners(found.filter((d) => d.depth === ROOT && names.has(d.name))).map((d) => [d.name, { ...d, depth: 0 }]));
    return new Set(own.filter((d) => root.has(d.name) && compare(root.get(d.name), d) > 0));
  };

  const page = { conditions: new Set(), selector: { base: true, compounds: [] } };
  const base = tokensOf(page, reaching(page), true);
  return chosen.map((scope) => {
    let found = reaching(scope);
    const beaten = losers(found);
    found = found.filter((d) => !(d.selector.root && beaten.delete(d))); // ":root.dark" is never on another element
    const tokens = scope.name === BASE ? base : tokensOf(scope, found, true);
    const own = new Set(scope.declarations.map((d) => d.name));
    let below;
    let onRoot;
    return {
      name: scope.name,
      tokens,
      /** Whether a token has another value here than in the base. */
      changes: (name) => tokens !== base && readOrNull(tokens, name) !== readOrNull(base, name),
      /** Whether a token has this value only when the scope is on the root element. */
      assumesRoot: (name) => !scope.selector.root && readOrNull(tokens, name) !== readOrNull((below ??= tokensOf(scope, found, false)), name),
      /** Whether a rule for :root gives a token another value when the scope is on the root element. */
      rootWins: (name) => {
        if (!beaten.size) return false;
        onRoot ??= tokensOf(scope, found.filter((d) => !beaten.has(d)), true);
        return readOrNull(tokens, name) !== readOrNull(onRoot, name);
      },
      declares: (name) => own.has(name),
    };
  });
}

function readOrNull(tokens, name) {
  try {
    return tokens.get(name);
  } catch {
    return null; // a broken alias
  }
}

const conditionKey = (atRule) => atRule.toLowerCase().replace(/\s+/g, "");
const scopeKey = (conditions, selector) => `${conditions.map(conditionKey).sort().join("&")}|${selector.key}`;
const plain = (text) => text.replace(/["']/g, "").replace(/\s+/g, " ");
const containsText = (text, part) => text.includes(part) || plain(text).includes(plain(part));

/** The scopes with exactly this name, selector or at-rule, or else the ones that contain the text. */
function chooseScopes(scopes, text) {
  const exact = scopes.filter((s) => [s.name, ...s.texts, ...s.parts].some((t) => plain(t) === plain(text)));
  return exact.length ? exact : scopes.filter((s) => [...s.texts].some((t) => containsText(t, text)));
}

/**
 * Compare two layer paths. Rules outside a layer win over rules inside one, and a later
 * layer wins over an earlier one (CSS Cascading and Inheritance Level 5).
 */
function compareLayers(a, b, layers) {
  for (let i = 0; i < a.length || i < b.length; i++) {
    if (a[i] === b[i]) continue;
    if (a[i] === undefined) return 1;
    if (b[i] === undefined) return -1;
    return layers.get(a.slice(0, i + 1).join(".")) - layers.get(b.slice(0, i + 1).join("."));
  }
  return 0;
}

/** At-rules whose blocks hold no declarations for elements. */
const NO_SCOPE = /^@(-\w+-)?(keyframes|font-face|property|counter-style|font-feature-values|font-palette-values|page|color-profile|position-try|starting-style|view-transition)\b/i;
/** At-rules that hold on every screen. */
const ALWAYS = /^@media\s+(all|(only\s+)?screen)$/i;
/** Tailwind 4 writes @theme into its lowest layer, so rules of the project win over it. */
const TAILWIND_THEME = "@theme";

/** The part of a text around its first custom property, or around `part`, on one line. */
function excerpt(text, part) {
  const line = text.trim().replace(/\s+/g, " ");
  const at = Math.max(0, part ? line.indexOf(part.replace(/\s+/g, " ")) : line.search(/--|[#@]\{/));
  const [from, to] = [at > 60 ? at - 40 : 0, at + 60];
  return `${from ? "..." : ""}${line.slice(from, to)}${to < line.length ? "..." : ""}`;
}

/** What to say about the parts of a token file that were not read. */
export function notRead(lost) {
  return [
    `NOT READ: ${lost.length} part(s) of the token files. This check is incomplete, so do not report it as a pass.`,
    ...lost.map((l) => `- ${l}`),
    ...(lost.every((l) => l.includes("$extensions"))
      ? []
      : [`Look for a // comment in a .css file, a missing semicolon, or Sass, Less or Stylus code that only a compiler can read. Compile such a file to CSS first.`]),
  ].join("\n");
}

const MARKUP = new Set(["html", "htm", "vue", "svelte", "astro"]);
const ATTRIBUTES = `(?:"[^"]*"|'[^']*'|[^"'>])*?`;
/** HTML comments, scripts, links, and <style> elements with their attributes and content. */
const STYLE_ELEMENTS = new RegExp(
  `<!--[\\s\\S]*?-->|<script\\b${ATTRIBUTES}(?:/>|>[\\s\\S]*?</script\\s*>)|<link(?![\\w-])(${ATTRIBUTES})/?>|<style(?![\\w-])(${ATTRIBUTES})(?:/>|>([\\s\\S]*?)(?:</style\\s*>|$))`,
  "gi",
);

/** The attributes of an element, by name in small letters. As in a browser, the first one of a name counts. */
function readAttributes(text) {
  const all = [...text.matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)];
  return new Map(all.reverse().map((m) => [m[1].toLowerCase(), m[2] ?? m[3] ?? m[4] ?? ""]));
}

/**
 * The style sheets in a token file, as { css, language } and without comments. Of a page
 * or a component only the <style> elements are read.
 */
function cssOf({ text, type }, { lose, follow, isGiven }) {
  const read = (source, language) => {
    const css = stripComments(source, /^(scss|sass|less|styl)/.test(language));
    // Stylus needs no colons and no braces, so nothing shows where a token is set.
    if (/^styl/.test(language) && /--\w/.test(css)) lose(css);
    return { css, language };
  };
  if (!MARKUP.has(type)) return [read(text, type)];
  const sheets = [];
  for (const [, link, style, source] of text.matchAll(STYLE_ELEMENTS)) {
    const attributes = readAttributes(link ?? style ?? "");
    const target = link === undefined ? attributes.get("src") : /\bstylesheet\b/i.test(attributes.get("rel") ?? "") && attributes.get("href");
    if (target && canHoldTokens(target) && !isGiven(target)) follow(link === undefined ? `<style src="${target}">` : `<link href="${target}">`);
    if (!source) continue;
    const language = (attributes.get("lang") || attributes.get("type") || "css").replace(/^text\//i, "").toLowerCase();
    const media = attributes.get("media")?.replace(/[{};]/g, " ").trim();
    const { css } = read(source, language);
    sheets.push({ css: media ? `@media ${media} {${css}}` : css, language });
  }
  return sheets;
}

/** Strings and url() stay as they are. Sass and Less also have // comments. */
function stripComments(css, lineComments) {
  const token = /("(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|url\(\s*(?:\\.|[^"'()\\\s])*\s*\))|\/\*[\s\S]*?(?:\*\/|$)|<!--|-->|\/\/|[;{}]/gi;
  let out = "";
  let from = 0;
  let statement = 0; // where the statement that is being read starts in `out`
  for (let m; (m = token.exec(css)); ) {
    if (m[1]) continue;
    out += css.slice(from, m.index);
    from = m.index;
    if (/^[;{}]$/.test(m[0])) {
      statement = out.length + 1;
      continue;
    }
    if (m[0] === "//") {
      // In the value of a token, // can be part of a URL. Cutting the line there could hide the next token.
      if (!lineComments || DECLARATION.test(out.slice(statement).trim())) continue;
      const end = css.indexOf("\n", m.index);
      token.lastIndex = end === -1 ? css.length : end;
    }
    out += " ";
    from = token.lastIndex;
  }
  return out + css.slice(from);
}

/**
 * Add every custom property declaration of a CSS text to `file`, once per selector:
 * { name, value, important, order, layer, depth, inline, conditions, atRules, selector }. The
 * conditions are the at-rules that make a theme of their own; @layer and @theme do not. `lose` gets
 * the text of every custom property that is there but cannot be read, and `follow` the
 * imports. `blocks` gets every block, with the mixins it calls and the report to use for them.
 */
function parseCss({ css: text, language }, { layers, declarations, blocks }, report) {
  const { lose, follow, isGiven } = report;
  const stack = [{ conditions: [], atRules: [], selectors: [":root"], layer: [], calls: [], report }];
  blocks.push(stack[0]);
  const register = (path) => {
    for (let i = 1; i <= path.length; i++) {
      const name = path.slice(0, i).join(".");
      if (!layers.has(name)) layers.set(name, name === TAILWIND_THEME ? -1 : layers.size);
    }
    return path;
  };

  const statement = (source) => {
    const scope = stack.at(-1);
    const line = source.trim();
    const layer = /^@layer\s+([^{]+)$/i.exec(line);
    if (layer) for (const name of layer[1].split(",")) register([...scope.layer, ...name.trim().split(".")]);
    const m = DECLARATION.exec(line);
    if (scope.ignored) return;
    const value = m?.[2].trim();
    const hidden = m ? !value.startsWith("{") && hidesToken(value.replace(STRINGS, "")) : hidesToken(line);
    if (hidden) lose(line);
    if (!m) {
      for (const target of importTargets(line)) if (!isGiven(target.path)) follow(`${target.rule} "${target.path}"`);
      const names = hidden ? [] : calledNames(line, language);
      if (names.length) scope.calls.push({ line, names });
      return;
    }
    const important = /\s*!\s*important$/i;
    scope.parsed ??= scopesOf(scope, (source) => lose(`${source} { ${line} }`));
    for (const selector of scope.parsed) {
      declarations.push({
        name: m[1],
        value: value.replace(important, ""),
        important: important.test(value) ? 1 : 0,
        order: declarations.length,
        layer: scope.layer,
        depth: selector.depth,
        inline: scope.inline,
        conditions: scope.conditions,
        atRules: scope.atRules,
        selector,
      });
    }
  };

  const open = (prelude) => {
    const parent = stack.at(-1);
    const isAtRule = prelude.startsWith("@");
    if (!isAtRule && !parent.ignored && hidesToken(bare(prelude))) lose(prelude);
    const next = {
      ...parent,
      parsed: undefined,
      calls: [],
      atRules: isAtRule ? [...parent.atRules, prelude.replace(/\s+/g, " ")] : parent.atRules,
      nested: parent.nested || !isAtRule,
    };
    const layer = /^@layer\b\s*(.*)$/is.exec(prelude);
    if (layer) next.layer = register([...parent.layer, ...(layer[1] ? layer[1].split(".") : [`anonymous ${layers.size}`])]);
    else if (/^@theme\b/i.test(prelude)) {
      next.layer = register([TAILWIND_THEME]);
      next.inline = /\binline\b/i.test(prelude);
    }
    else if (NO_SCOPE.test(prelude)) next.ignored = true;
    else if (DEFINITION.test(prelude)) next.definition = [...(parent.definition ?? []), prelude];
    else if (isAtRule && !ALWAYS.test(prelude)) next.conditions = [...parent.conditions, next.atRules.at(-1)];
    else if (!isAtRule) {
      // ".dark:extend(.muted)" in Less calls .muted like a mixin.
      const selector = prelude.replace(LESS_EXTEND, (call) => {
        next.calls.push({ line: call, names: calledNames(call, "less") });
        return "";
      });
      next.selectors = nest(parent.nested ? parent.selectors : null, selector);
    }
    blocks.push(next);
    return next;
  };

  let start = 0;
  const special = /["'\\({};]/g;
  for (let m; (m = special.exec(text)); ) {
    const i = m.index;
    if (m[0] === "\\") special.lastIndex = i + 2;
    else if (m[0] === "(" || (m[0] === "{" && (/[#@]/.test(text[i - 1]) || DECLARATION.test(text.slice(start, i).trim())))) {
      const end = closing(text, i);
      if (end !== -1) special.lastIndex = end + 1;
    } else if (m[0] === "{") {
      stack.push(open(text.slice(start, i).trim()));
      start = i + 1;
    } else if (m[0] === ";" || m[0] === "}") {
      statement(text.slice(start, i));
      if (m[0] === "}" && stack.length > 1) stack.pop();
      start = i + 1;
    } else special.lastIndex = endOfString(text, i) + 1;
  }
  statement(text.slice(start));
}

const NAME = "--(?:[\\w-]|[^\\x00-\\x7F]|\\\\.)+";
const DECLARATION = new RegExp(`^(${NAME})\\s*:([\\s\\S]*)$`);
const STRINGS = /"[^"]*"|'[^']*'/g;
/** #{$name} in Sass and @{name} in Less: text that only the compiler knows. */
const INTERPOLATION = /[#@]\{[^{}]*\}/g;
/** A pair of brackets with up to two more pairs inside. */
const GROUP = "\\((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*\\)";
const GROUPS = new RegExp(GROUP, "g");
/** The two functions that hold a custom property and a value without setting it. */
const QUERIES = new RegExp(`\\b(?:style|supports)${GROUP}`, "gi");
const SETS_TOKEN = new RegExp(`(?<![\\w.#&:\\\\-])${NAME}["']?\\s*:`);

/**
 * Whether a text that is not a declaration still sets a custom property, such as
 * "// note --text: #555" in a .css file, "color: red --text: #555" without its semicolon,
 * "--#{$name}: #555", or "#{$prefix}text: #555", where the prefix can be "--app-".
 */
const hidesToken = (text) => SETS_TOKEN.test(text.replace(QUERIES, "").replace(/^[#@]\{/, "--$&").replace(INTERPOLATION, "x"));

/** A selector without the parts that may hold any character: escapes, strings and [...]. */
const plainParts = (selector) => selector.replace(/\\./g, "x").replace(INTERPOLATION, "x").replace(STRINGS, "").replace(/\[[^\]]*\]/g, "");
/** The same, also without (...). */
const bare = (selector) => plainParts(selector).replace(GROUPS, "");

/** Whether a text can be a selector at all. "// dark .night" and "const css = `:root" cannot. */
const isSelector = (text) => text.trim() !== "" && !/[/<=@$`!?;]|:(?![\w:-])/.test(bare(text));

// ---------------------------------------------------------------------------
// Imports and mixins. Only a compiler runs them, so what they would set is named.
// ---------------------------------------------------------------------------

/** Blocks that give a list of declarations a name: @mixin in Sass and PostCSS, "@name: {" in Less. */
const DEFINITION = /^@(?:define-)?mixin\b|^@[\w-]+\s*:$/i;
/** The same in a selector: %name in Sass, .name() in Less, and a Less rule with a condition. */
const DEFINES = /%[\w-]|[.#](?:[\w-]|[^\x00-\x7F])+\s*\(|\swhen\s*(?:\(|not\b|default\b)/i;
const LESS_EXTEND = new RegExp(`:extend${GROUP}`, "gi");
/** :global and :local of CSS modules and Svelte as a word of their own. ":global .dark" is ".dark". */
const SWITCH = /(?<!\\):(?:global|local)(?![\w(-])/gi;

/** The scopes of a block. `lose` gets a selector that is none, and a definition that a mixin call would use. */
function scopesOf({ definition, selectors }, lose) {
  if (definition) {
    lose?.(definition[0]);
    return [];
  }
  return selectors.flatMap((source) => {
    const selector = source.replace(SWITCH, " ").trim();
    if (isSelector(selector) && !DEFINES.test(plainParts(selector))) return parseSelectors(selector);
    lose?.(source);
    return [];
  });
}

/** What a statement brings in: the names of mixins and of the rules it extends, or nothing. */
function calledNames(line, language) {
  const mixin = /^@(?:include\s+(?:[\w-]+\.)?|mixin\s+)([\w-]+)/i.exec(line);
  if (mixin) return [mixinName(mixin[1])];
  if (/^@extend\b/i.test(line)) return ruleNames(line);
  if (!language.startsWith("less")) return [];
  const extended = line.match(LESS_EXTEND);
  if (extended) return ruleNames(extended.join(" "));
  const detached = /^(@[\w-]+)\s*\(\s*\)$/.exec(line);
  if (detached) return [detached[1]];
  const rule = /^((?:\s*>?\s*[.#][\w-]+)+)\s*(?:\([\s\S]*\))?\s*(?:!\s*important)?$/i.exec(line);
  return rule ? ruleNames(rule[1]).slice(-1) : [];
}

/** The classes, ids and placeholders in a selector. */
const ruleNames = (selector) => plainParts(selector).match(/[.#%](?:[\w-]|[^\x00-\x7F])+/g) ?? [];

/** Sass reads - and _ in a name as the same character. */
const mixinName = (name) => `mixin ${name.replaceAll("_", "-")}`;

/** The names a call can use for a block, its own and those of the blocks around it. */
function definedNames({ definition = [], selectors }) {
  const own = definition.map((d) => {
    const mixin = /^@(?:define-)?mixin\s+([\w-]+)/i.exec(d);
    return mixin ? mixinName(mixin[1]) : d.replace(/\s*:$/, "");
  });
  return new Set([...own, ...selectors.flatMap(ruleNames)]);
}

/**
 * Name the calls of a mixin or @extend whose tokens were not read, because the definition is
 * not in the files or is an ordinary rule. In a block of a theme that is a part of the theme
 * that is missing. `isTheme` says whether a scope is one. Elsewhere it is like an import.
 */
function reportCalls(blocks, isTheme) {
  const calling = blocks.filter((b) => b.calls.length && !b.ignored);
  if (!calling.length) return;
  const defined = new Map();
  for (const block of blocks) {
    for (const name of definedNames(block)) {
      if (!defined.has(name)) defined.set(name, []);
      defined.get(name).push(block);
    }
  }
  // The tokens of a definition itself are reported where they are.
  const isUnread = (call, seen) =>
    call.names.some((name) => {
      if (seen.has(name)) return false;
      seen.add(name);
      return defined.get(name)?.some((b) => b.parsed?.length || b.calls.some((c) => isUnread(c, seen))) ?? true;
    });
  for (const block of calling) {
    if (block.definition || block.selectors.every((s) => DEFINES.test(plainParts(s)))) continue; // read where it is used
    const { lose, follow } = block.report;
    const scopes = block.nested ? scopesOf(block) : [];
    for (const call of block.calls.filter((c) => isUnread(c, new Set()))) {
      const text = block.nested ? `${block.selectors.join(", ")} { ${call.line} }` : call.line;
      const report = scopes.some((s) => isTheme(block.conditions, s)) ? lose : follow;
      report(text, call.line);
    }
  }
}

/** The files that an @import, @use or @forward names. */
function importTargets(line) {
  const rule = /^@(?:import|use|forward)\b/i.exec(line)?.[0].toLowerCase();
  if (!rule) return [];
  return splitTop(line.slice(rule.length), ",")
    .map((part) => /^(?:\([^()]*\)\s*)?(?:(?:url\(\s*)?(?:"([^"]+)"|'([^']+)')|url\(\s*([^"'()\s]+))/i.exec(part))
    .map((m) => m && (m[1] ?? m[2] ?? m[3]))
    .filter((path) => path && canHoldTokens(path))
    .map((path) => ({ rule, path }));
}

/** The modules of Sass itself and font services hold no tokens, and a data: URL is no file. */
const canHoldTokens = (path) => !/^(?:sass|data):|^(?:https?:)?\/\/.*(?:font|typekit|typography|rsms\.me)/i.test(path);

/**
 * Whether the target of an import in the file `from` is the file `given`. Sass and Less
 * leave out the extension, and Sass the _ of a partial and "/index". A target from the top of
 * the project, such as "styles/dark", "@/styles/dark" or "/styles/dark", matches the end of the path.
 */
function isSameFile(target, from, given) {
  const parts = (path) => path.replaceAll("\\", "/").replace(/(^|\/)_(?=[^/]*$)/, "$1");
  const extension = /\.(?:css|pcss|postcss|scss|sass|less|styl)$/i;
  const wanted = parts(target.replace(/[?#].*$/, "").replace(/^[~@]\/?/, ""));
  const file = parts(resolve(given));
  const names = extension.test(wanted) ? [file] : [file.replace(extension, ""), file.replace(extension, "").replace(/\/index$/, "")];
  const place = parts(resolve(dirname(from), wanted));
  const fromTop = /^\/?(?!\.\.?\/)([^/]+\/.+)$/.exec(wanted)?.[1];
  return names.some((name) => name === place || (fromTop && name.endsWith(`/${fromTop}`)));
}

/** The selectors of a rule inside other rules, with & filled in. */
function nest(parents, prelude) {
  const own = splitTop(prelude, ",");
  if (!own.length) own.push("");
  if (!parents) return own.map((s) => s.replace(/&/g, ":root"));
  return parents.flatMap((parent) => own.map((s) => (s.includes("&") ? s.replaceAll("&", parent) : `${parent} ${s}`)));
}

/** The index of the last character of the string that starts at `i`, or `i` when it has no end on its line. */
function endOfString(text, i) {
  for (let j = i + 1; j < text.length && text[j] !== "\n"; j++) {
    if (text[j] === "\\") j++;
    else if (text[j] === text[i]) return j;
  }
  return i;
}

/** The index of the bracket that closes the one at `open`, or -1. */
function closing(text, open) {
  const expected = [];
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === '"' || c === "'") i = endOfString(text, i);
    else if (c === "\\") i++;
    else if (c === "(") expected.push(")");
    else if (c === "[") expected.push("]");
    else if (c === "{") expected.push("}");
    else if (c === ")" || c === "]" || c === "}") {
      if (expected.pop() !== c) return -1;
      if (!expected.length) return i;
    }
  }
  return -1;
}

/** Split on a character that is not inside brackets or a string. */
function splitTop(text, separator) {
  const parts = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "\\") i++;
    else if (c === '"' || c === "'") i = endOfString(text, i);
    else if (c === "(" || c === "[") i = Math.max(i, closing(text, i));
    else if (c === separator) {
      parts.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(text.slice(start).trim());
  return parts.filter(Boolean);
}

/** Elements every page has. The number says which one is closer to the content. */
const [ROOT, BODY, EVERY] = [-3, -2, -1];
const PAGE = { html: ROOT, ":root": ROOT, ":host": ROOT, body: BODY, "*": EVERY };
const SIMPLE = `::?[\\w-]+(?:${GROUP})?|\\[(?:"[^"]*"|'[^']*'|[^\\]])*\\]|[.#](?:[\\w-]|[^\\x00-\\x7F]|\\\\.)+|\\*|(?:[\\w-]|[^\\x00-\\x7F]|\\\\.)+`;
const PIECE = new RegExp(`${SIMPLE}|\\s*[>+~]\\s*|\\s+`, "g");
const isCombinator = (piece) => /^\s*[>+~]\s*$|^\s+$/.test(piece);

/** The scopes of one selector: one for each item of an :is() or :where() in it. */
function parseSelectors(source) {
  const pieces = source.match(PIECE) ?? [];
  const all = expandLists(pieces);
  const text = (own) => (own === pieces ? source : own.join("")).trim().replace(/\s+/g, " ");
  // A list counts with its most specific item, whichever item matches.
  const rest = { source: source.replace(/\s+/g, " "), specificity: specificity(source) };
  return all.map((own) => parseSelector(own, { ...rest, text: text(own) })).filter(Boolean);
}

/**
 * ":is(.dark, .hc) .card" as ".dark .card" and ".hc .card", and ".card:is(.dark *)" as
 * ".dark .card". :global() and :local() of CSS modules and Svelte are a list with one item.
 */
function expandLists(pieces) {
  const at = pieces.findIndex((p) => /^:(?:is|where|global|local)\(/i.test(p));
  if (at === -1) return [pieces];
  const start = pieces.findLastIndex((p, i) => i < at && isCombinator(p)) + 1;
  const next = pieces.findIndex((p, i) => i > at && isCombinator(p));
  const end = next === -1 ? pieces.length : next;
  const items = splitTop(pieces[at].slice(pieces[at].indexOf("(") + 1, -1), ",").map((item) => item.match(PIECE) ?? []);
  return items.flatMap((item) => {
    const last = item.findLastIndex(isCombinator) + 1;
    const compound = [...pieces.slice(start, at), ...item.slice(last), ...pieces.slice(at + 1, end)];
    const named = [...new Set(compound)].filter((p) => p !== "*");
    const isElement = (p) => !/^[.#:[]/.test(p);
    const own = named.length ? named.sort((a, b) => isElement(b) - isElement(a)) : ["*"];
    return expandLists([...item.slice(0, last), ...pieces.slice(0, start), ...own, ...pieces.slice(end)]);
  });
}

/**
 * Read a selector as a chain of compounds. "html.dark", ":root .dark" and ".dark" are the
 * same scope: a theme sits on one element at or below the root. Null when it cannot match.
 */
function parseSelector(pieces, names) {
  const compounds = [];
  let combinator = null;
  const parts = []; // the simple selectors of the compound that is being read
  let depth = ROOT;
  let root = false; // whether the first compound is the root element itself
  let canBeRoot = true; // whether it can be: not below another element, and no other element
  let impossible = false;
  const end = () => {
    const own = parts.splice(0).map((p) => (p.startsWith("[") ? p.replace(/["'\s]/g, "") : p));
    const named = own.filter((p) => !Object.hasOwn(PAGE, p));
    if (!compounds.length) {
      root = own.some((p) => PAGE[p] === ROOT);
      canBeRoot = combinator === null && own.every((p) => PAGE[p] === ROOT || /^(?:[.#[*]|:(?!:))/.test(p));
    }
    if (compounds.length && !named.length && own.some((p) => p === ":root" || p === "html")) impossible = true; // the root has no parent
    if (named.length || (compounds.length && own.includes("*"))) compounds.push({ combinator, parts: named });
    else depth = Math.max(depth, ...own.map((p) => PAGE[p]));
  };
  for (const piece of pieces) {
    if (isCombinator(piece)) {
      end();
      combinator = piece.trim() || " ";
    } else parts.push(piece);
  }
  end();
  if (impossible) return null;
  if (compounds.length) compounds[0].combinator = " ";
  const base = !compounds.length;
  return {
    ...names,
    base,
    root,
    canBeRoot,
    depth: base ? depth : 0, // below 0: every other scope is closer to the content
    compounds,
    key: compounds.map((c) => c.combinator + ([...c.parts].sort().join("") || "*")).join(""),
  };
}

/**
 * Good enough to order rules of one element: ids, then classes, attributes and pseudo-classes,
 * then elements. :where() counts as nothing, :is(), :not() and :has() as their most specific item.
 */
function specificity(text) {
  let rest = text.replace(STRINGS, "");
  const m = /:(where|is|not|has|global|local)\(/i.exec(rest);
  const end = m ? closing(rest, m.index + m[0].length - 1) : -1;
  if (end !== -1) {
    const items = /^where$/i.test(m[1]) ? [] : splitTop(rest.slice(m.index + m[0].length, end), ",").map(specificity);
    return Math.max(0, ...items) + specificity(`${rest.slice(0, m.index)} ${rest.slice(end + 1)}`);
  }
  const take = (re) => {
    const count = (rest.match(re) ?? []).length;
    rest = rest.replace(re, " ");
    return count;
  };
  const ids = take(/#[\w-]+/g);
  const classes = take(/\.[\w-]+|\[[^\]]*\]|(?<!:):[\w-]+/g);
  return ids * 1e4 + classes * 100 + take(/::[\w-]+|[a-z][\w-]*/gi);
}

/**
 * Where a rule for `rule` applies inside the scope `scope`: the index of the compound whose
 * element or ancestor it matches for certain, or null. ".dark" reaches ".dark .card" and
 * ".dark.dim", but not ".card".
 */
function reach(rule, scope) {
  if (rule.key === scope.key) return scope.compounds.length - 1;
  if (rule.compounds.some((c) => c.combinator !== " ")) return null;
  // The compound before + or ~ is a sibling, not an ancestor.
  const line = scope.compounds.map((c, i) => ({ c, i })).filter(({ i }) => !/[+~]/.test(scope.compounds[i + 1]?.combinator ?? ""));
  let at = line.length;
  let deepest = null;
  for (const want of [...rule.compounds].reverse()) {
    do at--;
    while (at >= 0 && !want.parts.every((p) => line[at].c.parts.includes(p)));
    if (at < 0) return null;
    deepest ??= line[at].i;
  }
  return deepest;
}

/**
 * Parse DTCG JSON. Returns Map "group.token" -> raw $value (strings, numbers and colors).
 * The 2025.10 format writes a color as an object:
 * { "colorSpace": "oklch", "components": [0.7, 0.1, 200], "alpha": 1 }.
 * Older exports use { "hex": "#eeeeee" } or { "r": 0.8, "g": 0.8, "b": 0.8, "a": 1 },
 * and an alias may be a JSON pointer: { "$ref": "#/palette/gray/$value" }.
 * A color in any other shape stays in the map, so that the caller reports it as not measured.
 * https://www.designtokens.org/tr/2025.10/color/
 * `modes` collects the tokens with a "mode" or "modes" in $extensions: { file, name, own, values }.
 */
export function parseDtcg(text, file = "tokens", modes = []) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error(`"${file}" is not valid JSON: ${err.message}`);
  }
  const out = new Map();
  const walk = (node, path, inherited) => {
    if (!node || typeof node !== "object") return;
    const type = node.$type ?? inherited;
    if ("$value" in node || typeof node.$ref === "string") {
      const v = "$value" in node ? node.$value : { $ref: node.$ref };
      const text = typeof v === "string" || typeof v === "number" ? String(v) : colorObjectToCss(v, type);
      if (text !== null) out.set(path.join("."), text);
      const values = text !== null && (type ?? "color") === "color" ? modeValues(node.$extensions) : [];
      if (values.length) modes.push({ file, name: path.join("."), own: text, values });
      return;
    }
    for (const [k, child] of Object.entries(node)) {
      if (!k.startsWith("$")) walk(child, [...path, k], type);
    }
  };
  walk(data, []);
  return out;
}

/** The values of a "mode" or "modes" in $extensions, as text. */
function modeValues(extensions) {
  if (!extensions || typeof extensions !== "object") return [];
  return Object.entries(extensions).flatMap(([key, value]) => {
    if (!value || typeof value !== "object") return [];
    if (!/^modes?$/i.test(key)) return modeValues(value);
    return Object.values(value)
      .map((v) => v?.$value ?? v)
      .map((v) => (typeof v === "string" ? v : colorObjectToCss(v)))
      .filter(Boolean);
  });
}

/** What to say about modes that give a color token another color. They are not read, so a theme is missing. */
function unreadModes(modes, raw) {
  const all = new Map(raw);
  const keyOf = (i, j) => `mode ${i} ${j}`;
  modes.forEach(({ own, values }, i) => [own, ...values].forEach((text, j) => all.set(keyOf(i, j), text)));
  const tokens = new ResolvedTokens(all, "dtcg");
  /** null for what is not a color, such as the name of a mode. An alias nobody can follow counts as another color. */
  const colorAt = (i, j) => {
    try {
      return colorKey(tokens.get(keyOf(i, j)));
    } catch {
      return "unknown";
    }
  };
  const names = new Map(); // file -> token names
  modes.forEach(({ file, name, values }, i) => {
    const own = colorAt(i, 0);
    if (own === null || !values.some((_, j) => ![null, own].includes(colorAt(i, j + 1)))) return;
    names.set(file, [...(names.get(file) ?? []), name]);
  });
  return [...names].map(
    ([file, list]) =>
      `${file}: the modes in $extensions of ${list.slice(0, 3).join(", ")}${list.length > 3 ? ` and ${list.length - 3} more` : ""}. Give each mode as a file of its own`,
  );
}

/** An object value as CSS color text or an alias. Null when it is not a color (a shadow, a font). */
function colorObjectToCss(v, type) {
  if (Array.isArray(v?.components) && typeof v.colorSpace === "string") return dtcgColorToCss(v);
  if (typeof v?.$ref === "string") {
    const pointer = /^#\/(.+?)(?:\/\$value)?$/.exec(v.$ref);
    if (pointer) return `{${pointer[1].split("/").map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~")).join(".")}}`;
  }
  if (typeof v?.hex === "string") return v.hex;
  if ([v?.r, v?.g, v?.b].every((n) => typeof n === "number")) {
    const alpha = v.a ?? v.alpha ?? 1;
    // Figma writes channels from 0 to 1, other tools from 0 to 255.
    return Math.max(v.r, v.g, v.b) <= 1 ? `color(srgb ${v.r} ${v.g} ${v.b} / ${alpha})` : `rgb(${v.r} ${v.g} ${v.b} / ${alpha})`;
  }
  return type === "color" ? `unknown color object (${Object.keys(v ?? {}).join(", ")})` : null;
}

/** A DTCG color object as a CSS color string. */
function dtcgColorToCss({ colorSpace, components, alpha = 1 }) {
  const space = colorSpace.toLowerCase();
  const c = components.map(String);
  // DTCG gives hsl and hwb percentages as plain numbers from 0 to 100.
  if (space === "hsl" || space === "hwb") return `${space}(${c[0]} ${pctOf(c[1])} ${pctOf(c[2])} / ${alpha})`;
  if (["lab", "lch", "oklab", "oklch"].includes(space)) return `${space}(${c.join(" ")} / ${alpha})`;
  return `color(${space} ${c.join(" ")} / ${alpha})`;
}

function pctOf(v) {
  return v === "none" ? v : `${v}%`;
}

function resolveValue(name, tokens, chain) {
  if (chain.includes(name)) {
    throw new Error(`Token alias loop: ${[...chain, name].join(" -> ")}`);
  }
  if (tokens.own && !tokens.own.has(name)) return tokens.above.get(name);
  const value = tokens.raw.get(name);
  if (value === undefined) return undefined;
  const next = [...chain, name];
  if (tokens.syntax === "css") {
    // The initial value of a custom property is "no value".
    return /^initial$/i.test(value) ? undefined : replaceVars(value, tokens, next);
  }
  return value.replace(/\{([^}]+)\}/g, (match, ref) => {
    const r = resolveValue(ref, tokens, next);
    if (r === undefined) throw new Error(`Token "${name}" points to missing token "${ref}"`);
    return r;
  });
}

/** Fill in var(--name, fallback). A fallback is only read when it is needed. */
function replaceVars(value, tokens, chain) {
  const m = /(?<![\w-])var\(/i.exec(value);
  const end = m ? closing(value, m.index + 3) : -1;
  if (end === -1) return value;
  const inner = value.slice(m.index + 4, end);
  const comma = inner.indexOf(",");
  const ref = (comma === -1 ? inner : inner.slice(0, comma)).trim();
  let filled = resolveValue(ref, tokens, chain);
  if (filled === undefined) {
    if (comma === -1) throw new Error(`"${chain[chain.length - 1]}" uses ${ref}, which is not defined`);
    filled = replaceVars(inner.slice(comma + 1).trim(), tokens, chain);
  }
  return value.slice(0, m.index) + filled + replaceVars(value.slice(end + 1), tokens, chain);
}

/** Turn a simple glob (only * is special) into a RegExp. */
export function globToRegExp(glob) {
  const escaped = glob.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp(`^${escaped}$`);
}

/** Token names that match a glob, in file order. */
export function matchTokens(tokens, glob) {
  const re = globToRegExp(glob);
  return [...tokens.keys()].filter((n) => re.test(n));
}
