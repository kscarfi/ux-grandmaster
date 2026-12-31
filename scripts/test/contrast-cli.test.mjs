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
