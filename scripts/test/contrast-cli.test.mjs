import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "..", "uxg.mjs");
const run = (...args) => spawnSync(process.execPath, [CLI, "contrast", ...args], { encoding: "utf8" });

function tmp(name, content) {
  const dir = mkdtempSync(join(tmpdir(), "uxg-cli-"));
  const f = join(dir, name);
  writeFileSync(f, content);
  return f;
}

test("exit 0 when a pair passes, 1 when it fails, 2 on bad input", () => {
  assert.equal(run("#000000", "#ffffff").status, 0);
  assert.equal(run("#777777", "#ffffff").status, 1);
  assert.equal(run("nope").status, 2);
});

test("JSON output carries the numbers an agent needs", () => {
  const r = run("#777777", "#ffffff", "--json");
  const data = JSON.parse(r.stdout);
  assert.equal(data.failures, 1);
  assert.equal(data.pairs[0].requiredAA, 4.5);
  assert.equal(typeof data.pairs[0].apcaLc, "number");
});

test("token globs work with or without leading dashes", () => {
  const css = tmp("t.css", ":root { --text-a: #111; --text-b: #999; --bg-a: #fff; }");
  const r = run("--tokens", css, "--fg", "text-*", "--bg", "bg-a", "--json");
  const data = JSON.parse(r.stdout);
  assert.equal(data.checked, 2);
  assert.equal(data.failures, 1);
});

test("a pairs file checks only the listed pairs, with per-pair kind", () => {
  const css = tmp("t.css", ":root { --icon: #949494; --bg: #ffffff; }");
  const pairs = tmp("p.json", JSON.stringify([{ fg: "icon", bg: "bg", kind: "ui", note: "close icon" }]));
  const r = run("--pairs", pairs, "--tokens", css, "--json");
  const data = JSON.parse(r.stdout);
  assert.equal(r.status, 0);
  assert.equal(data.pairs[0].note, "close icon");
});

test("a pair nobody could measure is never a pass", () => {
  const css = tmp("t.css", ":root { --text: #111; --shadow: 0 1px 2px #000; --bg: #fff; }");
  const glob = run("--tokens", css, "--fg", "text", "--fg", "shadow", "--bg", "bg", "--json");
  const data = JSON.parse(glob.stdout);
  assert.equal(data.checked, 1);
  assert.equal(data.skipped.length, 1);
  assert.equal(data.complete, false);
  assert.equal(glob.status, 2);

  const some = run("--pairs", tmp("p.json", '[{"fg":"text","bg":"bg"},{"fg":"shadow","bg":"bg"}]'), "--tokens", css);
  assert.equal(some.status, 2);
  assert.match(some.stdout, /NOT MEASURED: 1 pair/);

  // 1.2.0 printed "Checked 0 pair(s)" and exited 0 here.
  const none = run("--pairs", tmp("p.json", '[{"fg":"shadow","bg":"bg"}]'), "--tokens", css);
  assert.equal(none.status, 2);
  assert.match(none.stderr, /No pair could be measured/);
  assert.equal(run("--pairs", tmp("p.json", "[]")).status, 2);
});

test("sizes that a glob also matches are ignored, not counted as unmeasured", () => {
  const css = tmp("t.css", ":root { --text-a: #111; --text-size: 14px; --bg: #fff; }");
  const r = run("--tokens", css, "--fg", "text-*", "--bg", "bg", "--json");
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout).ignored, ["--text-size"]);
});

test("oklch tokens are measured, in CSS and in both DTCG notations", () => {
  const css = tmp("t.css", "@theme { --color-ink: oklch(0.21 0.034 264.665); --color-mist: oklch(0.872 0.01 258.338); --color-page: #fff; }");
  const pairs = tmp("p.json", '[{"fg":"color-ink","bg":"color-page"},{"fg":"color-mist","bg":"color-page"}]');
  const r = run("--pairs", pairs, "--tokens", css, "--json");
  const data = JSON.parse(r.stdout);
  assert.equal(r.status, 1, r.stderr);
  assert.equal(data.checked, 2);
  assert.equal(data.failures, 1);
  // The hex values the Tailwind CSS palette gives for gray-900 and gray-300.
  assert.deepEqual(data.pairs.map((p) => p.resolvedForeground), ["#101828", "#d1d5dc"]);

  const json = tmp(
    "t.json",
    JSON.stringify({
      ink: { $type: "color", $value: { colorSpace: "oklch", components: [0.21, 0.034, 264.665], alpha: 1 } },
      sky: { $type: "color", $value: { colorSpace: "hsl", components: [210, 100, 30] } },
      page: { $type: "color", $value: "#ffffff" },
    }),
  );
  const d = JSON.parse(run("--tokens", json, "--fg", "ink", "--fg", "sky", "--bg", "page", "--json").stdout);
  assert.deepEqual(d.pairs.map((p) => p.resolvedForeground), ["#101828", "#004d99"]);
});

test("colors outside sRGB are clipped, and the output says so", () => {
  const r = run("color(display-p3 0 1 0)", "#000");
  assert.equal(r.status, 0);
  assert.match(r.stdout, /clipped to sRGB/);
});

test("several pairs in one command, with or without the # sign", () => {
  const r = run("6b7280", "ffffff", "#9aa0a6", "#fff", "rgb(0 0 0)", "white", "--json");
  const d = JSON.parse(r.stdout);
  assert.equal(d.checked, 3);
  assert.equal(d.failures, 1);
  assert.equal(r.status, 1);
});

test("a quoted pair counts as two colors, and an odd color is an error", () => {
  assert.equal(JSON.parse(run("#6b7280 #ffffff", "--json").stdout).checked, 1);
  const r = run("#6b7280", "#ffffff", "#000000");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /two colors for each pair/);
});

test("color objects in every shape are measured or reported, never dropped", () => {
  const f = tmp(
    "t.json",
    JSON.stringify({
      text: {
        $type: "color",
        body: { $value: "#1f2937" },
        muted: { $value: { r: 0.8, g: 0.8, b: 0.8, a: 1 } },
        old: { $value: { r: 204, g: 204, b: 204 } },
        hint: { $value: { hex: "#eeeeee" } },
        link: { $value: { $ref: "#/palette/pale/$value" } },
        alias: { $ref: "#/palette/pale" },
        odd: { $value: { cyan: 1 } },
      },
      palette: { pale: { $type: "color", $value: "#dddddd" } },
      bg: { page: { $type: "color", $value: "#ffffff" } },
    }),
  );
  const r = run("--tokens", f, "--fg", "text.*", "--bg", "bg.*", "--json");
  const out = JSON.parse(r.stdout);
  assert.equal(out.checked, 6);
  assert.equal(out.failures, 5, "all but the body text are too light");
  assert.equal(out.skipped.length, 1);
  assert.match(out.skipped[0], /text\.odd/);
  assert.equal(r.status, 2);
});

test("a shadow or font token that a glob matches is not a color", () => {
  const f = tmp("t.json", JSON.stringify({ text: { a: { $value: "#000" }, font: { $type: "typography", $value: { fontSize: "16px" } } }, bg: { $value: "#fff" } }));
  assert.equal(run("--tokens", f, "--fg", "text.*", "--bg", "bg").status, 0);
});

test("calculated sizes are ignored like plain ones", () => {
  const f = tmp("t.css", ":root{--text-body:#1f2937;--text-base:clamp(1rem, 0.9rem + 0.5vw, 1.25rem);--text-lh:calc(1.25 / 0.875);--surface:#fff}");
  const r = run("--tokens", f, "--fg", "text-*", "--bg", "surface");
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /Ignored 2 matching/);
});

test("the backdrop also works without the # sign", () => {
  assert.equal(run("111111", "ffffff", "--backdrop", "000000").status, 0);
});

const LIGHT = ":root{--text:#777777;--bg:#fff}";
const check = (css, ...args) => {
  const r = run("--tokens", tmp("theme.css", css), "--fg", "text", "--bg", "bg", ...args);
  const j = run("--tokens", tmp("theme.css", css), "--fg", "text", "--bg", "bg", ...args, "--json");
  return { ...r, json: j.stdout ? JSON.parse(j.stdout) : null };
};
const colors = (json) => json.pairs.map((p) => [p.themes.join(" + "), p.resolvedForeground, p.resolvedBackground, p.passAA]);

test("every theme of a token file is checked, and one failing theme fails the command", () => {
  // 1.3.0 flattened the file: it printed only the dark pair, 18.09:1, and exited 0.
  const attr = check(`${LIGHT} [data-theme=dark]{--text:#eee;--bg:#000}`);
  assert.equal(attr.status, 1);
  assert.deepEqual(colors(attr.json), [
    ["base", "#777777", "#ffffff", false],
    ["[data-theme=dark]", "#eeeeee", "#000000", true],
  ]);
  assert.match(attr.stdout, /\| Theme \|/);
  assert.match(attr.stdout, /\| base \| 4\.47:1 \|.*FAIL/);
  assert.match(attr.stdout, /\| `\[data-theme=dark\]` \| 18\.09:1 \|.*pass/);
  assert.match(attr.stdout, /Checked 2 pair\(s\) as text\. WCAG 2\.2 AA failures: 1\./);
});

test("a pair is never made of two themes", () => {
  // Flattened, this was #eee on #fafafa: a pair that no theme shows.
  const r = check(":root{--text:#111;--bg:#fff} @media (prefers-color-scheme: dark){:root{--text:#eee;--bg:#000}} .light{--bg:#fafafa}");
  assert.equal(r.status, 0, r.stdout);
  assert.deepEqual(r.json.pairs.map((p) => p.resolvedForeground + p.resolvedBackground), ["#111111#ffffff", "#eeeeee#000000", "#111111#fafafa"]);
  const usual = check(":root{--text:#111;--bg:#fff} @media (prefers-color-scheme: dark){:root{--text:#eee;--bg:#000}}");
  assert.equal(usual.status, 0);
  assert.deepEqual(colors(usual.json).map((c) => c[0]), ["base", "@media (prefers-color-scheme: dark)"]);
});

test("a dark theme that fails is found behind a light one that passes", () => {
  const r = check(":root{--ink:#111;--text:var(--ink);--bg:#fff} .dark{--ink:#333;--bg:#000}");
  assert.equal(r.status, 1);
  assert.deepEqual(colors(r.json)[1], [".dark", "#333333", "#000000", false]);
  const onlyFailures = check(":root{--text:#111;--bg:#fff} .dark{--text:#333;--bg:#000}", "--only-failures");
  assert.equal(onlyFailures.json.pairs.length, 1);
  assert.match(onlyFailures.stdout, /`\.dark`/);
});

test("themes with the same two colors are one result", () => {
  const r = check(":root,.light{--text:#111;--bg:#fff} .dark,[data-theme=dark]{--text:#eee;--bg:#000} .compact{--gap:4px}");
  assert.deepEqual(colors(r.json).map((c) => c[0]), ["base", ".dark"]);
  assert.deepEqual(r.json.themes, [
    { name: "base", sameAs: [".light"] },
    { name: ".dark", sameAs: ["[data-theme=dark]"] },
  ]);
  assert.match(r.stdout, /Themes: base, `\.dark` \(also `\[data-theme=dark\]`\)\./);

  // Another pair of the same file can be equal in both themes.
  const css = tmp("t.css", ":root{--text:#111;--bg:#fff;--brand:#0050c8;--on-brand:#fff} .dark{--text:#eee;--bg:#000}");
  const d = JSON.parse(run("--tokens", css, "--pairs", tmp("p.json", '[{"fg":"text","bg":"bg"},{"fg":"on-brand","bg":"brand"}]'), "--json").stdout);
  assert.deepEqual(d.pairs.map((p) => p.themes), [["base"], [".dark"], ["base", ".dark"]]);
});

test("a file with one theme prints the table without a theme column", () => {
  const r = check(":root, .light{--text:#111;--bg:#fff} .card{--radius:4px}");
  assert.equal(r.status, 0);
  assert.doesNotMatch(r.stdout, /Theme/);
});

test("component scopes without a base are measured one by one", () => {
  const r = check(".card{--text:#777;--bg:#fff} .btn{--text:#fff;--bg:#0050c8}");
  assert.equal(r.status, 1);
  assert.deepEqual(colors(r.json).map((c) => [c[0], c[3]]), [[".card", false], [".btn", true]]);
});

test("a token that only one scope has is measured there", () => {
  const css = tmp("t.css", ":root{--text:#111} .card{--card-bg:#fff} .dialog{--gap:4px}");
  const r = run("--tokens", css, "--fg", "text", "--bg", "card-bg", "--json");
  assert.equal(r.status, 0, r.stdout);
  assert.deepEqual(JSON.parse(r.stdout).pairs[0].themes, [".card"]);
});

test("a theme that changes one color of a pair and lacks the other is not a pass", () => {
  const css = tmp("t.css", ":root{--text:#111} .dark{--text:#eee} .card{--card-bg:#fff}");
  const r = run("--tokens", css, "--fg", "text", "--bg", "card-bg");
  assert.equal(r.status, 2);
  assert.match(r.stdout, /NOT MEASURED: 1 pair/);
  assert.match(r.stdout, /--text on --card-bg in \.dark: --card-bg has no value there/);
  // Two tokens that no scope holds together were measured as if they met.
  const apart = run("--tokens", tmp("t.css", ".a{--text:#111} .b{--bg:#fff}"), "--fg", "text", "--bg", "bg");
  assert.equal(apart.status, 2);
  assert.match(apart.stderr, /No pair could be measured/);
});

test("--selector picks one theme of a file", () => {
  const css = `${LIGHT} @media (prefers-color-scheme: dark){:root{--text:#eee;--bg:#000}} [data-theme="dim"]{--bg:#222;--text:#ccc}`;
  const dim = check(css, "--selector", 'data-theme="dim"');
  assert.equal(dim.status, 0);
  assert.deepEqual(colors(dim.json), [['[data-theme="dim"]', "#cccccc", "#222222", true]]);
  const root = check(css, "--selector", ":root");
  assert.deepEqual(colors(root.json).map((c) => c[1]), ["#777777", "#eeeeee"], ":root in a media query is another theme");
  const none = run("--tokens", tmp("t.css", css), "--selector", ".nope", "--fg", "text", "--bg", "bg");
  assert.equal(none.status, 2);
  assert.match(none.stderr, /No block/);
});

test("--selector base checks the base alone", () => {
  const css = ':root{--text:#777;--bg:#fff} :root.dark{--text:#eee;--bg:#000} :root[data-theme="hc"]{--text:#888;--bg:#999}';
  for (const selector of ["base", ":root"]) assert.deepEqual(colors(check(css, "--selector", selector).json), [["base", "#777777", "#ffffff", false]]);
});

test("a failing dark theme behind a // comment is found in a Sass file", () => {
  // 1.3.0 reported 2.81:1. A reader that drops the line after the comment reports 4.62:1 and a pass.
  const css = ':root {\n --bg: #ffffff;\n --text: #767676;\n}\n[data-theme="dark"] {\n --bg: #000000;\n // softer text for dark\n --text: #555555;\n}';
  const scss = run("--tokens", tmp("d.scss", css), "--fg", "text", "--bg", "bg", "--json");
  assert.equal(scss.status, 1, scss.stderr);
  assert.deepEqual(colors(JSON.parse(scss.stdout))[1], ['[data-theme="dark"]', "#555555", "#000000", false]);

  // In a .css file a browser drops that line too, so the pairs pass, but the command does not.
  const plain = check(css);
  assert.equal(plain.status, 2);
  assert.match(plain.stdout, /NOT READ: 1 part\(s\).*do not report it as a pass/);
  assert.match(plain.stdout, /- .*theme\.css: "\/\/ softer text for dark --text: #555555"/);
  assert.equal(plain.json.failures, 0);
  assert.equal(plain.json.complete, false);
  assert.equal(plain.json.unread.length, 1);
});

test("a page with a <style> block is measured", () => {
  const page = tmp("p.html", "<!doctype html><html><head><style>:root { --bg:#ffffff; --text:#777777; }</style></head></html>");
  const r = run("--tokens", page, "--fg", "text", "--bg", "bg");
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /4\.47:1/);
});

test("an error names the parts that were not read, because they can be the reason", () => {
  const css = tmp("t.css", "// Brand\n:root{--text:#777;--bg:#fff} .x{--gap:4px}");
  for (const extra of [[], ["--selector", ".dark"]]) {
    const r = run("--tokens", css, "--fg", "text", "--bg", "bg", ...extra);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /NOT READ: \d part\(s\)[\s\S]*\/\/ Brand :root/);
  }
});

test("the result says when a theme is read as if it sits on the root element", () => {
  // Chromium shows #333 on #000 in .card, because the alias is filled in on :root.
  const css = ":root{--text:#333;--bg:#fff;--title:var(--text)} .card{--text:#eee;--bg:#000}";
  const alias = run("--tokens", tmp("t.css", css), "--fg", "title", "--bg", "bg");
  assert.match(alias.stdout, /Read as if on the root element: `\.card`\..*alias defined in :root \(--title\) keeps its :root value/);
  assert.deepEqual(JSON.parse(run("--tokens", tmp("t.css", css), "--fg", "title", "--bg", "bg", "--json").stdout).readAsRoot, { themes: [".card"], tokens: ["--title"] });
  assert.doesNotMatch(check(css).stdout, /root element/, "a pair without an alias");
  const onRoot = run("--tokens", tmp("t.css", css.replace(".card", ":root.dark")), "--fg", "title", "--bg", "bg");
  assert.doesNotMatch(onRoot.stdout, /root element/);
  assert.match(run("--help").stdout, /as if it sits on the root element/);
});

test("a failing dark theme behind a mixin is not a pass", () => {
  // 1.3.0 reported 2.81:1. Read as a theme of its own, the mixin hid that pair with exit 0.
  const dark = (call) => `:root { --text: #767676; --bg: #ffffff; }\n.dark { --bg: #000000; ${call} }`;
  for (const [name, css] of [
    ["m.scss", `@mixin muted { --text: #555555; }\n${dark("@include muted;")}`],
    ["m.scss", `%muted { --text: #555555; }\n${dark("@extend %muted;")}`],
    ["m.less", `.muted() { --text: #555555; }\n${dark(".muted();")}`],
    ["m.scss", dark("@include themes.muted;")],
  ]) {
    const args = ["--tokens", tmp(name, css), "--fg", "text", "--bg", "bg"];
    const r = run(...args);
    assert.equal(r.status, 2, css);
    assert.match(r.stdout, /NOT READ: 1 part\(s\)[\s\S]*muted/);
    assert.equal(JSON.parse(run(...args, "--json").stdout).complete, false);
  }
});

test("the result names what was not followed and files without tokens, with the same exit code", () => {
  const args = ["--tokens", tmp("m1.css", ":root{--text:#767676;--bg:#fff}"), "--tokens", tmp("m2.css", '@import "./dark-tokens.css";'), "--fg", "text", "--bg", "bg"];
  const r = run(...args);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Not followed: @import "\.\/dark-tokens\.css" in \S*m2\.css\./);
  assert.match(r.stdout, /No tokens in \S*m2\.css\./);
  const json = JSON.parse(run(...args, "--json").stdout);
  assert.match(json.notFollowed.join(), /m2\.css: @import "\.\/dark-tokens\.css"$/);
  assert.match(json.noTokens.join(), /m2\.css$/);
  assert.equal(json.complete, true);
  // It can be the reason of an error.
  const alone = run("--tokens", tmp("m2.css", '@import "./dark-tokens.css";'), "--fg", "text", "--bg", "bg");
  assert.equal(alone.status, 2);
  assert.match(alone.stderr, /No foreground tokens match text[\s\S]*Not followed: .*dark-tokens\.css[\s\S]*No tokens in/);
  assert.doesNotMatch(check(":root{--text:#111;--bg:#fff}").stdout, /Not followed|No tokens/);
});

test("a glob that matches no token stops the command, also next to one that does", () => {
  const css = tmp("t.css", ":root{--text:#767676;--text-size:14px;--bg:#fff}");
  const r = run("--tokens", css, "--fg", "text", "--bg", "bg", "--bg", "surfce-*", "--bg", "b*");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /No background tokens match surfce-\*\n/);
  const both = run("--tokens", css, "--fg", "text", "--fg", "txt", "--fg=--ink-*", "--bg", "bgg");
  assert.equal(both.status, 2);
  assert.match(both.stderr, /No foreground tokens match txt, --ink-\*\n.*No background tokens match bgg\n/);
  // A glob that matches only sizes matches something, and the result names them.
  const size = run("--tokens", css, "--fg", "text", "--fg", "text-size", "--bg", "bg");
  assert.equal(size.status, 0, size.stderr);
  assert.match(size.stdout, /Ignored 1 matching token\(s\).*--text-size/);
});

test("the result says when :root beats a theme on the root element", () => {
  // Chromium shows #555 on #111 for <html class="dark">, and #eee on #111 for .dark below it.
  const css = ".dark{--text:#eee;--bg:#000} :root{--text:#555;--bg:#fff} .dark{--bg:#111}";
  const r = check(css);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Beaten by :root on the root element itself: `\.dark`\. A :root rule for --text wins there/);
  assert.deepEqual(r.json.rootWins, { themes: [".dark"], tokens: ["--text"] });
  const usual = check(":root{--text:#555;--bg:#fff} .dark{--text:#eee;--bg:#000}");
  assert.doesNotMatch(usual.stdout, /Beaten/);
  assert.deepEqual(usual.json.rootWins, { themes: [], tokens: [] });
  assert.match(run("--help").stdout, /a :root rule that comes later or is more specific wins/);
});

test("an alias of an outer theme keeps the color it has there", () => {
  const css = tmp("t.css", ":root{--text:#111;--bg:#fff;--title:var(--text)} .dark{--text:#ccc;--bg:#000;--title:var(--text)} .dark .card{--text:#111;--bg:#ddd}");
  const r = run("--tokens", css, "--fg", "title", "--bg", "bg", "--json");
  assert.equal(r.status, 1, "1.18:1 in the card, 13.90:1 with the --text of the card");
  assert.deepEqual(colors(JSON.parse(r.stdout))[2], [".dark .card", "#cccccc", "#dddddd", false]);
});

test("a pairs file is checked in every theme, with the backdrop of that theme", () => {
  const css = tmp("t.css", ":root{--text:#111;--veil:rgb(255 255 255 / 0.1);--page:#fff} .dark{--text:#eee;--page:#000}");
  const pairs = tmp("p.json", '[{"fg":"text","bg":"veil","backdrop":"page"},{"fg":"#777","bg":"#fff","note":"literal"}]');
  const d = JSON.parse(run("--tokens", css, "--pairs", pairs, "--json").stdout);
  assert.deepEqual(d.pairs.map((p) => [p.themes.join(), p.resolvedBackground]), [["base", "#ffffff"], [".dark", "#1a1a1a"], ["base,.dark", "#ffffff"]]);
  const flag = JSON.parse(run("--tokens", css, "--fg", "text", "--bg", "veil", "--backdrop", "page", "--json").stdout);
  assert.deepEqual(flag.pairs.map((p) => p.resolvedBackground), ["#ffffff", "#1a1a1a"]);
});

test("HSL channels are read only in the form that has one meaning", () => {
  const css = ":root{--bg:0 0% 100%;--text:222.2 84% 4.9%} .dark{--bg:222.2 84% 4.9%;--text:210 40% 98%}";
  const r = check(css);
  assert.equal(r.status, 0, r.stdout);
  assert.deepEqual(r.json.pairs.map((p) => p.resolvedForeground + p.resolvedBackground), ["#020817#ffffff", "#f8fafc#020817"]);
  assert.match(r.stdout, /Read as hsl\(\): --text, --bg/);
  for (const text of ["255 255 255", "0.21 0.034 264.665", "0 0 100%", "0% 0% 100%", "0 0% 100% / 0.5", "0 0% 120%", "400 10% 10%", "0 0% 100% 5%", "0, 0% 100%"]) {
    const bad = run("--tokens", tmp("t.css", `:root{--text:${text};--bg:#fff}`), "--fg", "text", "--bg", "bg");
    assert.equal(bad.status, 2, text);
  }
});

test("JSON token files have one theme and keep their output", () => {
  const f = tmp("t.json", JSON.stringify({ text: { $value: "#111" }, bg: { $value: "0 0% 100%" } }));
  const r = run("--tokens", f, "--fg", "text", "--bg", "bg");
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /Theme/);
});

test("a selector with a pipe does not break the table", () => {
  const r = check(':root{--text:#111;--bg:#fff} [lang|="de"]{--text:#222}');
  assert.match(r.stdout, /`\[lang\\\|="de"\]`/);
});

test("a pairs file without tokens lists the colors it could not read", () => {
  const r = run("--pairs", tmp("p.json", '[{"fg":"#111","bg":"#fff"},{"fg":"nope","bg":"#fff"}]'));
  assert.equal(r.status, 2);
  assert.match(r.stdout, /Checked 1 pair/);
  assert.match(r.stdout, /- nope on #fff: Cannot read color "nope"/);
});

test("with one file per theme the result says which values were not checked", () => {
  const failing = tmp("light.css", ":root{--text:#999;--bg:#fff;--gap:8px}");
  const passing = tmp("dark.css", ":root{--text:#eee;--bg:#000;--gap:8px}");
  const pair = ["--fg", "text", "--bg", "bg"];
  const both = (one, two) => run("--tokens", tmp("one.css", one), "--tokens", tmp("two.css", two), ...pair).stdout;
  const r = run("--tokens", failing, "--tokens", passing, ...pair);
  assert.equal(r.status, 0, "the later file wins, as before");
  assert.match(r.stdout, /--text, --bg: the value in \S*dark\.css counts, so the one in \S*light\.css was not checked\. .* without \S*dark\.css\./);
  assert.equal(run("--tokens", failing, ...pair).status, 1);
  const json = JSON.parse(run("--tokens", failing, "--tokens", passing, ...pair, "--json").stdout);
  assert.deepEqual(json.replaced, [{ file: failing, by: passing, names: ["--text", "--bg"] }]);
  // The earlier file can win the cascade. Then the later one was not checked.
  for (const later of ["@layer theme{:root{--text:#555;--bg:#111}}", "@theme{--text:#555;--bg:#111}"]) {
    assert.match(both(":root{--text:#999;--bg:#fff}", later), /the value in \S*one\.css counts, so the one in \S*two\.css was not checked/, later);
  }
  // Through an alias, in a pairs file and in JSON.
  assert.match(both(":root{--g:#111;--text:var(--g);--bg:#fff}", ":root{--g:#222}"), /^--g: the value in/m);
  const pairs = tmp("pairs.json", '[{"fg":"text","bg":"bg"}]');
  assert.match(run("--tokens", failing, "--tokens", passing, "--pairs", pairs).stdout, /was not checked/);
  const dtcg = (text, bg) => JSON.stringify({ c: { $type: "color", text: { $value: text }, bg: { $value: bg } } });
  const files = ["--tokens", tmp("l.json", dtcg("#999999", "#ffffff")), "--tokens", tmp("d.json", dtcg("#eeeeee", "#111111"))];
  assert.match(run(...files, "--fg", "c.text", "--bg", "c.bg").stdout, /c\.text, c\.bg: the value in \S*d\.json counts/);
});

test("a second token file that replaces nothing the pairs use is not mentioned", () => {
  const base = ":root{--g:#111;--text:var(--g);--bg:#fff;--brand:#0b5fff;--gap:8px}";
  for (const other of [
    ".dark{--g:#fff;--bg:#000}", // a theme of its own
    ":root{--more:#222}",
    ":root{--brand:#7c3aed;--gap:4px}", // nothing the pair uses
    ":root{--g:#111111;--text:var( --g );--bg:rgb(255 255 255)}", // the same colors
    base,
  ]) {
    const r = run("--tokens", tmp("a.css", base), "--tokens", tmp("b.css", other), "--fg", "text", "--bg", "bg");
    assert.doesNotMatch(r.stdout, /was not checked/, other);
  }
});

test("modes inside a DTCG file are not read, and never pass", () => {
  const $extensions = (modes) => ({ "com.example": { modes } });
  const file = (modes, value = "#111111", $type = "color") =>
    tmp("t.json", JSON.stringify({ ink: { $value: "#111111", $type: "color" }, c: { text: { $value: value, $type, $extensions: $extensions(modes) }, bg: { $value: "#ffffff", $type: "color" } } }));
  const check = (...args) => run("--tokens", file(...args), "--fg", "c.text", "--bg", "c.bg");
  for (const args of [
    [{ light: "#111111", dark: "#6b7280" }],
    [{ Dark: { $value: "#6b7280" } }],
    [{ Dark: { r: 0.9, g: 0.9, b: 0.9 } }],
    [{ light: "{ink}", dark: "{c.bg}" }, "{ink}", undefined], // an alias has the type of its target
    [{ dark: "{gone}" }],
  ]) {
    const r = check(...args);
    assert.equal(r.status, 2, JSON.stringify(args));
    assert.match(r.stdout, /NOT READ[\s\S]*the modes in \$extensions of c\.text/);
  }
  // The same color in another notation, and what is not a color.
  for (const modes of [undefined, {}, { Light: "#111" }, { Light: "rgb(17, 17, 17)" }, { Light: "{ink}" }, { Light: null }, ["Light", "Dark"], { "1:0": "Light" }]) {
    assert.equal(check(modes).status, 0, JSON.stringify(modes));
  }
});
