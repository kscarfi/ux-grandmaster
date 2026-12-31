// A small reader for the tags in UI source code: HTML, Vue, Svelte, Astro, Angular
// templates and JSX/TSX. It understands quotes, nested braces, template literals,
// comments and generics well enough to say where each tag starts and ends, what its
// attributes are, and which of them have a value that only exists at run time.
//
// It never throws and reads each character a fixed number of times. It is not a
// validator: broken input gives the tags that could be read.

const CODE = 0;
const CHILDREN = 1;
const TAG = 2;
const TEMPLATE = 3;
const QUOTED = 4;

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
// An open tag in the same group closes the one before it (<li>One<li>Two).
const AUTO_CLOSE = { li: "li", option: "option", tr: "tr", td: "cell", th: "cell", dt: "term", dd: "term" };
// Words after which a value starts, so "<" opens a tag and "/" opens a regular expression.
const BEFORE_VALUE = new Set(["return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await", "default"]);
const CODE_STOP = /["'`/<{}]/g;
const EVENT = /^on(?:[A-Z]\w*|click|dblclick|change|input|submit|focus|blur|key\w+|mouse\w+|pointer\w+|touch\w+|load|error)$/;
const ATTRIBUTE_NAMES = {
  classname: "class",
  htmlfor: "for",
  arialabel: "aria-label",
  arialabelledby: "aria-labelledby",
};

const SPACE = 1;
const WORD = 2;
const CLASS = new Uint8Array(128);
for (const c of " \t\n\r\f\v") CLASS[c.charCodeAt(0)] = SPACE;
for (const c of "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_$") CLASS[c.charCodeAt(0)] = WORD;
const isSpace = (c) => c < 128 && CLASS[c] === SPACE;
const isWord = (c) => c >= 128 || CLASS[c] === WORD;
const isLetter = (c) => (c >= 97 && c <= 122) || (c >= 65 && c <= 90) || c === 95 || c === 36;

/**
 * Read `text`. `syntax` is "html" (also Angular templates), "vue", "svelte", "astro",
 * "jsx" (JavaScript or TypeScript with tags) or "ts" (without tags). `from` and `to`
 * limit the part that is read; all positions stay positions in `text`.
 *
 * Returns:
 *   tags       in the order of the source: { name, start, openEnd, contentStart, contentEnd,
 *              end, selfClosing, attrs, parent, owner, within, kids }. `parent` is the element
 *              around it, `within` the expression around it, `owner` the tag in whose attribute
 *              it stands. `kids` holds the text, tags and expressions between the open and the
 *              close tag.
 *              attrs: { key, name, kind: "static" | "dynamic" | "spread", value, expr, event,
 *              modifiers, start, end }. `key` is the plain lower-case name (alt for :alt,
 *              click for onClick, @click and (click)). `value` is a string, true (no value)
 *              or null (undefined, null); it is only set when the source says it.
 *   exprs      the expressions between tags: { start, end, tags, tag }
 *   comments, strings, templates, styles, blocks (Svelte): ranges { start, end }
 *   clean      the text with comments blanked, same length and lines
 *   code       the same with strings, plain attributes and text between tags blanked as well
 *   lineAt(i)  line number of a position
 */
export function readMarkup(text, syntax = "html", { from = 0, to = text.length } = {}) {
  const jsx = syntax === "jsx" || syntax === "ts";
  const braces = syntax === "jsx" || syntax === "svelte" || syntax === "astro";
  const tagsInCode = syntax === "jsx" || syntax === "astro";
  const mustaches = syntax === "html" || syntax === "vue";

  const tags = [];
  const comments = [];
  const strings = [];
  const templates = [];
  const styles = [];
  const blocks = [];
  const exprs = [];
  const plain = []; // text between tags and values of plain attributes

  let i = from;
  let end = to;
  let noMustache = false;
  const closeAt = new Map(); // where the next </textarea> and </title> stand
  let noRegexBefore = -1;
  const stack = [];

  // ---------------------------------------------------------------- code

  function codeFrame(until, { kid = null, parent = null, owner = null, script = false, start = i, outerEnd = -1, done = null } = {}) {
    return { type: CODE, until, depth: 0, value: -1, paused: false, start, done, kid, parent, owner, script, outerEnd };
  }

  /** Code between brackets or in a script: only a few characters can start something else. */
  function stepCode(f) {
    if (f.paused) {
      f.paused = false;
      f.value = i; // the template literal or the tag that ended here
    }
    while (i < end) {
      CODE_STOP.lastIndex = i;
      if (!CODE_STOP.test(text) || CODE_STOP.lastIndex > end) {
        i = end;
        break;
      }
      i = CODE_STOP.lastIndex - 1;
      const c = text.charCodeAt(i);
      if (c === 123) {
        f.depth++;
        i++;
      } else if (c === 125) {
        if (f.depth === 0 && f.until === "}") break;
        if (f.depth > 0) f.depth--;
        i++;
      } else if (c === 34 || c === 39) {
        readString(c, f);
        f.value = i;
      } else if (c === 96) {
        stack.push({ type: TEMPLATE, start: i, chunk: i + 1, code: f });
        i++;
        f.paused = true;
        return;
      } else if (c === 47) {
        const next = text.charCodeAt(i + 1);
        if (next === 47) lineComment();
        else if (next === 42) blockComment();
        else if (!followsValue(f) && readRegex()) f.value = i;
        else i++;
      } else if (tagsInCode && !f.script && !followsValue(f) && opensTag()) {
        f.paused = true;
        openTag(f);
        return;
      } else i++;
    }
    closeCode(f);
  }

  /** Does a value stand before this position? Then "<" compares and "/" divides. */
  function followsValue(f) {
    let n = i;
    let comment = comments.length - 1;
    for (;;) {
      while (n > f.start && isSpace(text.charCodeAt(n - 1))) n--;
      if (n === f.value) return true;
      if (n <= f.start) return false;
      if (comment >= 0 && comments[comment].end === n) {
        n = comments[comment--].start;
        continue;
      }
      const c = text.charCodeAt(n - 1);
      if (c === 33) n--; // the TypeScript non-null mark
      else if ((c === 43 || c === 45) && text.charCodeAt(n - 2) === c) n -= 2;
      else if (c === 41 || c === 93) return true;
      else if (!isWord(c)) return false;
      else {
        let s = n - 1;
        while (s > f.start && isWord(text.charCodeAt(s - 1))) s--;
        return n - s > 10 || text.charCodeAt(s - 1) === 46 || !BEFORE_VALUE.has(text.slice(s, n));
      }
    }
  }

  function closeCode(f) {
    stack.pop();
    if (f.done) f.done(f.start, i);
    if (f.until === "}" && i < end) i++;
    if (f.outerEnd >= 0) end = f.outerEnd;
  }

  function readString(quote, f) {
    const start = ++i;
    while (i < end) {
      const c = text.charCodeAt(i);
      if (c === quote || c === 10) break;
      i += c === 92 ? 2 : 1;
    }
    if (i > end) i = end;
    if (i > start) strings.push({ start, end: i, inAttribute: f.owner !== null });
    if (text.charCodeAt(i) === quote && i < end) i++;
  }

  function lineComment() {
    const start = i;
    const n = text.indexOf("\n", i);
    i = n === -1 || n > end ? end : n;
    comments.push({ start, end: i });
  }

  function blockComment(close = "*/") {
    const start = i;
    const n = text.indexOf(close, i + 2);
    i = n === -1 || n + close.length > end ? end : n + close.length;
    comments.push({ start, end: i });
  }

  function readRegex() {
    if (i < noRegexBefore) return false;
    let inClass = false;
    let n = i + 1;
    for (; n < end; n++) {
      const c = text.charCodeAt(n);
      if (c === 10) break;
      if (c === 92) n++;
      else if (c === 91) inClass = true;
      else if (c === 93) inClass = false;
      else if (c === 47 && !inClass) {
        strings.push({ start: i + 1, end: n, inAttribute: false });
        i = n + 1;
        while (i < end && isWord(text.charCodeAt(i))) i++;
        return true;
      }
    }
    noRegexBefore = n;
    return false;
  }

  function stepTemplate(f) {
    while (i < end) {
      const c = text.charCodeAt(i);
      if (c === 92) {
        i += 2;
        continue;
      }
      if (c === 96 || (c === 36 && text.charCodeAt(i + 1) === 123)) break;
      i++;
    }
    if (i > end) i = end;
    const { code } = f;
    if (i > f.chunk) strings.push({ start: f.chunk, end: i, inAttribute: code.owner !== null });
    if (i < end && text.charCodeAt(i) === 36) {
      i += 2;
      stack.push(codeFrame("}", { kid: code.kid, parent: code.parent, owner: code.owner, script: code.script, done: () => (f.chunk = i + 1) }));
      return;
    }
    if (i < end) i++;
    stack.pop();
    templates.push({ start: f.start, end: i, inAttribute: code.owner !== null });
  }

  // ---------------------------------------------------------------- tags

  /** In code: does this "<" open a tag, or is it a comparison or a type parameter? */
  function opensTag() {
    const c = text.charCodeAt(i + 1);
    if (c === 62) return true; // <>
    if (!isLetter(c)) return false;
    if (c < 65 || c > 90) return !GENERIC_CONST.test(text.slice(i, i + 8));
    return !GENERIC.test(text.slice(i, i + 80));
  }

  function openTag(f) {
    const start = i++;
    const s = i;
    while (i < end) {
      const c = text.charCodeAt(i);
      if (isWord(c) || c === 46 || c === 45 || c === 58) i++;
      else break;
    }
    const tag = {
      name: text.slice(s, i),
      start,
      openEnd: end,
      contentStart: end,
      contentEnd: end,
      end,
      selfClosing: false,
      attrs: [],
      parent: null,
      owner: null,
      kids: [],
      within: null,
    };
    if (f.type === CHILDREN) {
      tag.parent = f.tag;
      if (f.tag) f.tag.kids.push({ type: "tag", tag, start });
    } else if (f.kid) {
      tag.parent = f.parent;
      tag.within = f.kid;
      f.kid.tags.push(tag);
    } else tag.owner = f.owner;
    tags.push(tag);
    if (jsx && text.charCodeAt(i) === 60) skipTypeArguments();
    stack.push({ type: TAG, tag });
  }

  function skipTypeArguments() {
    let depth = 0;
    while (i < end) {
      const c = text.charCodeAt(i++);
      if (c === 60) depth++;
      else if (c === 62 && text.charCodeAt(i - 2) !== 61 && --depth === 0) return;
    }
  }

  function stepTag(f) {
    const { tag } = f;
    while (i < end) {
      const c = text.charCodeAt(i);
      if (isSpace(c)) {
        i++;
        continue;
      }
      if (c === 62) {
        i++;
        finishOpenTag(tag, false);
        return;
      }
      if (c === 47) {
        const next = text.charCodeAt(i + 1);
        if (next === 62) {
          i += 2;
          if (i > end) i = end;
          finishOpenTag(tag, true);
          return;
        }
        if (braces && next === 42) blockComment();
        else if (braces && next === 47) lineComment();
        else i++;
        continue;
      }
      if (c === 60) {
        finishOpenTag(tag, false);
        return;
      }
      if (c === 123 && braces) {
        const at = i++;
        stack.push(codeFrame("}", { owner: tag, done: (s, e) => braceAttribute(tag, at, s, e) }));
        return;
      }
      if (c === 34 || c === 39 || c === 61 || c === 96) {
        i++;
        continue;
      }
      if (readAttribute(tag)) return;
    }
    finishOpenTag(tag, false);
  }

  /** {...props}, Svelte's {alt} and {@attach x}, or a JSX comment. */
  function braceAttribute(tag, start, s, e) {
    const expr = text.slice(s, e).trim();
    const close = Math.min(e + 1, end);
    if (/^[A-Za-z_$][\w$]*$/.test(expr)) push(tag, { name: expr, kind: "dynamic", expr, start, end: close });
    else if (expr && !/^(\/\*|\/\/)/.test(expr)) push(tag, { name: "", kind: "spread", expr, start, end: close });
  }

  /** Read one attribute. Returns true when its value needs another frame. */
  function readAttribute(tag) {
    const start = i;
    while (i < end) {
      const c = text.charCodeAt(i);
      if (isSpace(c) || c === 61 || c === 62 || c === 60 || c === 34 || c === 39) break;
      if (c === 47 && text.charCodeAt(i + 1) === 62) break;
      if (c === 123 && braces) break;
      i++;
    }
    const name = text.slice(start, i);
    const afterName = i;
    while (i < end && isSpace(text.charCodeAt(i))) i++;
    if (text.charCodeAt(i) !== 61 || i >= end) {
      i = afterName;
      push(tag, { name, kind: "static", value: true, start, end: i });
      return false;
    }
    i++;
    while (i < end && isSpace(text.charCodeAt(i))) i++;
    if (i >= end) {
      push(tag, { name, kind: "static", value: "", start, end: i });
      return false;
    }
    const c = text.charCodeAt(i);
    if (c === 34 || c === 39) {
      if (syntax === "svelte") {
        stack.push({ type: QUOTED, quote: c, tag, name, start, chunk: ++i, from: i, dynamic: false });
        return true;
      }
      const s = i + 1;
      const n = text.indexOf(c === 34 ? '"' : "'", s);
      const e = n === -1 || n > end ? end : n;
      i = Math.min(e + 1, end);
      quoted(tag, name, start, s, e, false);
      return false;
    }
    if (c === 123 && braces) {
      i++;
      stack.push(codeFrame("}", { owner: tag, done: (s, e) => push(tag, { name, kind: "dynamic", expr: text.slice(s, e).trim(), start, end: Math.min(e + 1, end), exprStart: s }) }));
      return true;
    }
    if (c === 96 && syntax === "astro") {
      const code = codeFrame(null, { owner: tag });
      const s = i++;
      push(tag, { name, kind: "dynamic", expr: "", start, end: i, exprStart: s });
      stack.push({ type: TEMPLATE, start: s, chunk: i, code });
      return true;
    }
    const s = i;
    while (i < end) {
      const x = text.charCodeAt(i);
      if (isSpace(x) || x === 62 || x === 60) break;
      i++;
    }
    if (i > s + 1 && text.charCodeAt(i) === 62 && text.charCodeAt(i - 1) === 47) i--;
    quoted(tag, name, start, s, i, false);
    return false;
  }

  function stepQuoted(f) {
    while (i < end) {
      const c = text.charCodeAt(i);
      if (c === f.quote) break;
      if (c === 123) {
        if (i > f.chunk) plain.push({ start: f.chunk, end: i });
        f.dynamic = true;
        i++;
        stack.push(codeFrame("}", { owner: f.tag, done: () => (f.chunk = i + 1) }));
        return;
      }
      i++;
    }
    stack.pop();
    const e = i;
    if (i < end) i++;
    if (f.dynamic) {
      if (e > f.chunk) plain.push({ start: f.chunk, end: e });
      push(f.tag, { name: f.name, kind: "dynamic", expr: text.slice(f.from, e), quoted: true, start: f.start, end: i, exprStart: f.from });
    } else quoted(f.tag, f.name, f.start, f.from, e, true);
  }

  /** An attribute with a value between quotes. In Vue and Angular it can still be an expression. */
  function quoted(tag, name, start, s, e) {
    const value = text.slice(s, e);
    if (!jsx && isBinding(name)) push(tag, { name, kind: "dynamic", expr: value.trim(), start, end: i, exprStart: s });
    else if (!jsx && isEvent(name)) push(tag, { name, kind: "dynamic", expr: value, start, end: i, exprStart: s });
    else {
      if (e > s) plain.push({ start: s, end: e });
      if (mustaches && value.includes("{{")) push(tag, { name, kind: "dynamic", expr: value, quoted: true, start, end: i, exprStart: s });
      else push(tag, { name, kind: "static", value, start, end: i, exprStart: s });
    }
  }

  function push(tag, a) {
    const { key, event, modifiers, spread } = cachedName(a.name, a.kind === "dynamic");
    const attr = { key, name: a.name, kind: spread ? "spread" : a.kind, value: undefined, expr: "", event, modifiers, exprStart: a.exprStart ?? a.start, start: a.start, end: a.end };
    if (a.kind === "static") attr.value = a.value;
    else {
      attr.expr = a.expr;
      const known = a.quoted || event || spread ? undefined : literal(a.expr);
      if (known !== undefined) {
        attr.kind = "static";
        attr.value = known;
      }
    }
    tag.attrs.push(attr);
  }

  function finishOpenTag(tag, selfClosing) {
    stack.pop();
    tag.openEnd = tag.contentStart = tag.contentEnd = i;
    tag.selfClosing = selfClosing;
    const lower = tag.name.toLowerCase();
    if (selfClosing || (VOID.has(lower) && (!jsx || lower === tag.name))) {
      tag.end = i;
      return;
    }
    tag.contentEnd = end;
    if (!jsx && (lower === "script" || lower === "style")) {
      rawElement(tag, lower);
      return;
    }
    const below = stack.at(-1);
    const nested = below?.type === CHILDREN;
    if (!jsx && nested && AUTO_CLOSE[lower] && below.tag && AUTO_CLOSE[below.tag.name.toLowerCase()] === AUTO_CLOSE[lower]) {
      // The new tag was read as a child of the one it closes: move it up.
      stack.pop();
      below.open.set(below.tag.name, below.open.get(below.tag.name) - 1);
      below.tag.contentEnd = below.tag.end = tag.start;
      below.tag.kids.pop();
      tag.parent = below.tag.parent;
      if (tag.parent) tag.parent.kids.push({ type: "tag", tag, start: tag.start });
    }
    const top = stack.at(-1);
    const open = top?.type === CHILDREN ? top.open : new Map();
    open.set(tag.name, (open.get(tag.name) ?? 0) + 1);
    stack.push({ type: CHILDREN, tag, open, raw: jsx ? "" : rawClose(tag.name) });
  }

  /** <textarea> and <title> hold text: a tag in them is only shown. Gives their closing tag, or "". */
  function rawClose(name) {
    if (name !== "textarea" && name !== "title") return "";
    const close = `</${name}`;
    if (!(closeAt.get(name) >= i)) {
      const n = text.indexOf(close, i);
      closeAt.set(name, n === -1 ? Infinity : n);
    }
    return closeAt.get(name) < end ? close : "";
  }

  function rawElement(tag, name) {
    const close = name === "script" ? CLOSE_SCRIPT : CLOSE_STYLE;
    close.lastIndex = i;
    const m = close.exec(text);
    const contentEnd = m && m.index <= end ? m.index : end;
    const after = m && m.index < end ? Math.min(m.index + m[0].length, end) : end;
    tag.contentEnd = contentEnd;
    tag.end = after;
    if (name === "style") {
      const lang = tag.attrs.find((a) => a.key === "lang")?.value;
      if (contentEnd > i) {
        styles.push({ start: i, end: contentEnd, lang: typeof lang === "string" ? lang : "css" });
        plain.push({ start: i, end: contentEnd });
      }
      i = after;
      return;
    }
    const type = tag.attrs.find((a) => a.key === "type")?.value;
    if (typeof type === "string" && type && !/javascript|module|babel|jsx|typescript/i.test(type)) {
      if (contentEnd > i) plain.push({ start: i, end: contentEnd });
      i = after;
      return;
    }
    stack.push(codeFrame(null, { script: true, outerEnd: end, done: () => (i = after) }));
    end = contentEnd;
  }

  // ---------------------------------------------------------------- between tags

  function stepChildren(f) {
    const { tag } = f;
    const start = i;
    while (i < end) {
      const c = text.charCodeAt(i);
      if (c === 60) {
        const next = text.charCodeAt(i + 1);
        if (f.raw && !text.startsWith(f.raw, i)) {
          i++;
          continue;
        }
        if (next === 33) {
          endText(tag, start);
          if (text.startsWith("<!--", i)) blockComment("-->");
          else {
            const n = text.indexOf(">", i);
            i = n === -1 || n >= end ? end : n + 1;
          }
          return;
        }
        if (next === 47) {
          endText(tag, start);
          closeTag();
          return;
        }
        if (isLetter(next) || (next === 62 && tagsInCode)) {
          endText(tag, start);
          openTag(f);
          return;
        }
      } else if (c === 123) {
        if (mustaches && !noMustache && text.charCodeAt(i + 1) === 123) {
          const n = text.indexOf("}}", i + 2);
          if (n === -1 || n + 2 > end) noMustache = true;
          else {
            endText(tag, start);
            const kid = { type: "expr", start: i + 2, end: n, tags: [], tag };
            exprs.push(kid);
            if (tag) tag.kids.push(kid);
            i = n + 2;
            return;
          }
        } else if (braces) {
          endText(tag, start);
          openExpression(tag);
          return;
        }
      }
      i++;
    }
    endText(tag, start);
    while (stack.at(-1)?.type === CHILDREN) stack.pop();
  }

  function endText(tag, start) {
    if (i <= start) return;
    plain.push({ start, end: i });
    if (tag) tag.kids.push({ type: "text", start, end: i });
  }

  function openExpression(tag) {
    const at = i++;
    if (syntax === "svelte") {
      const m = SVELTE_BLOCK.exec(text.slice(i, i + 24));
      if (m) {
        i += m[0].length;
        const block = { kind: m[0], start: at, end: at, tag, exprStart: i, exprEnd: i };
        blocks.push(block);
        const kid = { type: "expr", start: i, end: i, tags: [], tag };
        if (/^@(html|render)/.test(m[0])) {
          exprs.push(kid);
          if (tag) tag.kids.push(kid);
        }
        stack.push(codeFrame("}", { done: (s, e) => ((block.exprEnd = kid.end = e), (block.end = Math.min(e + 1, end))) }));
        return;
      }
    }
    const kid = { type: "expr", start: i, end: i, tags: [], tag };
    exprs.push(kid);
    if (tag) tag.kids.push(kid);
    stack.push(codeFrame("}", { kid, parent: tag, done: (s, e) => (kid.end = e) }));
  }

  function closeTag() {
    const start = i;
    i += 2;
    const s = i;
    while (i < end) {
      const c = text.charCodeAt(i);
      if (isWord(c) || c === 46 || c === 45 || c === 58) i++;
      else break;
    }
    const name = text.slice(s, i);
    while (i < end && text.charCodeAt(i) !== 62 && text.charCodeAt(i) !== 60) i++;
    if (i < end && text.charCodeAt(i) === 62) i++;
    const top = stack.at(-1);
    if (!top.open.get(name)) return; // a stray closing tag
    for (;;) {
      const f = stack.pop();
      f.open.set(f.tag.name, f.open.get(f.tag.name) - 1);
      f.tag.contentEnd = start;
      f.tag.end = f.tag.name === name ? i : start;
      if (f.tag.name === name) return;
    }
  }

  // ---------------------------------------------------------------- run

  const root = () => stack.push({ type: CHILDREN, tag: null, open: new Map() });
  if (jsx) stack.push(codeFrame(null));
  else {
    root();
    const front = syntax === "astro" && /^\s*---[^\n]*(\n|$)/.exec(text.slice(from, Math.min(to, from + 200)));
    if (front) {
      i += front[0].length;
      const n = text.indexOf("\n---", i - 1);
      const stop = n === -1 || n > end ? end : n;
      stack.push(codeFrame(null, { script: true, outerEnd: end, start: i, done: () => (i = Math.min(stop + 4, to)) }));
      end = Math.max(stop, i);
    }
  }
  while (stack.length) {
    const f = stack[stack.length - 1];
    if (f.type === CODE) stepCode(f);
    else if (f.type === CHILDREN) stepChildren(f);
    else if (f.type === TAG) stepTag(f);
    else if (f.type === TEMPLATE) stepTemplate(f);
    else stepQuoted(f);
  }

  let lineAt;
  let clean;
  let code;
  return {
    text,
    syntax,
    from,
    to,
    tags,
    comments,
    strings,
    templates,
    styles,
    blocks,
    exprs,
    lineAt: (n) => (lineAt ??= lineFinder(text))(n),
    get clean() {
      return (clean ??= blank(text, comments));
    },
    get code() {
      return (code ??= blank(text, [...comments, ...strings, ...plain]));
    },
  };
}

const GENERIC_CONST = /^<const\s/;
// <T,>  <T extends X>  <K, V>  and a type such as <T>(x: T) => T
const GENERIC = /^<\s*[A-Z][\w$]*(?:\s*,|\s+extends\s|\s*=\s*[A-Za-z{[(]|(?<=^<(?:[A-Z]|T[A-Z]\w*))>\s*\()/;
const CLOSE_SCRIPT = /<\/script\b[^>]*>?/gi;
const CLOSE_STYLE = /<\/style\b[^>]*>?/gi;
const SVELTE_BLOCK = /^(?:#(?:if|each|await|key|snippet)|:(?:else|then|catch)|\/(?:if|each|await|key|snippet)|@(?:html|render|const|debug|attach))\b/;

function isBinding(name) {
  const c = name.charCodeAt(0);
  return c === 58 || c === 91 || c === 42 || /^(v-(?!on\b)|x-(?!on\b)|bind[-:])/.test(name);
}

const isEvent = (name) => name.charCodeAt(0) === 64 || name.charCodeAt(0) === 40 || /^(v-on\b|x-on\b|on[-:])/.test(name) || EVENT.test(name);

// The same few names come back in every file.
const names = [new Map(), new Map()];
function cachedName(name, dynamic) {
  const cache = names[dynamic ? 1 : 0];
  let plain = cache.get(name);
  if (!plain) {
    plain = plainName(name, dynamic);
    if (cache.size < 5000) cache.set(name, plain);
  }
  return plain;
}

/** The plain name behind :alt, v-bind:alt, [attr.alt], attr.alt, bind:alt, @click.stop, on:click|once, (click). */
function plainName(name, dynamic) {
  let modifiers = [];
  let rest = name;
  let event = false;
  let m;
  if ((m = /^(?:@|v-on:|x-on:|on:)([^.|]*)(.*)$/.exec(name))) {
    event = true;
    rest = m[1];
    modifiers = m[2].split(/[.|]/).filter(Boolean);
  } else if ((m = /^\(([^)]*)\)$/.exec(name))) {
    event = true;
    const parts = m[1].split(".");
    rest = parts[0];
    modifiers = parts.slice(1);
  } else if ((m = /^\[\(?(?:attr\.)?([^\])]*)\)?\]$/.exec(name))) rest = m[1];
  else if ((m = /^(?::|v-bind:|x-bind:|bind:|bind-)(.*)$/.exec(name))) rest = m[1].split(".")[0];
  else if (/^(v-bind|v-on|x-bind)$/.test(name)) return { key: "", event: false, modifiers, spread: true };
  else if (EVENT.test(name)) {
    event = true;
    rest = name.slice(2);
  }
  // Angular reads attr.alt="{{ name }}" as a binding, and attr.alt="Photo" as an attribute of that odd name.
  if (dynamic && rest === name) rest = rest.replace(/^attr\./, "");
  const lower = rest.toLowerCase();
  return { key: ATTRIBUTE_NAMES[lower] ?? lower, event, modifiers, spread: dynamic && rest === "" };
}

/** The value of an expression that is a plain literal; undefined when it is not. */
function literal(expr) {
  if (expr === undefined || expr.length > 300 || !/^["'`\dntfu-]/.test(expr)) return undefined;
  if (/^(null|undefined)$/.test(expr)) return null;
  if (/^(true|false|-?\d+(\.\d+)?)$/.test(expr)) return expr === "true" ? true : expr;
  const m = /^(["'`])((?:(?!\1)[^\\\n])*)\1$/.exec(expr);
  if (m && !(m[1] === "`" && m[2].includes("${"))) return m[2];
  return undefined;
}

const SPACES = " ".repeat(1024);
const spaces = (n) => (n <= SPACES.length ? SPACES.slice(0, n) : " ".repeat(n));

/** Replace ranges by spaces and keep line breaks, so positions and lines stay the same. */
export function blank(text, ranges) {
  if (!ranges.length) return text;
  const out = [];
  let at = 0;
  let line = -1; // the next line break
  for (const { start, end } of ranges.slice().sort((a, b) => a.start - b.start)) {
    let s = Math.max(start, at);
    if (end <= s) continue;
    out.push(text.slice(at, s));
    if (line < s) line = nextLine(text, s);
    while (line < end) {
      out.push(spaces(line - s), "\n");
      s = line + 1;
      line = nextLine(text, s);
    }
    out.push(spaces(end - s));
    at = end;
  }
  out.push(text.slice(at));
  return out.join("");
}

function nextLine(text, from) {
  const n = text.indexOf("\n", from);
  return n === -1 ? Infinity : n;
}

/** A function that gives the 1-based line number of a position. */
export function lineFinder(text) {
  let starts = null;
  return (index) => {
    if (!starts) {
      starts = [0];
      for (let n = text.indexOf("\n"); n !== -1; n = text.indexOf("\n", n + 1)) starts.push(n + 1);
    }
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (starts[mid] <= index) low = mid;
      else high = mid - 1;
    }
    return low + 1;
  };
}
