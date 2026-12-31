import { test } from "node:test";
import assert from "node:assert/strict";
import { readMarkup } from "../lib/markup.mjs";
import { callAt, chainAt, readBlocks, viewAt } from "../lib/blocks.mjs";
import { Source } from "../lib/source.mjs";
import { readCss } from "../lib/stylesheet.mjs";
import { fill, growsTooFast } from "./corpus/growth.mjs";

const read = (text, syntax = "jsx") => readMarkup(text, syntax);
const names = (doc) => doc.tags.map((t) => t.name);
const attr = (tag, key) => tag.attrs.find((a) => a.key === key);
const inner = (text, tag) => text.slice(tag.contentStart, tag.contentEnd);

test("an arrow function or a comparison in an attribute does not end the tag", () => {
  const text = "<button onClick={() => close()} disabled={a > b}><CloseIcon/></button>";
  const doc = read(text);
  assert.deepEqual(names(doc), ["button", "CloseIcon"]);
  assert.equal(inner(text, doc.tags[0]), "<CloseIcon/>");
  assert.equal(attr(doc.tags[0], "click").expr, "() => close()");
  assert.equal(doc.tags[1].parent, doc.tags[0]);
  assert.equal(doc.tags[1].selfClosing, true);
});

test("braces, quotes, templates and comments nest inside JSX expressions", () => {
  const text = [
    "const x = (",
    "  <div",
    "    // a comment with a > and an onClick={",
    "    title={`${items.map((i) => `${i.name} }`).join(\"}\")} total`}",
    "    data-x={{ a: '}', b: /[}>]/ }}",
    "    /* alt=\"no\" */",
    "    id='main'",
    "  >",
    "    {/* <img src='x'> */}",
    "    {open ? <p>it's {\"<b>\"} fine</p> : null}",
    "  </div>",
    ");",
  ].join("\n");
  const doc = read(text);
  assert.deepEqual(names(doc), ["div", "p"]);
  assert.deepEqual(doc.tags[0].attrs.map((a) => a.key), ["title", "data-x", "id"]);
  assert.equal(attr(doc.tags[0], "id").value, "main");
  assert.equal(doc.lineAt(doc.tags[1].start), 10);
  assert.equal(doc.comments.length, 3);
});

test("attributes say whether a value is known", () => {
  const [tag] = read(`<Img alt="a" title={"b"} width={24} hidden {...props} lang={lang} label={\`c\`} role={undefined} />`).tags;
  assert.equal(attr(tag, "alt").value, "a");
  assert.equal(attr(tag, "title").value, "b");
  assert.equal(attr(tag, "width").value, "24");
  assert.equal(attr(tag, "hidden").value, true);
  assert.equal(attr(tag, "label").value, "c");
  assert.equal(attr(tag, "role").value, null);
  assert.equal(attr(tag, "lang").kind, "dynamic");
  assert.equal(tag.attrs.find((a) => a.kind === "spread").expr, "...props");
});

test("comparisons, generics and strings in TypeScript are not tags", () => {
  const text = [
    "const [a, setA] = useState<Array<{ b: string }>>([]);",
    "const same = <T,>(x: T) => x;",
    "const other = <T extends object>(x: T) => x;",
    "type Fn = <T>(x: T) => T;",
    "interface Row { get: <TValue>() => TValue }",
    "const s = '<img src=\"x\">' + \"<div>\";",
    "if (a.length < limit && limit > 2) go();",
    "const half = total / 2; const re = /<br>/g;",
    "export const View = () => <Select<Option> value={v} onChange={(v) => setA<Foo>(v)}><i /></Select>;",
  ].join("\n");
  const doc = read(text);
  assert.deepEqual(names(doc), ["Select", "i"]);
  assert.deepEqual(doc.tags[0].attrs.map((a) => a.key), ["value", "change"]);
});

test("fragments and elements in attributes have the right parents", () => {
  const doc = read("const a = <><Field icon={<MailIcon />} label='Email'><input /></Field></>;");
  assert.deepEqual(names(doc), ["", "Field", "MailIcon", "input"]);
  const [frag, field, icon, input] = doc.tags;
  assert.equal(field.parent, frag);
  assert.equal(icon.parent, null);
  assert.equal(icon.owner, field);
  assert.equal(input.parent, field);
});

test("Vue bindings, directives and mustaches", () => {
  const text = `<template>
  <!-- <img src="old.png"> -->
  <img :src="a > b ? x : y" :alt="name" v-bind:title="t">
  <div v-bind="$attrs" @click.self="close" v-on:keydown.enter="go">{{ a < b ? "<p>" : c }}</div>
  <input :tabindex="3" v-model="q">
</template>
<script setup lang="ts">
const tpl = "<img src='x'>"; // <img>
</script>
<style scoped>a > b { color: red; }</style>`;
  const doc = read(text, "vue");
  assert.deepEqual(names(doc), ["template", "img", "div", "input", "script", "style"]);
  const [, img, div, input] = doc.tags;
  assert.equal(attr(img, "alt").kind, "dynamic");
  assert.equal(attr(img, "title").expr, "t");
  assert.equal(div.attrs[0].kind, "spread");
  assert.deepEqual(attr(div, "click").modifiers, ["self"]);
  assert.equal(attr(div, "click").event, true);
  assert.equal(attr(input, "tabindex").value, "3");
  assert.equal(doc.styles.length, 1);
  assert.equal(text.slice(doc.styles[0].start, doc.styles[0].end), "a > b { color: red; }");
});

test("Svelte shorthands, directives, blocks and expressions in quotes", () => {
  const text = `<script>let a = "<div>";</script>
{#each items.filter((i) => i.ok) as item (item.id)}
  <img src={item.src} {alt} />
  <a href="/x/{item.id > 2 ? "a" : 'b'}" class:active={a} on:click|preventDefault={go} bind:this={el} {...rest}>x</a>
{:else}
  <p>None</p>
{/each}`;
  const doc = read(text, "svelte");
  assert.deepEqual(names(doc), ["script", "img", "a", "p"]);
  const [, img, a] = doc.tags;
  assert.equal(attr(img, "alt").kind, "dynamic");
  assert.equal(attr(a, "href").kind, "dynamic");
  assert.deepEqual(attr(a, "click").modifiers, ["preventDefault"]);
  assert.equal(attr(a, "this").kind, "dynamic");
  assert.equal(a.attrs.at(-1).kind, "spread");
  assert.deepEqual(doc.blocks.map((b) => b.kind), ["#each", ":else", "/each"]);
});

test("Angular bindings", () => {
  const doc = read(`<img [src]="u" [attr.aria-label]="l"><a (click)="go()" [(ngModel)]="m" *ngIf="x > 1" title="{{ t }}">A</a>`, "html");
  const [img, a] = doc.tags;
  assert.equal(attr(img, "aria-label").kind, "dynamic");
  assert.equal(attr(a, "click").event, true);
  assert.equal(attr(a, "title").kind, "dynamic");
  assert.equal(attr(a, "ngmodel").expr, "m");
});

test("Angular reads attr. in front of a name only when the value has {{ }}", () => {
  const [img, other] = read(`<img attr.alt="Photo of {{ name }}"><img attr.alt="Photo">`, "html").tags;
  assert.equal(attr(img, "alt").kind, "dynamic");
  assert.equal(attr(other, "alt"), undefined);
});

test("an Angular template can stand in quotes", () => {
  const tags = (code) => new Source(code, ".ts").tags.map((t) => t.name);
  assert.deepEqual(tags(`@Component({ template: '<p><b>x</b></p>' }) class A {}`), ["p", "b"]);
  assert.deepEqual(tags(`@Component({ template: "<p>x</p>" }) class A {}`), ["p"]);
  assert.deepEqual(tags(`@Component({ selector: '<p>', template: '<p>' + '</p>' }) class A {}`), [], "only a part of the template is known");
  assert.deepEqual(tags(`const route = { template: '<p>x</p>' };`), []);
});

test("Astro: frontmatter is code, the rest is markup with JSX expressions", () => {
  const doc = read("---\nconst a = '<img>';\nconst b = a < 3;\n---\n<ul>{list.map((x) => <li>{x}</li>)}</ul>\n<style>li { color: red }</style>", "astro");
  assert.deepEqual(names(doc), ["ul", "li", "style"]);
  assert.equal(doc.tags[1].parent, doc.tags[0]);
});

test("void elements, unclosed elements and stray closing tags", () => {
  const text = "<ul><li>One<li><img src=a.png>Two</ul><p>x</b></p><br/>";
  const doc = read(text, "html");
  const [ul, one, two, img, p] = doc.tags;
  assert.equal(inner(text, one), "One");
  assert.equal(two.parent, ul);
  assert.equal(img.parent, two);
  assert.equal(attr(img, "src").value, "a.png");
  assert.equal(p.parent, null);
  assert.equal(inner(text, p), "x</b>");
});

test("textarea and title hold text, not elements", () => {
  const text = "<title>a <b> c</title><textarea>{{ x }}<img src=a.png></p></textarea><i>x</i>";
  const doc = read(text, "html");
  assert.deepEqual(names(doc), ["title", "textarea", "i"]);
  assert.equal(inner(text, doc.tags[1]), "{{ x }}<img src=a.png></p>");
  assert.deepEqual(names(read("<textarea><img src=a.png>", "html")), ["textarea", "img"], "without an end the rest is still read");
  assert.deepEqual(names(read("<Title><b>x</b></Title>", "jsx")), ["Title", "b"], "a component can hold elements");
});

test("comments and strings can be blanked without moving anything", () => {
  const text = 'const a = "alert(1)"; // alert(2)\n/* alert(3) */ alert(a);';
  const doc = read(text, "ts");
  assert.equal(doc.code.length, text.length);
  assert.equal(doc.code.match(/alert\(/g).length, 1);
  assert.equal(doc.code.indexOf("alert("), text.lastIndexOf("alert("));
  assert.equal(doc.clean.match(/alert\(/g).length, 2);
  assert.equal(doc.code.split("\n").length, 2);
});

// ---------------------------------------------------------------- broken input

const SAMPLES = {
  jsx: "export const A = <T,>({ x }: P<T>) => { const s = `a ${x > 1 ? `b` : \"c\"}`; return <><div a={{ b: /[/]/ }} {...p}>it's {x && <B c='d' e />} </div></>; };",
  vue: "<template><img :alt=\"a > b\" @click.stop=\"x('1')\">{{ y }}<!-- z --></template><script>const a = `<b>${1}`;</script><style>a{}</style>",
  svelte: "<script>let a = 1;</script>{#if a < 2}<p class=\"x {a ? \"1\" : '2'}\" {...b} {c}>{@html d}</p>{:else}{e}{/if}",
  html: "<!doctype html><html lang=en><body onload='x(\"y\")'><!-- c --><ul><li>a<li>b</ul><script>if (a < b) { '</div>' }</script></body></html>",
  astro: "---\nconst a = 1;\n---\n<A b={`c${1}`} d=\"e\">{f.map((g) => <h>{g}</h>)}</A>",
  ts: "const a = b as unknown as Array<string>; const c = /['\"`]/.test(`x${a}`); // d",
};

function checkShape(text, doc) {
  assert.equal(doc.code.length, text.length);
  assert.equal(doc.clean.length, text.length);
  for (const t of doc.tags) {
    assert.ok(t.start >= 0 && t.start < t.openEnd && t.openEnd <= text.length, "open tag range");
    assert.ok(t.contentStart <= t.contentEnd && t.contentEnd <= text.length, "content range");
    for (const a of t.attrs) assert.ok(a.start >= t.start && a.end <= t.openEnd, "attribute range");
  }
}

test("every truncation of a valid file is read without an error", () => {
  for (const [syntax, text] of Object.entries(SAMPLES)) {
    for (let n = 0; n <= text.length; n++) {
      checkShape(text.slice(0, n), read(text.slice(0, n), syntax));
      checkShape(text.slice(n), read(text.slice(n), syntax));
    }
  }
});

test("random input is read without an error", () => {
  let seed = 20261231;
  const random = (n) => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return (seed >>> 8) % n;
  };
  const parts = ["<", ">", "</", "/>", "{", "}", "(", ")", "\"", "'", "`", "${", "{{", "}}", "<!--", "-->", "/*", "*/", "//", "\n", " ", "=", "=>", "\\", "/", "a", "Bc", "div", "script", "style", "img", "{#if", "{/if}", "{...", "@click", ":a", "[b]", "---", "é", "\u{1F600}", "\0"];
  for (let run = 0; run < 3000; run++) {
    let text = "";
    for (let i = random(60); i >= 0; i--) text += parts[random(parts.length)];
    for (const syntax of Object.keys(SAMPLES)) checkShape(text, read(text, syntax));
  }
});

test("a file of 1 MB is read in linear time, also when it is hostile", () => {
  const inputs = {
    normal: [SAMPLES.jsx + "\n"],
    "open tags": ["<a>"],
    "open and stray closing tags": ["<a>", "</b>"],
    "open braces": ["<a b={"],
    "open mustaches": ["{{ a "],
    "open quotes": ["<a b=\""],
    "open comments": ["<!-- "],
    "open templates": ["`${"],
    "one line of slashes": ["/["],
    "open generics": ["<A<"],
    scripts: ["<script>"],
    "less-than signs": ["= <"],
    "comments before a sign": ["/**/", "! / "],
    "open text areas": ["<textarea>"],
    "text areas with one end": ["<textarea><title>{", "</title></textarea>"],
  };
  for (const [name, units] of Object.entries(inputs)) {
    const make = (size) => units.map((unit) => fill(unit, size / units.length)).join("");
    for (const syntax of name === "normal" ? Object.keys(SAMPLES) : ["jsx", "html", "astro"]) {
      assert.equal(growsTooFast((text) => read(text, syntax), make), null, `${name} as ${syntax}`);
    }
  }
});

// ---------------------------------------------------------------- Swift, Kotlin and Dart

test("comments and strings of native code are blanked, brackets are paired", () => {
  const swift = 'Button { a("}") } label: { Text("\\(b ? "x" : "y")") } // }\n/* a /* nested */ } */ f(1)';
  const doc = readBlocks(swift, "swift");
  assert.equal(doc.code.length, swift.length);
  assert.equal(doc.close(swift.indexOf("{")), swift.indexOf("} label"));
  assert.ok(!doc.code.includes("nested") && !doc.code.includes('"}"'));
  assert.match(doc.code, /b \? "\s*" : /, "code inside an interpolation stays");

  const kotlin = "val c = '}'; val d = \"\"\"a } \"b\" \"\"\"; Box { Text(\"${if (x) \"}\" else \"{\"}\") }";
  const k = readBlocks(kotlin, "kotlin");
  assert.equal(k.close(kotlin.indexOf("Box {") + 4), kotlin.length - 1);

  const dart = "Text('it\\'s ${a[\"}\"]} )'), Text(r'\\'), Text(\"\"\") \"\"\")";
  const d = readBlocks(dart, "dart");
  assert.equal(d.close(4), dart.indexOf("), Text(r"));
});

test("a call has named arguments, trailing blocks and a chain of modifiers", () => {
  const text = 'Button(role: .cancel, action: { go(1, 2) }) { Icon() } label: { Image("a") }\n  .frame(width: 30, height: 20)\n  .padding { 1 }\n\nText("x")';
  const doc = readBlocks(text, "swift");
  const call = callAt(doc, 0);
  assert.equal(call.name, "Button");
  assert.deepEqual(call.args.map((a) => a.name), ["role", "action"]);
  assert.equal(text.slice(call.args[1].start, call.args[1].end), "{ go(1, 2) }");
  assert.deepEqual(call.blocks.map((b) => b.name), ["", "label"]);
  const chain = chainAt(doc, call.end);
  assert.deepEqual(chain.map((m) => m.name), ["frame", "padding"]);
  assert.deepEqual(chain[0].args.map((a) => a.name), ["width", "height"]);
  assert.equal(chain[1].blocks.length, 1);
});

test("a modifier leads back to its view and the other modifiers", () => {
  const text = "HStack(spacing: 4) { A() }\n  .padding()\n  .onTapGesture { go() }\n  .background(Color.black.opacity(0.4))";
  const doc = readBlocks(text, "swift");
  const view = viewAt(doc, text.indexOf(".onTapGesture"));
  assert.equal(view.name, "HStack");
  assert.deepEqual(view.chain.map((m) => m.name), ["padding", "onTapGesture", "background"]);
  assert.equal(viewAt(doc, text.indexOf(".opacity")).name, "Color.black");
});

// ---------------------------------------------------------------- CSS

test("nested rules, comments, strings and at-rules of a style sheet", () => {
  const css = `/* a { b: c } */
.card { color: red; content: "}"; // note { x: y }
  &:hover, .icon & { color: blue }
  .title { font-size: 11px }
}
@media print { body { font-size: 9px; } }
@layer base { * { outline: none !important } }
.x { background: url(https://a.b/c) }`;
  const rules = readCss(css, { nested: true });
  const by = (selector) => rules.find((r) => r.selectors.includes(selector));
  assert.deepEqual(by(".card").declarations.map((d) => d.name), ["color", "content"]);
  assert.deepEqual(by(".card:hover").selectors, [".card:hover", ".icon .card"]);
  assert.equal(by(".card .title").declarations[0].value, "11px");
  assert.equal(css.slice(by(".card .title").declarations[0].start).startsWith("font-size"), true);
  assert.equal(by("body").print, true);
  assert.deepEqual([by("*").declarations[0].value, by("*").declarations[0].important], ["none", true]);
  assert.equal(by(".x").declarations[0].value, "url(https://a.b/c)");
});

test("the native and CSS readers accept broken input and stay linear", () => {
  let seed = 7;
  const random = (n) => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0, (seed >>> 8) % n);
  const parts = ["(", ")", "{", "}", "[", "]", '"', "'", '"""', "\\(", "${", "\\", "/*", "*/", "//", "\n", ".a", "B", ":", ";", ",", "&", "@media", "#{", " ", "=", "1"];
  const exercise = (text) => {
    for (const lang of ["swift", "kotlin", "dart"]) {
      const doc = readBlocks(text, lang);
      assert.equal(doc.code.length, text.length);
      for (const m of doc.code.matchAll(/B/g)) {
        const call = callAt(doc, m.index);
        chainAt(doc, call.end);
      }
      for (const m of doc.code.matchAll(/\.a/g)) viewAt(doc, m.index);
    }
    for (const nested of [true, false]) readCss(text, { nested });
  };
  for (let run = 0; run < 3000; run++) {
    let text = "";
    for (let i = random(50); i >= 0; i--) text += parts[random(parts.length)];
    exercise(text);
  }
  for (const unit of ["(", "{", ")", '"', '"""', "/*", "\\(", "a{", "a,b{&:c,&:d{", "a{b:c;}", "#{", "'${", "B(1) { x }\n.a()\n"]) {
    const readAll = (text) => {
      for (const lang of ["swift", "kotlin", "dart"]) readBlocks(text, lang);
      readCss(text, { nested: true });
    };
    assert.equal(growsTooFast(readAll, (size) => fill(unit, size), [16_000, 64_000, 256_000]), null, unit);
  }
});
