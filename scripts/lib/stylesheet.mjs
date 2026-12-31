// Reads the rules of a style sheet: CSS, SCSS, Less and the CSS in styled-components.
// It is not a CSS parser: broken input gives the rules that could be read.

const MAX_SELECTORS = 40;
const MAX_DEPTH = 12;

/**
 * Returns [{ selectors, declarations: [{ name, value, important, start }], start, print }]
 * in source order. Nested selectors are written out in full (`&:hover` in `.a` becomes
 * `.a:hover`). `nested` allows // comments. `from` and `to` limit the part that is read,
 * and `root` is the selector for declarations outside any rule.
 */
export function readCss(text, { from = 0, to = text.length, nested = false, root = "" } = {}) {
  const rules = [];
  const base = { selectors: [root], declarations: [], start: from, print: false };
  rules.push(base);
  const stack = [base];
  let i = from;
  let start = from; // of the statement that is being read
  let parts = []; // comments cut out of the statement
  let partStart = from;

  const statement = (end) => {
    const s = parts.length ? parts.join("") + text.slice(partStart, end) : text.slice(partStart, end);
    return s;
  };
  const next = (at) => {
    start = partStart = at;
    parts = [];
  };
  const declare = (end) => {
    const raw = statement(end);
    const m = /^\s*(@apply|@include|[\w$-]+)\s*(?::\s*|\s+)([^]*)$/.exec(raw);
    if (!m) return;
    const value = m[2].trim();
    const important = /!\s*important$/i.test(value);
    stack.at(-1).declarations.push({
      name: m[1].toLowerCase(),
      value: important ? value.replace(/\s*!\s*important$/i, "") : value,
      important,
      start: firstCode(start, end),
    });
  };
  /** Position of the first character that is neither space nor comment. */
  const firstCode = (at, end) => {
    while (at < end) {
      const c = text.charCodeAt(at);
      if (c <= 32) at++;
      else if (c === 47 && text.charCodeAt(at + 1) === 42) {
        const n = text.indexOf("*/", at + 2);
        at = n === -1 ? end : n + 2;
      } else if (nested && c === 47 && text.charCodeAt(at + 1) === 47) {
        const n = text.indexOf("\n", at);
        at = n === -1 ? end : n;
      } else return at;
    }
    return end;
  };

  while (i < to) {
    const c = text.charCodeAt(i);
    if (c === 47 && text.charCodeAt(i + 1) === 42) {
      parts.push(text.slice(partStart, i));
      const n = text.indexOf("*/", i + 2);
      i = n === -1 || n + 2 > to ? to : n + 2;
      partStart = i;
    } else if (nested && c === 47 && text.charCodeAt(i + 1) === 47 && text.charCodeAt(i - 1) !== 58) {
      parts.push(text.slice(partStart, i));
      const n = text.indexOf("\n", i);
      i = n === -1 || n > to ? to : n;
      partStart = i;
    } else if (c === 34 || c === 39) {
      i++;
      while (i < to) {
        const x = text.charCodeAt(i);
        if (x === c || x === 10) break;
        i += x === 92 ? 2 : 1;
      }
      i = Math.min(i + 1, to);
    } else if ((c === 35 || c === 36 || c === 64) && text.charCodeAt(i + 1) === 123) {
      // #{$x}, ${x} and @{x}: part of a name or value
      let depth = 0;
      i++;
      for (; i < to; i++) {
        const x = text.charCodeAt(i);
        if (x === 123) depth++;
        else if (x === 125 && --depth === 0) break;
      }
      i = Math.min(i + 1, to);
    } else if (c === 59) {
      declare(i);
      next(++i);
    } else if (c === 123) {
      const head = statement(i).trim();
      const parent = stack.at(-1);
      const rule = { selectors: parent.selectors, declarations: [], start: firstCode(start, i), print: parent.print };
      if (head.startsWith("@")) {
        if (/^@media\b[^]*\bprint\b/i.test(head) && !/\bscreen\b/i.test(head)) rule.print = true;
      } else rule.selectors = combine(stack.length > MAX_DEPTH ? [""] : parent.selectors, head);
      rules.push(rule);
      stack.push(rule);
      next(++i);
    } else if (c === 125) {
      declare(i);
      if (stack.length > 1) stack.pop();
      next(++i);
    } else i++;
  }
  declare(to);
  return rules.filter((r) => r.declarations.length);
}

function combine(parents, head) {
  const out = [];
  for (const parent of parents) {
    for (const part of splitList(head)) {
      if (out.length >= MAX_SELECTORS) return out;
      const full = part.includes("&") ? part.replaceAll("&", parent) : parent ? `${parent} ${part}` : part;
      out.push(full.length > 500 ? part.slice(0, 500) : full);
    }
  }
  return out;
}

/** Split a selector list at the commas that are not inside brackets. */
function splitList(head) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i <= head.length; i++) {
    const c = head[i];
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (i === head.length || (c === "," && depth <= 0)) {
      const part = head.slice(start, i).trim().replace(/\s+/g, " ");
      if (part) out.push(part);
      start = i + 1;
      if (out.length >= MAX_SELECTORS) break;
    }
  }
  return out;
}

/** A selector as a list of parts: [{ tag, classes, ids, attributes, states }], ancestors first. */
export function selectorParts(selector) {
  const compounds = selector
    .replace(/\s*[>+~]\s*/g, " ")
    .split(/\s+(?![^([]*[)\]])/)
    .filter(Boolean);
  return compounds.map((c) => {
    const part = { names: [], states: [], ids: 0, classes: 0, tags: 0 };
    for (const m of c.matchAll(/::?[\w-]+(\([^]*?\))?|\[[^\]]*\]|[.#%]?[\w-]+|\*/g)) {
      const s = m[0];
      if (s.startsWith(":")) {
        part.states.push(s);
        if (s.startsWith("::")) part.tags++;
        else if (!/^:(where|not|is|has)\b/.test(s)) part.classes++;
        else if (!s.startsWith(":where")) part.classes++;
      } else if (s !== "*") {
        part.names.push(s);
        if (s[0] === "#") part.ids++;
        else if (s[0] === "." || s[0] === "[" || s[0] === "%") part.classes++;
        else part.tags++;
      }
    }
    return part;
  });
}

/** Specificity as one number that can be compared. */
export const specificity = (parts) => parts.reduce((n, p) => n + p.ids * 1e6 + p.classes * 1e3 + p.tags, 0);
