// Reads the brackets, comments and strings of Swift, Kotlin and Dart, and on top of
// that calls such as `Button(action: x) { ... } label: { ... }` with the modifiers
// that follow them. Like markup.mjs it never throws and reads each character once.

import { blank, lineFinder } from "./markup.mjs";

const isSpace = (c) => c === 32 || (c >= 9 && c <= 13);
const isWord = (c) => (c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c >= 48 && c <= 57) || c === 95 || c >= 128;

/**
 * Returns { text, code, clean, close(i), open(i), around(i), lineAt }.
 * `code` is the text with comments and string contents blanked, `clean` with comments
 * blanked. close(i) and open(i) give the partner of a bracket, or -1. around(i) gives
 * the innermost open bracket around a position, or -1.
 */
export function readBlocks(text, lang) {
  const comments = [];
  const strings = [];
  const partner = new Map();
  const opens = []; // positions of open brackets, ascending
  const parents = new Map();
  const stack = [];
  const quotes = []; // strings that are interrupted by an interpolation: { quote, depth }
  const n = text.length;
  const interpolation = lang === "swift" ? "\\(" : "${";
  let i = 0;

  function readString(quote, from) {
    i = from;
    let chunk = i;
    while (i < n) {
      const c = text.charCodeAt(i);
      if (c === 10 && quote.length === 1) break;
      if (c === quote.charCodeAt(0) && text.startsWith(quote, i)) {
        if (i > chunk) strings.push({ start: chunk, end: i });
        i += quote.length;
        return;
      }
      if (c === interpolation.charCodeAt(0) && text.charCodeAt(i + 1) === interpolation.charCodeAt(1)) {
        if (i > chunk) strings.push({ start: chunk, end: i });
        quotes.push({ quote, depth: stack.length });
        i++; // the bracket itself is read as code
        return;
      }
      i += c === 92 ? 2 : 1;
    }
    if (i > n) i = n;
    if (i > chunk) strings.push({ start: chunk, end: i });
  }

  function comment(start, end) {
    comments.push({ start, end });
    i = end;
  }

  while (i < n) {
    const c = text.charCodeAt(i);
    if (c === 47 && text.charCodeAt(i + 1) === 47) {
      const e = text.indexOf("\n", i);
      comment(i, e === -1 ? n : e);
    } else if (c === 47 && text.charCodeAt(i + 1) === 42) {
      let depth = 1;
      let e = i + 2;
      while (e < n && depth > 0) {
        const x = text.charCodeAt(e);
        if (x === 42 && text.charCodeAt(e + 1) === 47) {
          depth--;
          e += 2;
        } else if (x === 47 && text.charCodeAt(e + 1) === 42) {
          depth++;
          e += 2;
        } else e++;
      }
      comment(i, Math.min(e, n));
    } else if (c === 35 && lang === "swift" && /^#(?:if|else|elseif|endif)\b/.test(text.slice(i, i + 9))) {
      const e = text.indexOf("\n", i); // a compiler condition can stand inside a chain of modifiers
      comment(i, e === -1 ? n : e);
    } else if (c === 34 || (c === 39 && lang === "dart")) {
      const q = text[i];
      const raw = lang === "dart" && text.charCodeAt(i - 1) === 114 && !isWord(text.charCodeAt(i - 2));
      if (raw && !text.startsWith(q.repeat(3), i)) {
        const e = text.indexOf(q, i + 1);
        const stop = e === -1 ? n : e;
        if (stop > i + 1) strings.push({ start: i + 1, end: stop });
        i = Math.min(stop + 1, n);
      } else if (text.startsWith(q.repeat(3), i)) readString(q.repeat(3), i + 3);
      else readString(q, i + 1);
    } else if (c === 39 && lang === "kotlin") {
      const m = /^'(?:\\u[0-9a-fA-F]{4}|\\.|[^'\\\n])'/.exec(text.slice(i, i + 9));
      if (m) strings.push({ start: i + 1, end: i + m[0].length - 1 });
      i += m ? m[0].length : 1;
    } else if (c === 40 || c === 91 || c === 123) {
      parents.set(i, stack.length ? stack[stack.length - 1] : -1);
      opens.push(i);
      stack.push(i);
      i++;
    } else if (c === 41 || c === 93 || c === 125) {
      const open = c === 41 ? 40 : c === 93 ? 91 : 123;
      const q = quotes.length ? quotes[quotes.length - 1] : null;
      // A bracket that was never closed does not swallow the rest of the file.
      let at = stack.length - 1;
      const floor = q ? q.depth : 0;
      const limit = Math.max(floor, at - 50);
      while (at >= limit && text.charCodeAt(stack[at]) !== open) at--;
      if (at >= limit && at >= 0) {
        partner.set(stack[at], i);
        partner.set(i, stack[at]);
        stack.length = at;
      }
      i++;
      if (q && stack.length <= q.depth) {
        quotes.pop();
        readString(q.quote, i);
      }
    } else i++;
  }

  const doc = { text, close: (at) => partner.get(at) ?? -1, open: (at) => partner.get(at) ?? -1, lineAt: lineFinder(text) };
  let code;
  let clean;
  Object.defineProperty(doc, "code", { get: () => (code ??= blank(text, [...comments, ...strings])) });
  Object.defineProperty(doc, "clean", { get: () => (clean ??= blank(text, comments)) });
  doc.around = (at) => {
    let low = 0;
    let high = opens.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (opens[mid] < at) low = mid + 1;
      else high = mid;
    }
    let open = low ? opens[low - 1] : -1;
    for (let steps = 0; open !== -1 && steps < 500; steps++) {
      const end = partner.get(open);
      if (end === undefined || end >= at) return open;
      open = parents.get(open);
    }
    return -1;
  };
  return doc;
}

const skipSpace = (code, i) => {
  while (i < code.length && isSpace(code.charCodeAt(i))) i++;
  return i;
};
const skipSpaceBack = (code, i) => {
  while (i > 0 && isSpace(code.charCodeAt(i - 1))) i--;
  return i;
};
const wordEnd = (code, i) => {
  while (i < code.length && isWord(code.charCodeAt(i))) i++;
  return i;
};
const wordStart = (code, i) => {
  while (i > 0 && isWord(code.charCodeAt(i - 1))) i--;
  return i;
};

/** Split what is between two brackets at the commas: [{ name, start, end }], `name: value` or `name = value`. */
function splitArguments(doc, open) {
  const close = doc.close(open);
  const out = [];
  if (close === -1) return out;
  const { code } = doc;
  const add = (start, end) => {
    const s = skipSpace(code, start);
    const e = skipSpaceBack(code, end);
    if (e <= s) return;
    const w = wordEnd(code, s);
    const sep = skipSpace(code, w);
    const c = code.charCodeAt(sep);
    const named = w > s && (c === 58 || (c === 61 && code.charCodeAt(sep + 1) !== 61));
    out.push(named ? { name: code.slice(s, w), start: skipSpace(code, sep + 1), end: e } : { name: "", start: s, end: e });
  };
  let start = open + 1;
  let i = start;
  while (i < close) {
    const c = code.charCodeAt(i);
    if (c === 40 || c === 91 || c === 123) {
      const e = doc.close(i);
      i = e === -1 ? i + 1 : e + 1;
    } else {
      if (c === 44) {
        add(start, i);
        start = i + 1;
      }
      i++;
    }
  }
  add(start, close);
  return out;
}

/** Arguments and trailing blocks from the end of a name. */
function readTail(doc, nameEnd) {
  const { code } = doc;
  let end = nameEnd;
  let args = [];
  let argsStart = -1;
  let i = nameEnd;
  if (code.charCodeAt(i) === 60) {
    // Type arguments: Foo<Bar>(...)
    const m = /^<[\w\s,.?<>]{1,80}>(?=\()/.exec(code.slice(i, i + 90));
    if (m) i += m[0].length;
  }
  i = skipSpace(code, i);
  if (code.charCodeAt(i) === 40 && doc.close(i) !== -1) {
    argsStart = i;
    args = splitArguments(doc, i);
    end = doc.close(i) + 1;
  }
  const blocks = [];
  for (;;) {
    i = skipSpace(code, end);
    let name = "";
    if (blocks.length) {
      const w = wordEnd(code, i);
      const colon = skipSpace(code, w);
      if (w === i || code.charCodeAt(colon) !== 58) break;
      name = code.slice(i, w);
      i = skipSpace(code, colon + 1);
    }
    if (code.charCodeAt(i) !== 123 || doc.close(i) === -1) break;
    blocks.push({ name, start: i + 1, end: doc.close(i) });
    end = doc.close(i) + 1;
  }
  return { args, argsStart, blocks, end };
}

/** The call whose name starts at `start`: { name, start, args, argsStart, blocks, end }. */
export function callAt(doc, start) {
  let e = wordEnd(doc.code, start);
  while (doc.code.charCodeAt(e) === 46 && wordEnd(doc.code, e + 1) > e + 1) e = wordEnd(doc.code, e + 1);
  return { name: doc.code.slice(start, e), start, ...readTail(doc, e) };
}

/** The modifiers from `i` on: `.padding(4).onTap { }` gives [{ name, start, args, blocks, end }]. */
export function chainAt(doc, i) {
  const { code } = doc;
  const out = [];
  for (;;) {
    let s = skipSpace(code, i);
    if (code.charCodeAt(s) === 63) s++; // ?.
    if (code.charCodeAt(s) !== 46) return out;
    const w = wordEnd(code, s + 1);
    if (w === s + 1) return out;
    const tail = readTail(doc, w);
    out.push({ name: code.slice(s + 1, w), start: s, ...tail });
    i = tail.end;
  }
}

/** The view or value that the modifier at `dot` belongs to: { name, start, end, chain }. */
export function viewAt(doc, dot) {
  const { code } = doc;
  let i = dot;
  let start = dot;
  let nameEnd = dot;
  for (;;) {
    i = skipSpaceBack(code, i);
    let hadTail = false;
    for (;;) {
      const c = code.charCodeAt(i - 1);
      if (c !== 41 && c !== 125) break;
      if (c === 125 && hadTail === "arguments") break;
      const open = doc.open(i - 1);
      if (open === -1) break;
      hadTail = c === 41 ? "arguments" : "block";
      i = skipSpaceBack(code, open);
      if (hadTail === "arguments") break;
      if (code.charCodeAt(i - 1) === 58) {
        // } label: {
        const w = wordStart(code, skipSpaceBack(code, i - 1));
        const before = skipSpaceBack(code, w);
        if (code.charCodeAt(before - 1) === 125) i = before;
        else break;
      }
    }
    const s = wordStart(code, i);
    if (s === i) break;
    start = s;
    nameEnd = i;
    const before = skipSpaceBack(code, s);
    if (code.charCodeAt(before - 1) !== 46) break;
    i = before - 1;
    if (code.charCodeAt(i - 1) === 63) i--;
    start = before - 1;
  }
  if (start === dot) return { name: "", start: dot, end: dot, chain: chainAt(doc, dot) };
  if (code.charCodeAt(start) === 46) start++;
  // Keep plain members in the name: Color.black, theme.colors.primary.
  let e = wordEnd(code, start);
  while (code.charCodeAt(e) === 46 && wordEnd(code, e + 1) > e + 1 && !/[({]/.test(code[skipSpace(code, wordEnd(code, e + 1))] ?? "")) e = wordEnd(code, e + 1);
  if (e > dot) e = Math.max(nameEnd, wordEnd(code, start));
  const tail = readTail(doc, e);
  return { name: code.slice(start, e), start, args: tail.args, blocks: tail.blocks, end: tail.end, chain: chainAt(doc, tail.end) };
}

/** The call that owns an open bracket: Name( ... ) or Name(...) { ... }. Null for a plain block. */
export function ownerOf(doc, open) {
  const { code } = doc;
  let i = skipSpaceBack(code, open);
  if (code.charCodeAt(open) === 123) {
    for (let steps = 0; steps < 20; steps++) {
      if (code.charCodeAt(i - 1) === 58) {
        // label: { ... } after another block, or an argument `icon: { ... }`
        const w = wordStart(code, skipSpaceBack(code, i - 1));
        const before = skipSpaceBack(code, w);
        if (code.charCodeAt(before - 1) !== 125) return null;
        const o = doc.open(before - 1);
        if (o === -1) return null;
        i = skipSpaceBack(code, o);
        continue;
      }
      break;
    }
    if (code.charCodeAt(i - 1) === 41) {
      const o = doc.open(i - 1);
      if (o === -1) return null;
      i = skipSpaceBack(code, o);
    }
  }
  const s = wordStart(code, i);
  if (s === i) return null;
  let start = s;
  while (code.charCodeAt(start - 1) === 46 && wordStart(code, start - 1) < start - 1) start = wordStart(code, start - 1);
  const beforeName = skipSpaceBack(code, start);
  const keyword = code.slice(wordStart(code, beforeName), beforeName);
  return { name: code.slice(start, i), start, keyword };
}
