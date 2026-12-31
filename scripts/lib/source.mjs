// One source file as the scan rules see it. Everything is read when a rule first asks
// for it, so a rule that needs little stays cheap.

import { lineFinder, readMarkup } from "./markup.mjs";
import { readBlocks } from "./blocks.mjs";
import { readCss } from "./stylesheet.mjs";

const SYNTAX = { ".html": "html", ".htm": "html", ".vue": "vue", ".svelte": "svelte", ".astro": "astro", ".jsx": "jsx", ".tsx": "jsx", ".js": "jsx", ".ts": "ts" };
const NATIVE = { ".swift": "swift", ".kt": "kotlin", ".dart": "dart" };
const STYLE_SHEETS = new Set([".css", ".scss", ".less", ".sass"]);

// styled.button`...`, styled(Button).attrs(...)`...`, css`...`, createGlobalStyle`...`
const STYLED = /(?:\bstyled(?:\.(\w+)|\(\s*([\w.]+)\s*\))(?:\.\w+\([^`]*\))?(?:<[^`]*>)?|\b(?:css|createGlobalStyle|injectGlobal|keyframes)(?:<[^`]*>)?)\s*$/;

// Words, or parts of them, that a check needs before it can find anything. One pass finds them all.
const WORDS = /alert|confirm|prompt|\.message|\.stack|String\(|tringify\(|calable|aximum|font-?[sS]ize|text-\[|outline|etch|axios|Query|useSWR|AsyncData|createResource|next\/|react-native|styled|css`|Global|@Component|<style/g;

export class Source {
  constructor(text, ext) {
    this.text = text;
    this.ext = ext;
    this.lineAt = lineFinder(text);
  }

  /** Which of WORDS stand in the text. */
  get words() {
    return this.#once("words", () => new Set(this.text.match(WORDS)));
  }

  /** The place of a finding. */
  at(index) {
    const start = this.text.lastIndexOf("\n", index - 1) + 1;
    const end = this.text.indexOf("\n", index);
    return { line: this.lineAt(index), snippet: this.text.slice(start, end === -1 ? undefined : end).trim().slice(0, 100) };
  }

  /** The places of findings, the first of every line. */
  findings(indexes) {
    const seen = new Set();
    const out = [];
    for (const index of indexes) {
      const line = this.lineAt(index);
      if (seen.has(line)) continue;
      seen.add(line);
      out.push(this.at(index));
    }
    return out;
  }

  #once(name, make) {
    const value = make();
    Object.defineProperty(this, name, { value });
    return value;
  }

  /** The file as markup or script, or null for a style sheet or native code. */
  get main() {
    return this.#once("main", () => (SYNTAX[this.ext] ? readMarkup(this.text, SYNTAX[this.ext]) : null));
  }

  /** `main`, and the inline templates of Angular components. */
  get docs() {
    return this.#once("docs", () => {
      if (!this.main) return [];
      const docs = [this.main];
      if ((this.ext === ".ts" || this.ext === ".js") && this.words.has("@Component")) {
        const isTemplate = (start) => /\btemplate\s*:\s*$/.test(this.text.slice(Math.max(0, start - 30), start));
        for (const t of this.main.templates) if (isTemplate(t.start)) docs.push(readMarkup(this.text, "html", { from: t.start + 1, to: t.end - 1 }));
        // A template in quotes. Of "<button>" + "<i></i>" only a part could be read.
        for (const s of this.main.strings) {
          if (/["']/.test(this.text[s.start - 1]) && isTemplate(s.start - 1) && !/^["']\s*\+/.test(this.text.slice(s.end, s.end + 40))) docs.push(readMarkup(this.text, "html", { from: s.start, to: s.end }));
        }
      }
      return docs;
    });
  }

  get tags() {
    return this.#once("tags", () => (this.docs.length === 1 ? this.main.tags : this.docs.flatMap((d) => d.tags)));
  }

  /** Brackets, comments and strings of Swift, Kotlin or Dart. */
  get blocks() {
    return this.#once("blocks", () => readBlocks(this.text, NATIVE[this.ext]));
  }

  /** The text without comments. */
  get clean() {
    return this.#once("clean", () => (this.main ?? (NATIVE[this.ext] ? this.blocks : { clean: this.text })).clean);
  }

  /** The text without comments, strings and text between tags. */
  get code() {
    return this.#once("code", () => (this.main ?? (NATIVE[this.ext] ? this.blocks : { code: this.text })).code);
  }

  /** Where CSS stands in this file: [{ start, end, nested, root }]. */
  get styleRanges() {
    return this.#once("styleRanges", () => {
      const { text } = this;
      if (STYLE_SHEETS.has(this.ext)) return [{ start: 0, end: text.length, nested: this.ext !== ".css", root: "" }];
      if (!this.main) return [];
      const out = this.docs.flatMap((d) => d.styles.map((s) => ({ start: s.start, end: s.end, nested: s.lang !== "css", root: "" })));
      if (!["styled", "css`", "Global", "@Component", "<style"].some((w) => this.words.has(w))) return out;
      const angular = this.words.has("@Component");
      for (const [n, t] of this.main.templates.entries()) {
        const before = text.slice(Math.max(0, t.start - 160), t.start);
        const range = { start: t.start + 1, end: t.end - 1, nested: true, root: "" };
        const m = STYLED.exec(before);
        if (m && !/keyframes[^`]*$/.test(m[0])) {
          const global = /createGlobalStyle|injectGlobal/.test(m[0]);
          const name = m[1] ?? m[2];
          out.push({ ...range, root: global ? "" : `%${name ?? "css"}-${n}`, element: name });
        } else if (angular && /\bstyles\s*:\s*\[?\s*(?:`[^`]*`\s*,\s*)*$/.test(before)) out.push(range);
        else if (/<style\b[^>]*>\s*\{\s*$/.test(before)) out.push(range);
      }
      return out;
    });
  }

  /** The CSS rules of the file. */
  get css() {
    return this.#once("css", () =>
      this.ext === ".sass" ? [] : this.styleRanges.flatMap((r) => readCss(this.text, { from: r.start, to: r.end, nested: r.nested, root: r.root }).map((rule) => ({ ...rule, element: r.element }))),
    );
  }

  /** Names that this file gives to an element: `const Field = styled.input` maps Field to input. */
  get aliases() {
    return this.#once("aliases", () => {
      const out = new Map();
      if (this.words.has("styled")) {
        for (const m of this.clean.matchAll(/\b(?:const|let|var)\s+(\w+)\s*=\s*styled(?:\.(\w+)|\(\s*["']?([\w.]+)["']?\s*\))/g)) out.set(m[1], m[2] ?? m[3]);
      }
      return out;
    });
  }

  /** Names imported from an icon library or an icons folder. */
  get icons() {
    return this.#once("icons", () => {
      const out = new Set();
      for (const m of this.clean.matchAll(/\bfrom\s*["']([^"'\n]+)["']/g)) {
        if (!ICON_SOURCE.test(m[1])) continue;
        const start = this.clean.lastIndexOf("import", m.index);
        if (start === -1) continue;
        const imported = this.clean.slice(start + 6, m.index);
        if (!/^\s[\w$\s{},*]*$/.test(imported)) continue;
        for (const part of imported.replace(/^\s+type\s/, "").replace(/[{}]/g, ",").split(",")) {
          const name = part.trim().split(/\s+as\s+/).at(-1).trim();
          if (/^[A-Z]\w*$/.test(name)) out.add(name);
        }
      }
      return out;
    });
  }

  /** The positions of each word in the code, so that a file with many names is not searched for each of them. */
  get positions() {
    return this.#once("positions", () => {
      const out = new Map();
      for (const m of this.code.matchAll(/[\w$]+/g)) {
        const known = out.get(m[0]);
        if (known) known.push(m.index);
        else out.set(m[0], [m.index]);
      }
      return out;
    });
  }

  /** Where a name stands in the code: [text before it, position after it, text after it]. */
  *places(name) {
    const { code } = this;
    for (const i of this.positions.get(name) ?? []) {
      const end = i + name.length;
      if (code[i - 1] !== ".") yield [code.slice(Math.max(0, i - 40), i), end, code.slice(end, end + 400)];
    }
  }

  /** State that an input in this file edits: value={email}, v-model="email", bind:value={email}. */
  get fields() {
    return this.#once("fields", () => {
      const out = new Set();
      for (const tag of this.tags) {
        for (const a of tag.attrs) {
          if ((a.key === "value" || a.key === "v-model" || a.key === "ngmodel") && a.kind === "dynamic" && /^[\w$.]{1,60}$/.test(a.expr)) out.add(a.expr.replace(/^this\./, ""));
        }
      }
      return out;
    });
  }

  #bodies = new Map();
  /**
   * The source of a function declared in this file, without comments, or null.
   * Reads `function x() {}`, `const x = ...` and methods.
   */
  bodyOf(name) {
    if (this.#bodies.has(name)) return this.#bodies.get(name);
    let body = null;
    for (const [before, end, after] of this.places(name)) {
      const start =
        /\bfunction\s+$/.test(before) ? 0
        : /\b(?:const|let|var)\s+$/.test(before) ? (/^[^=;\n]{0,120}=(?!=)/.exec(after)?.[0].length ?? -1)
        : -1;
      const method = start === -1 && /(?:^|[,{;}\n])\s*(?:(?:public|private|protected|async)\s+)*$/.test(before) && /^\s*\([^()]*\)\s*(?::[^{;\n]{0,80})?(?=\{)/.exec(after);
      if (start === -1 && !method) continue;
      // In an object the next method follows after a comma.
      body = this.clean.slice(end, method ? bracketEnd(this.code, end + method[0].length, 6000) : statementEnd(this.code, end + start));
      break;
    }
    this.#bodies.set(name, body);
    return body;
  }
}

const ICON_SOURCE = /lucide|react-icons|heroicons|tabler\/icons|phosphor|mui\/icons|material-ui\/icons|ant-design\/icons|carbon\/icons|iconoir|iconify|vector-icons|fortawesome|feather|svelte-\w*icons|~icons|[-/]icons?(?:[-/]|$)|\.svg(?:\?\w+)?$/i;

/** End of the statement that `i` is in: a semicolon or a line break outside all brackets. */
function statementEnd(code, i, max = 6000) {
  const stop = Math.min(code.length, i + max);
  let depth = 0;
  let last = "";
  for (; i < stop; i++) {
    const c = code[i];
    if (c === "(" || c === "[" || c === "{") depth++;
    else if (c === ")" || c === "]" || c === "}") {
      if (--depth < 0) return i;
      if (depth === 0 && c === "}" && /^\s*\n/.test(code.slice(i + 1, i + 200)) && !/^\s*[.),]/.test(code.slice(i + 1, i + 200))) return i + 1;
    } else if (depth === 0 && c === ";") return i;
    else if (depth === 0 && c === "\n" && last && !/[=>(,&|?:{+]/.test(last) && !/^\s*[.?:&|)]/.test(code.slice(i, i + 200))) return i;
    if (c.trim()) last = c;
  }
  return stop;
}

/** The position after the bracket that closes the one at `open`, at most `max` characters on. */
export function bracketEnd(code, open, max = 4000) {
  const stop = Math.min(code.length, open + max);
  let depth = 0;
  for (let i = open; i < stop; i++) {
    const c = code.charCodeAt(i);
    if (c === 40 || c === 91 || c === 123) depth++;
    else if ((c === 41 || c === 93 || c === 125) && --depth === 0) return i + 1;
  }
  return stop;
}
