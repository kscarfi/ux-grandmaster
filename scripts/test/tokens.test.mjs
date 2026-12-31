import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { parseCssCustomProperties, loadThemes, loadTokens, matchTokens, globToRegExp } from "../lib/tokens.mjs";

function tmpFile(name, content) {
  const dir = mkdtempSync(join(tmpdir(), "uxg-tokens-"));
  const file = join(dir, name);
  writeFileSync(file, content);
  return file;
}

/** The themes of a file as { name: { token: value } }. */
function themesOf(file, options) {
  const out = {};
  for (const { name, tokens } of loadThemes(file, options)) {
    out[name] = Object.fromEntries([...tokens.keys()].map((k) => [k, tokens.get(k)]));
  }
  return out;
}

/** The same for a CSS text. */
const themes = (css, options) => themesOf(tmpFile("t.css", css), options);

/** What the reader says it could not read in a file. */
function unreadIn(name, content) {
  const unread = [];
  loadThemes(tmpFile(name, content), { unread });
  return unread.map((line) => line.slice(line.indexOf(": ") + 2));
}

/** What the reader says about a few files, { name: text }, with the names as they are given here. */
function reportOn(files) {
  const dir = mkdtempSync(join(tmpdir(), "uxg-tokens-"));
  const list = Object.entries(files).map(([name, content]) => {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), content);
    return join(dir, name);
  });
  const report = { unread: [], notFollowed: [], noTokens: [] };
  loadThemes(list, report);
  // The files under their short names, also where the system writes paths with a backslash.
  const short = (line) => Object.keys(files).reduce((text, name) => text.replace(join(dir, name), name), line);
  for (const key of Object.keys(report)) report[key] = report[key].map(short);
  return report;
}

test("reads custom properties, and the last declaration of a scope wins", () => {
  const map = parseCssCustomProperties(":root { --a: #111; --a: #fff; --b: 1rem; } .x { --a: #000; }");
  assert.equal(map.get("--a"), "#fff", "a value of another scope does not replace it");
  assert.equal(map.get("--b"), "1rem");
});

test("a scope holds its own values over the base", () => {
  assert.deepEqual(themes(":root{--text:#777;--bg:#fff} [data-theme=dark]{--text:#eee;--bg:#000}"), {
    base: { "--text": "#777", "--bg": "#fff" },
    "[data-theme=dark]": { "--text": "#eee", "--bg": "#000" },
  });
  assert.deepEqual(themes(":root{--text:#777;--bg:#fff} @media (prefers-color-scheme: dark){:root{--text:#eee}}"), {
    base: { "--text": "#777", "--bg": "#fff" },
    "@media (prefers-color-scheme: dark)": { "--text": "#eee", "--bg": "#fff" },
  });
});

test("var() is resolved inside the theme that uses it", () => {
  const t = themes(":root{--ink:#111;--text:var(--ink);--line:var(--gone, var(--ink))} .dark{--ink:#eee}");
  assert.equal(t.base["--text"], "#111");
  assert.equal(t[".dark"]["--text"], "#eee");
  assert.equal(t[".dark"]["--line"], "#eee");
});

test("var() fallbacks may hold functions, and an unused fallback does not matter", () => {
  const t = themes(":root{--a:var(--b, hsl(var(--c, 0) calc(1 * (2 + var(--nope))) 3%));--b:#123;--d:var(--e, rgb(0 0 0 / var(--f, .5)))}");
  assert.equal(t.base["--a"], "#123");
  assert.equal(t.base["--d"], "rgb(0 0 0 / .5)");
});

test("one scope in several blocks and spellings is one theme", () => {
  const t = themes(`
    :root{--text:#111;--bg:#fff}
    [data-theme="dark"]{--text:#eee}
    html[data-theme='dark'], .night{--bg:#000}
    :root [data-theme=dark]{--bg:#010101}
  `);
  assert.deepEqual(Object.keys(t), ["base", '[data-theme="dark"]', ".night"]);
  assert.deepEqual(t['[data-theme="dark"]'], { "--text": "#eee", "--bg": "#010101" });
  assert.deepEqual(t[".night"], { "--text": "#111", "--bg": "#000" });
});

test("a list of selectors gives a scope for each", () => {
  const t = themes(':root, .light, [data-note="a, b"]{--bg:#fff} .dark, .dim:is(.a, .b){--bg:#000}');
  assert.deepEqual(Object.keys(t), ["base", ".light", '[data-note="a, b"]', ".dark", ".dim.a", ".dim.b"]);
  assert.deepEqual(Object.keys(themes(":where(html){--a:1} :where(.dark, .dark *){--a:2}")), ["base", ".dark", ".dark *"]);
});

test(":is() and :where() anywhere in a selector give a scope for each item", () => {
  // Chromium gives #ddd on #000 for .card in html.dark. Laid over the light base it was #ddd on #fff.
  const t = themes(":root{--text:#111;--bg:#fff} .dark{--bg:#000;--text:#eee} :is(.dark, .hc) .card{--text:#ddd}");
  assert.deepEqual(Object.keys(t), ["base", ".dark", ".dark .card", ".hc .card"]);
  assert.deepEqual(t[".dark .card"], { "--text": "#ddd", "--bg": "#000" });
  assert.deepEqual(t[".hc .card"], { "--text": "#ddd", "--bg": "#fff" });
  const names = (selector) => Object.keys(themes(`${selector}{--a:1}`));
  assert.deepEqual(names(".card:is(.dark *)"), [".dark .card"]);
  assert.deepEqual(names(".a .card:where(.dark, .dark *)"), [".a .card.dark", ".dark .a .card"]);
  assert.deepEqual(names(":is(.a > b, .c):hover > i:is(.d, [x='a,b'])"), [".a > b:hover > i.d", ".a > b:hover > i[x='a,b']", ".c:hover > i.d", ".c:hover > i[x='a,b']"]);
  assert.deepEqual(names(":root:is(.dark):not(.a, .b)"), [":root.dark:not(.a, .b)"]);
  assert.deepEqual(names(".card :is(:root)"), [], "the root has no parent");
});

test(":where() has no specificity, and :is() has that of its most specific item", () => {
  // Chromium: #777 wins, whatever the order of the two rules.
  assert.equal(themes(":root{--text:#777} :where(:root){--text:#000}").base["--text"], "#777");
  assert.equal(themes(":where(:root){--text:#000} :root{--text:#777}").base["--text"], "#777");
  assert.equal(themes(".a.b{--x:1} :where(.a, #c).b{--x:2}")[".a.b"]["--x"], "1");
  assert.equal(themes(":is(.a, #c).b{--x:1} .a.b{--x:2}")[".a.b"]["--x"], "1");
  assert.equal(themes(".a:where(:not(#c, .d) .e){--x:1} .a.e{--x:2} .a{--x:3}")[".a.e"]["--x"], "2");
});

test("base is :root, html, body, :host, * and blocks without a selector", () => {
  for (const base of [":root", "html", "body", ":host", "*, ::before", ":root, :host", "@theme", "@theme inline", "@layer x { :root"]) {
    const t = themes(`${base} { --a: #123456; }${base.includes("{") ? " }" : ""}`);
    assert.equal(t.base["--a"], "#123456", base);
  }
});

test("a media query and a data attribute for the same theme stay apart", () => {
  const t = themes(`
    :root{--text:#111;--bg:#fff}
    @media (prefers-color-scheme: dark){:root:not([data-theme=light]){--text:#eee;--bg:#000}}
    [data-theme=dark]{--text:#eee;--bg:#222}
  `);
  assert.deepEqual(Object.keys(t), ["base", "@media (prefers-color-scheme: dark) :root:not([data-theme=light])", "[data-theme=dark]"]);
  assert.equal(t["@media (prefers-color-scheme: dark) :root:not([data-theme=light])"]["--bg"], "#000");
  assert.equal(t["[data-theme=dark]"]["--bg"], "#222");
});

test("a scope inside an at-rule also gets the same scope outside it", () => {
  const t = themes(`
    :root{--bg:#fff;--text:#111} .dark{--bg:#000;--text:#eee}
    @supports (color: color(display-p3 1 1 1)) { @media (color-gamut: p3) { .dark { --bg: #010101 } } }
  `);
  assert.deepEqual(t["@supports (color: color(display-p3 1 1 1)) @media (color-gamut: p3) .dark"], { "--bg": "#010101", "--text": "#eee" });
});

test("a later :root rule wins over a media query before it, as in a browser", () => {
  const t = themes("@media (prefers-color-scheme: dark){:root{--text:#eee;--bg:#000}} :root{--text:#111} @media screen{:root{--bg:#fff}}");
  assert.deepEqual(t["@media (prefers-color-scheme: dark)"], { "--text": "#111", "--bg": "#fff" });
});

test("a more specific scope builds on the scopes it is part of", () => {
  const t = themes(":root{--a:#1;--b:#1;--c:#1} .dark{--a:#2;--b:#2} .card{--b:#3} .dark .card{--c:#4} .dark.dim{--a:#5} .dark > .x{--c:#6}");
  assert.deepEqual(t[".dark .card"], { "--a": "#2", "--b": "#3", "--c": "#4" });
  assert.deepEqual(t[".dark.dim"], { "--a": "#5", "--b": "#2", "--c": "#1" });
  assert.deepEqual(t[".dark > .x"], { "--a": "#2", "--b": "#2", "--c": "#6" });
  assert.deepEqual(t[".card"], { "--a": "#1", "--b": "#3", "--c": "#1" }, "no dark value");
});

test("cascade layers are not themes, and unlayered rules win over them", () => {
  assert.deepEqual(themes("@layer base { :root{--a:#1;--b:#1} .dark{--a:#2} } :root{--b:#3}"), {
    base: { "--a": "#1", "--b": "#3" },
    ".dark": { "--a": "#2", "--b": "#3" },
  });
  assert.deepEqual(themes(":root{--a:#3} @layer base { :root{--a:#1} }"), { base: { "--a": "#3" } });
  assert.deepEqual(themes("@layer low, high; @layer high { :root{--a:#2} } @layer low { :root{--a:#1} }"), { base: { "--a": "#2" } });
  assert.deepEqual(themes("@layer a { @layer b { :root{--a:#1} } :root{--a:#2} } @layer a.c { :root{--a:#3} }"), { base: { "--a": "#2" } });
  assert.deepEqual(themes(":root{--a:#1 !important;--a:#2}"), { base: { "--a": "#1" } });
});

test("for !important the earlier layer wins, and a layer wins over no layer", () => {
  // Chromium gives #1 for each line.
  for (const css of [
    "@layer a, b; @layer a{:root{--x:#1 !important}} @layer b{:root{--x:#2 !important}}",
    "@layer a{:root{--x:#1 !important}} :root{--x:#2 !important}",
    "@layer a{@layer b{:root{--x:#1 !important}} :root{--x:#2 !important}}",
    "@layer a{:root{--x:#2 !important;--x:#1 !important}}",
    "@layer a, b; @layer a{:root{--x:#1 !important}} @layer b{:root{--x:#2}} :root{--x:#3}",
    "@layer a, b; @layer a{:root{--x:#2}} @layer b{:root{--x:#1}}",
  ]) {
    assert.equal(themes(css).base["--x"], "#1", css);
  }
});

test("reads Tailwind 4 theme blocks as the shadcn setup writes them", () => {
  const t = themes(`
    @import "tailwindcss";
    @custom-variant dark (&:is(.dark *));
    :root { --background: 0 0% 100%; --font-sans: Inter; }
    .dark { --background: 222.2 84% 4.9%; }
    @theme inline { --color-background: hsl(var(--background)); --font-sans: var(--font-sans); --color-*: initial;
      @keyframes in { from { --a: 1; } } }
    @layer base { * { border-color: red; } }
  `);
  assert.deepEqual(Object.keys(t), ["base", ".dark"]);
  assert.equal(t.base["--color-background"], "hsl(0 0% 100%)");
  assert.equal(t[".dark"]["--color-background"], "hsl(222.2 84% 4.9%)");
  assert.equal(t.base["--font-sans"], "Inter");
  assert.equal(t.base["--a"], undefined, "keyframes are not a scope");
});

test("reads nested CSS", () => {
  const t = themes(`
    :root { --a: #1; &.dark { --a: #2 } .card & { --a: #9 } @media (prefers-contrast: more) { --a: #3; } @variant dim { --a: #4 } --b: #5 }
    .card { --a: #6; .title, &:hover { --a: #7 } }
  `);
  assert.equal(t.base["--a"], "#1");
  assert.equal(t.base["--b"], "#5");
  assert.equal(t[":root.dark"]["--a"], "#2");
  assert.equal(t["@media (prefers-contrast: more)"]["--a"], "#3");
  assert.equal(t["@variant dim"]["--a"], "#4");
  assert.equal(t[".card .title"]["--a"], "#7");
  assert.equal(t[".card:hover"]["--a"], "#7");
  assert.ok(!Object.values(t).some((tokens) => tokens["--a"] === "#9"), "the root has no parent, so .card :root never matches");
});

test("a file with only component scopes has no base theme", () => {
  assert.deepEqual(themes(".card{--text:#777;--bg:#fff} .btn{--text:#fff}"), {
    ".card": { "--text": "#777", "--bg": "#fff" },
    ".btn": { "--text": "#fff" },
  });
});

test("strings, urls and comments do not break the parser", () => {
  const t = themes(`/* { don't } */ :root { --q: "a;b}c/*"; --u: url(data:image/svg+xml;utf8,<svg>); --m: { x: y; }; --\\31 0: #1; --a: #123 } } .x { --a: #456 }`);
  assert.equal(t.base["--a"], "#123");
  assert.equal(t.base["--q"], '"a;b}c/*"');
  assert.equal(t.base["--u"], "url(data:image/svg+xml;utf8,<svg>)");
  assert.equal(t[".x"]["--a"], "#456");
});

test("Sass and Less files may have // comments", () => {
  for (const ext of ["scss", "less"]) {
    const file = tmpFile(`t.${ext}`, `// Brand { colors
      :root { --bg: #fff; // don't
        --text: #767676; --u: url(https://x.test/a.png); --v: url( //x.test/b.png ); --q: "// no comment"; }
      [data-theme="dark"] {
        --bg: #000;
        // softer text; was --text: #eee;
        --text: #555; /* // */ --link: https://x.test; --last: #123; // }
      }`);
    const t = themesOf(file);
    assert.deepEqual(t['[data-theme="dark"]'], {
      "--u": "url(https://x.test/a.png)", "--v": "url( //x.test/b.png )", "--q": '"// no comment"',
      "--bg": "#000", "--text": "#555", "--link": "https://x.test", "--last": "#123",
    });
    assert.equal(t.base["--text"], "#767676");
  }
});

test("of a page or a component only the <style> elements are read", () => {
  const page = `<!doctype html><!-- <style>:root{--text:#000}</style> --><p title="{">don't --text: #001</p>
    <script>const a = "<style>:root{--text:#002}</style>";</script>
    <style><!-- :root { --bg:#fff; --text:#777 } --></style>
    <STYLE type='text/css' media="(prefers-color-scheme: dark)">:root { --bg:#000 }</STYLE>`;
  for (const name of ["p.html", "p.vue", "p.svelte"]) {
    assert.deepEqual(themesOf(tmpFile(name, page)), {
      base: { "--bg": "#fff", "--text": "#777" },
      "@media (prefers-color-scheme: dark)": { "--text": "#777", "--bg": "#000" },
    });
  }
  const vue = `<script src="./a.ts" />\n<style lang="scss" scoped>\n// note\n:root { --a: #1; }\n</style><style src="./b.css" /><style>.b{--a:#2}`;
  assert.deepEqual(themesOf(tmpFile("c.vue", vue)), { base: { "--a": "#1" }, ".b": { "--a": "#2" } });
  assert.deepEqual(Object.keys(themesOf(tmpFile("c.svelte", "<style>:global(:root){--a:#1} :global(.dark) .x{--a:#2}</style>"))), ["base", ".dark .x"]);
});

test(":global and :local without brackets are not a part of the selector", () => {
  const want = { base: { "--a": "#1" }, ".dark": { "--a": "#2" } };
  for (const css of [":global { :root{--a:#1} .dark{--a:#2} }", ":global :root{--a:#1} :global .dark{--a:#2}", ":root{--a:#1} :global.dark{--a:#2}", ":local(:root){--a:#1} :is(:global .dark){--a:#2}"]) {
    assert.deepEqual(themes(css), want, css);
  }
  assert.deepEqual(themesOf(tmpFile("c.svelte", "<style>:global { :root{--a:#1} .dark{--a:#2} }</style>")), want);
  assert.deepEqual(Object.keys(themes(".x :global{ .y{--a:#1} &.z{--a:#1} } .a\\:global{--a:#1} .b:global-x{--a:#1}")), [".x .y", ".x .z", ".a\\:global", ".b:global-x"]);
  assert.match(unreadIn("t.css", ":global{--a:#1}")[0], /:global \{ --a:#1 \}/, "a block without a selector");
});

test("the media attribute of a <style> element counts in every notation", () => {
  const names = (tag) => Object.keys(themesOf(tmpFile("p.html", `<style>:root{--a:#1}</style>${tag}:root{--a:#2}</style>`)));
  for (const tag of ["<style media=print>", "<style type=text/css MEDIA = print>", '<style title="x" media="print" media="all">', "<style media='print' nonce=a/b>"]) {
    assert.deepEqual(names(tag), ["base", "@media print"], tag);
  }
  assert.deepEqual(names("<style media=(prefers-color-scheme:dark)>"), ["base", "@media (prefers-color-scheme:dark)"]);
  assert.deepEqual(names("<style media={dark}>"), ["base", "@media dark"], "an expression in Astro or Svelte");
  for (const tag of ["<style>", "<style media>", '<style media="">', "<style media=all>", "<style media=screen>", '<style data-media="print">', '<style title="media=print">']) {
    assert.deepEqual(names(tag), ["base"], tag);
  }
});

test("a declaration or a block that cannot be read is reported", () => {
  for (const [name, content, want] of [
    ["t.css", ":root{--bg:#000;\n// softer\n--text:#555;}", /^"\/\/ softer --text:#555"$/],
    ["t.css", "// Brand\n:root{--text:#777}", /\/\/ Brand :root \{ --text:#777 \}/],
    ["t.css", ".a{color:red\n--text:#555}", /color:red --text:#555/],
    ["t.css", ".a{--gap:4px\n--text:#555}", /--gap:4px --text:#555/],
    ["t.css", ".a{--gap:4px\n&.dark{--text:#555}}", /&\.dark\{--text:#555\}/],
    ["t.css", ".a{// x\n--text:#555\n&.dark{color:red}}", /--text:#555/],
    ["t.css", "{--text:#555}", /\{ --text:#555 \}/],
    ["t.css", '{"--text": "#555"}', /"--text": "#555"/],
    ["t.sass", ".dark\n  --text: #555\n  --bg: #000\n", /\.dark --text: #555/],
    ["t.styl", ".dark\n  --text #555\n", /\.dark --text #555/],
    ["t.scss", "@each $k, $v in $dark { --#{$k}: #{$v}; }", /--#\{\$k\}/],
    ["t.scss", ".dark { #{$prefix}text: #555; }", /#\{\$prefix\}text: #555/],
    ["t.scss", '$dark: ("--text": #555);', /"--text": #555/],
    ["t.less", ".dark { --@{name}: #555; }", /--@\{name\}/],
    ["t.html", "<style>:root{--bg:#fff} .dark{// x\n--bg:#000}</style>", /--bg:#000/],
    ["t.js", "const css = `:root{--text:#777}`", /const css/],
  ]) {
    const unread = unreadIn(name, content);
    assert.equal(unread.length, 1, `${content}: ${unread}`);
    assert.match(unread[0], want);
    assert.throws(() => loadTokens(tmpFile(name, content)), /NOT READ: 1 part/, "a caller that does not ask gets an error");
  }
});

test("tokens inside a mixin, a placeholder or a detached ruleset are not read", () => {
  const dark = (call) => `:root{--text:#767676;--bg:#fff} .dark{--bg:#000;${call}}`;
  for (const [name, content, want] of [
    ["t.scss", `@mixin muted{--text:#555} ${dark("@include muted;")}`, "@mixin muted { --text:#555 }"],
    ["t.scss", `${dark("@include dark-vars($c: #555);")} @mixin dark_vars($c: #000, $o: (a: 1)){--text:#{$c};--a:1}`, "@mixin dark_vars($c: #000, $o: (a: 1)) { --text:#{$c} }"],
    ["t.scss", `@mixin all{.dark{--text:#555}} ${dark("")} @include all;`, "@mixin all { --text:#555 }"],
    ["t.scss", `%muted{--text:#555} ${dark("@extend %muted;")}`, "%muted { --text:#555 }"],
    ["t.scss", `%muted-#{$n}{.x &{--text:#555}} ${dark("")}`, ".x %muted-#{$n} { --text:#555 }"],
    ["t.less", `.muted(){--text:#555} ${dark(".muted();")}`, ".muted() { --text:#555 }"],
    ["t.less", `.m(@c) when (iscolor(@c)){--text:@c} ${dark(".m(#555);")}`, ".m(@c) when (iscolor(@c)) { --text:@c }"],
    ["t.less", `#ns(){.m(){--text:#555}} ${dark("#ns > .m();")}`, "#ns() .m() { --text:#555 }"],
    ["t.less", `@muted: {--text:#555}; ${dark("@muted();")}`, "@muted: { --text:#555 }"],
    ["t.less", `${dark("")} & when (@dark = true){:root{--text:#555}}`, ":root when (@dark = true) :root { --text:#555 }"],
    ["t.pcss", `@define-mixin muted $c{--text:$c} ${dark("@mixin muted #555;")}`, "@define-mixin muted $c { --text:$c }"],
  ]) {
    assert.deepEqual(unreadIn(name, content), [`"${want}"`], content);
    const names = [];
    for (const t of loadThemes(tmpFile(name, content), { unread: [] })) names.push(t.name);
    assert.deepEqual(names, ["base", ".dark"], "a definition is no theme");
  }
  assert.deepEqual(unreadIn("t.scss", "%a, .b{--text:#555}"), ['"%a { --text:#555 }"']);
  const plain = ".w-50\\%{--a:1} .a[title='%x .m(']{--a:1} .b:nth-child(2n+1):not(.c){--a:1} .x .when{--a:1} @page :first{margin:0}";
  for (const name of ["t.css", "t.scss", "t.less"]) assert.deepEqual(unreadIn(name, plain), [], name);
});

test("a theme that calls a mixin nobody can read is reported", () => {
  const root = ":root{--text:#767676;--bg:#fff}";
  for (const [name, content, want] of [
    ["t.scss", `${root} .dark{--bg:#000;@include themes.muted;}`, ".dark { @include themes.muted }"],
    ["t.scss", `${root} .dark{--bg:#000} .dark{@include meta.load-css("dark")}`, '.dark { @include meta.load-css("dark") }'],
    ["t.scss", `${root} @mixin a{@include lib.b} .dark{--bg:#000;@include a}`, ".dark { @include a }"],
    ["t.scss", `${root} .muted{--text:#555} .dark{--bg:#000;@extend .muted;}`, ".dark { @extend .muted }"],
    ["t.scss", `${root} .dark{--bg:#000;@extend %gone;}`, ".dark { @extend %gone }"],
    ["t.scss", ".dark{--text:#555;--bg:#000} :root{@include tokens.base;}", ":root { @include tokens.base }"],
    ["t.less", `${root} .muted{--text:#555} .dark{--bg:#000;.muted;}`, ".dark { .muted }"],
    ["t.less", `${root} .muted{--text:#555} .dark:extend(.muted all){--bg:#000}`, ".dark { :extend(.muted all) }"],
    ["t.less", `${root} .dark{--bg:#000;&:extend(.gone);}`, ".dark { &:extend(.gone) }"],
    ["t.less", `${root} .dark{--bg:#000;@gone();}`, ".dark { @gone() }"],
    ["t.pcss", `${root} .dark{--bg:#000;@mixin gone #555;}`, ".dark { @mixin gone #555 }"],
    ["t.vue", `<style lang=less>${root} .dark{--bg:#000;.gone();}</style>`, ".dark { .gone() }"],
  ]) {
    assert.deepEqual(reportOn({ [name]: content }), { unread: [`${name}: "${want}"`], notFollowed: [], noTokens: [] }, content);
  }
  // The definition is there and sets no token.
  for (const [name, content] of [
    ["t.scss", `${root} @mixin no_op($x){color:red} @mixin a{@include a} .dark{--bg:#000;@include no-op(1);@include x.a}`],
    ["t.scss", `${root} .muted, %b{color:red} .dark{--bg:#000;@extend .muted;@extend %b}`],
    ["t.less", `${root} .muted{color:red} #ns{.m(){color:red}} @d:{color:red}; .dark:extend(.muted){--bg:#000;.muted;#ns.m();@d();}`],
    ["t.css", `${root} .dark{--bg:#000;@apply bg-black;.foo}`],
  ]) {
    assert.deepEqual(reportOn({ [name]: content }), { unread: [], notFollowed: [], noTokens: [] }, content);
  }
  // The definition can be in another file, and a call outside a theme is named like an import.
  assert.deepEqual(reportOn({ "m.scss": "@mixin m{color:red}", "t.scss": `@use "m"; ${root} .dark{--bg:#000;@include m.m}` }).unread, []);
  assert.deepEqual(reportOn({ "t.scss": `${root} .dark{@include themes.dark} @include themes.all;` }), {
    unread: [],
    notFollowed: ["t.scss: @include themes.all", "t.scss: .dark { @include themes.dark }"],
    noTokens: [],
  });
});

test("imports and links that were not followed are named, and files without tokens", () => {
  const root = ":root{--a:#1}";
  const followed = (files) => reportOn(files).notFollowed;
  assert.deepEqual(reportOn({ "m1.css": root, "m2.css": '@import "./dark-tokens.css";' }), { unread: [], notFollowed: ['m2.css: @import "./dark-tokens.css"'], noTokens: ["m2.css"] });
  assert.deepEqual(followed({ "t.scss": `@use "sass:math"; @use "theme" with ($a: 1, $b: "x"); @import 'x', "y"; // @import "z";\n@forward "src/list" hide a, $b; ${root}` }), [
    't.scss: @use "theme"',
    't.scss: @import "x"',
    't.scss: @import "y"',
    't.scss: @forward "src/list"',
  ]);
  assert.deepEqual(followed({ "t.css": `/* @import "x.css"; */ @import"y.css"; @import url(z.css) layer(l) screen, print; .x{content:'@import "q"'} ${root}` }), ['t.css: @import "y.css"', 't.css: @import "z.css"']);
  assert.deepEqual(followed({ "t.less": `@import (reference, less) "a"; ${root}` }), ['t.less: @import "a"']);
  // A font service holds no tokens, another host can.
  assert.deepEqual(followed({ "t.css": `@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500"); @import url(//use.typekit.net/x.css); @import "https://unpkg.com/open-props"; @import url(data:text/css,p{}); ${root}` }), ['t.css: @import "https://unpkg.com/open-props"']);
  const long = "../../../packages/design-system/src/styles/themes/high-contrast/tokens.css";
  assert.deepEqual(followed({ "t.css": `@import "${long}"; ${root}` }), [`t.css: @import "${long}"`], "the whole path");
  assert.deepEqual(followed({ "p.html": `<!-- <link rel=stylesheet href=no.css> --><link rel=stylesheet href=t.css><link rel=icon href=i.png><link-card href=x></link-card><style>${root}</style>` }), ['p.html: <link href="t.css">']);
  assert.deepEqual(followed({ "p.vue": `<style src="./x.css"></style><style>${root}</style>` }), ['p.vue: <style src="./x.css">']);
  // Files that were given are not named.
  for (const [target, file] of [["./a.css", "a.css"], ["a.css?inline", "a.css"], ["../t/a", "t/a.css"], ["a", "_a.scss"], ["a", "a/_index.scss"], ["@/styles/a.css", "src/styles/a.css"], ["/styles/a.css", "public/styles/a.css"], ["a.dark", "a.dark.css"]]) {
    const place = target.startsWith("../") ? "x/b.scss" : "b.scss";
    assert.deepEqual(followed({ [file]: root, [place]: `@import "${target}"; .x{--b:1}` }), [], target);
  }
  for (const [target, file] of [["./a.css", "x/a.css"], ["a.dark", "a.css"], ["a", "x/a.css"], ["/a.css", "x/a.css"]]) {
    assert.equal(followed({ [file]: root, "b.css": `@import "${target}"; .x{--b:1}` }).length, 1, target);
  }
  assert.deepEqual(reportOn({ "a.css": root, "empty.css": "", "k.css": "@keyframes x{to{--a:1}}", "u.css": "// x\n.dark{--a:#2}" }).noTokens, ["empty.css", "k.css"]);
  assert.deepEqual(reportOn({ "a.json": '{"a":{"$value":"#111"}}', "b.json": '{"a":{"value":"#111"}}' }).noTokens, ["b.json"]);
});

test("text that only looks like a custom property is not reported", () => {
  for (const css of [
    ".btn--primary:hover, .--x:hover, a[style*='--x: 1']{color:red}",
    "@container style(--theme: dark){.a{--b:1}} @supports (--a: b){.a{--b:1}} @import url(x.css) supports(--a: b);",
    ".a{--color-*: initial; transition: --x 1s; --code: '--x: 1'; --m: { --x: 1 }; --c: if(style(--x: 1): #000; else: #fff)}",
    "@custom-selector :--heading h1; @apply --mixin; @keyframes a{from{// x\n--a:1}}",
  ]) {
    assert.deepEqual(unreadIn("t.css", css), [], css);
  }
  assert.deepEqual(unreadIn("t.scss", ".a{ &--x:hover{color:red} margin-#{$side}: 4px; &:#{$state}{--b:1} $m: (a: --x, '#{$k}-y': 1); }"), []);
});

test("a scope says when a value holds only on the root element", () => {
  const css = `:root{--text:#333;--bg:#fff;--title:var(--text);--mid:var(--title)}
    .card{--text:#eee;--sub:var(--mid);--own:var(--text)} :root.dark{--text:#ddd} @media print{:root{--text:#000}}`;
  const by = Object.fromEntries(loadThemes(tmpFile("t.css", css)).map((t) => [t.name, t]));
  const names = ["--text", "--bg", "--title", "--mid", "--sub", "--own", "--none"];
  // In Chromium an element with class="card" has --title: #333 and --own: #eee.
  assert.deepEqual(names.filter(by[".card"].assumesRoot), ["--title", "--mid", "--sub"]);
  for (const root of ["base", ":root.dark", "@media print"]) assert.deepEqual(names.filter(by[root].assumesRoot), [], root);
  // A utility class of Tailwind holds the var() of an inline token, so the token follows the element.
  const inline = loadThemes(tmpFile("t.css", ":root{--a:#fff} .dark{--a:#000} @theme inline{--color-a:var(--a)} @theme{--color-b:var(--a)}"));
  assert.deepEqual(["--color-a", "--color-b"].filter(inline[1].assumesRoot), ["--color-b"]);
});

test("an alias arrives as a finished value at the elements inside the one that sets it", () => {
  // Chromium, .card inside html.dark: --title is #ccc. Read with the --text of .card it was #111.
  const css = ":root{--text:#111;--title:var(--text)} .dark{--text:#ccc;--title:var(--text)} .dark .card{--text:#111;--bg:#ddd}";
  assert.deepEqual(themes(css)[".dark .card"], { "--text": "#111", "--title": "#ccc", "--bg": "#ddd" });
  assert.equal(themes(css.replace(";--title:var(--text)} .dark .card", "} .dark .card"))[".dark .card"]["--title"], "#ccc", "an alias of :root follows the outer element only");
  const deep = themes(":root{--a:#1;--b:var(--a);--c:var(--b)} .x{--a:#2} .x .y{--a:#3;--b:var(--a)} .x .y .z{--a:#4} .x .y .z .w{--c:var(--a)}");
  assert.deepEqual(deep[".x .y .z"], { "--a": "#4", "--b": "#3", "--c": "#2" });
  assert.deepEqual(deep[".x .y .z .w"], { "--a": "#4", "--b": "#3", "--c": "#4" });
  // Chromium: body does not change an alias of :root, and "*" sets a token on every element.
  assert.deepEqual(themes(":root{--a:#1;--b:var(--a)} body{--a:#2;--c:var(--a)}").base, { "--a": "#2", "--b": "#1", "--c": "#2" });
  assert.deepEqual(themes("*{--a:#1} :root{--a:#2;--b:var(--a)} .x{--a:#3} .x .y{--c:var(--a)}")[".x .y"], { "--a": "#1", "--b": "#3", "--c": "#1" });
  assert.deepEqual(themes("body{--ink:#111} .dark{--text:var(--ink)}")[".dark"], { "--ink": "#111", "--text": "#111" }, "a theme sees the tokens of body");
  assert.throws(() => loadThemes(tmpFile("t.css", ".x{--a:var(--gone)} .x .y{--b:#1}"))[1].tokens.get("--a"), /"--a" uses --gone/);
  const inline = themes("@theme inline{--color:var(--a)} :root{--a:#1} .x{--a:#2} .x .y{--a:#3}");
  assert.equal(inline[".x .y"]["--color"], "#3", "Tailwind writes the var() of an inline token into each class");
});

test("a scope says when :root wins on the root element", () => {
  // In Chromium <html class="dark"> has the value of :root for each of these tokens.
  const beaten = (css, name = ".dark") => {
    const t = loadThemes(tmpFile("t.css", css)).find((t) => t.name === name);
    return ["--a", "--b", "--c"].filter(t.rootWins);
  };
  assert.deepEqual(beaten(".dark{--a:#2;--c:#2} :root{--a:#1;--b:var(--a)} .dark{--c:#3}"), ["--a", "--b"], "later, and an alias of it");
  assert.deepEqual(beaten(":root{--a:#1} :where(.dark){--a:#2}"), ["--a"], "no specificity");
  assert.deepEqual(beaten(":root{--a:#1} @layer x{.dark{--a:#2}}"), ["--a"], "in a layer");
  assert.deepEqual(beaten(":root{--a:#1 !important} .dark{--a:#2}"), ["--a"]);
  assert.deepEqual(beaten(".dark{--a:#2} :root{--a:#1} .dark .card{--b:#3}", ".dark .card"), ["--a"]);
  for (const css of [":root{--a:#1} .dark{--a:#2}", ".dark{--a:#1} :root{--a:#1}", "html{--a:#1} :where(.x),.dark{--a:#2}", ".dark{--a:#2} body{--a:#1}", ".dark{--a:#2} @media print{:root{--a:#1}}", "@theme{--a:#1} @layer x{.dark{--a:#2}}"]) {
    assert.deepEqual(beaten(css), [], css);
  }
  // An element that cannot be the root element.
  for (const name of ["body.dark", "div.dark"]) assert.deepEqual(beaten(`${name}{--a:#2} :root{--a:#1}`, name), [], name);
  assert.deepEqual(beaten("body .dark{--a:#2} :root{--a:#1}", "body .dark"), []);
  // ":root.dark" is the root element, so there :root wins without a note.
  assert.equal(themes("@layer x{:root.dark{--a:#2;--b:#2}} :root{--a:#1}")[":root.dark"]["--a"], "#1");
});

test("--selector takes the scopes that match exactly before the ones that contain the text", () => {
  const css = `:root{--a:#1} :root.dark{--a:#2} :root[data-theme="hc"]{--a:#3} @media print{:root{--a:#4}} .dark .card{--a:#5} .base-card{--a:#6}`;
  const names = (selector) => Object.keys(themes(css, { selector }));
  assert.deepEqual(names("base"), ["base"]);
  assert.deepEqual(names(":root"), ["base", "@media print"]);
  assert.deepEqual(names(":root[data-theme=hc]"), [':root[data-theme="hc"]']);
  assert.deepEqual(names("dark"), [":root.dark", ".dark .card"]);
  assert.deepEqual(names("base-"), [".base-card"]);
  assert.deepEqual(Object.keys(themes(":is(.dark, .hc) .card{--a:#1} .x{--a:#2}", { selector: ":is(.dark, .hc) .card" })), [".dark .card", ".hc .card"]);
});

test("--selector limits the themes, each still over the base", () => {
  const css = `:root{--text:#111;--bg:#fff} @media (prefers-color-scheme: dark){:root{--bg:#000}} [data-theme="dark"]{--bg:#111}`;
  assert.deepEqual(themes(css, { selector: "[data-theme=dark]" }), { '[data-theme="dark"]': { "--text": "#111", "--bg": "#111" } });
  assert.deepEqual(themes(css, { selector: ":root" }), {
    base: { "--text": "#111", "--bg": "#fff" },
    "@media (prefers-color-scheme: dark)": { "--text": "#111", "--bg": "#000" },
  });
  assert.deepEqual(Object.keys(themes(css, { selector: "prefers-color-scheme" })), ["@media (prefers-color-scheme: dark)"]);
  assert.deepEqual(Object.keys(themes("@theme{--a:#1} .dark{--a:#2}", { selector: "@theme" })), ["base"]);
  assert.throws(() => themes(css, { selector: ".nope" }), /No block .*"\.nope".*:root.*\[data-theme="dark"\]/s);
});

test("selector filter reads only matching blocks", () => {
  const css = '[data-theme="light"] { --a: #fff; } [data-theme="dark"] { --a: #000; }';
  assert.equal(parseCssCustomProperties(css, 'data-theme="light"').get("--a"), "#fff");
});

test("resolves var() aliases, nested fallbacks and comments", () => {
  const file = tmpFile(
    "t.css",
    "/* c */ :root { --base: #123456; --alias: var(--base); --fb: var(--missing, var(--base)); }",
  );
  const t = loadTokens(file);
  assert.equal(t.get("--alias"), "#123456");
  assert.equal(t.get("--fb"), "#123456");
});

test("reports alias loops and missing references when the token is read", () => {
  const loop = loadTokens(tmpFile("loop.css", ":root { --a: var(--b); --b: var(--a); --ok: #fff; }"));
  assert.throws(() => loop.get("--a"), /alias loop/);
  assert.equal(loop.get("--ok"), "#fff");
  const miss = loadTokens(tmpFile("miss.css", ":root { --a: var(--nope); }"));
  assert.throws(() => miss.get("--a"), /not defined/);
});

test("later files override earlier ones and can use their tokens", () => {
  const base = tmpFile("base.css", ":root { --ink: #111111; --text: var(--ink); }");
  const theme = tmpFile("theme.css", ":root { --ink: #eeeeee; --surface: var(--paper); --paper: #000000; }");
  const t = loadTokens([base, theme]);
  assert.equal(t.get("--text"), "#eeeeee");
  assert.equal(t.get("--surface"), "#000000");
});

test("reads DTCG JSON with aliases", () => {
  const file = tmpFile(
    "t.json",
    JSON.stringify({ color: { ink: { $value: "#111111" }, text: { $value: "{color.ink}" } } }),
  );
  const t = loadTokens(file);
  assert.equal(t.get("color.text"), "#111111");
});

test("gives a clear error for a missing file or bad JSON", () => {
  assert.throws(() => loadTokens("/no/such/file.css"), /Cannot read token file/);
  assert.throws(() => loadTokens(tmpFile("bad.json", "{")), /not valid JSON/);
});

test("glob matching treats only * as special", () => {
  assert.ok(globToRegExp("--lw-text-*").test("--lw-text-default"));
  assert.ok(!globToRegExp("--lw-text-*").test("--lw-fill-default"));
  assert.ok(!globToRegExp("a.b").test("axb"));
  const t = new Map([
    ["--x-1", ""],
    ["--y-1", ""],
  ]);
  assert.deepEqual(matchTokens(t, "--x-*"), ["--x-1"]);
});
