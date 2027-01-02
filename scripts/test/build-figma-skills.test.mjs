import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { formatRatio, parseColor, wcagRatio } from "../lib/color.mjs";
import { compareProportions, sampleRatioMismatch, sampleSizePerArm, wilsonInterval } from "../lib/stats.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const BUILD = join(ROOT, "scripts", "build-figma-skills.mjs");
const made = [];
after(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));

const FOOTER = "*UX Grandmaster for Figma 1.0.0. Open source under the MIT license.*";
const skill = (name, { description = "Reviews the selected screen. Use when someone asks for a review.", body = "" } = {}) =>
  `---\nname: ${name}\ndescription: ${description}\n---\n\n# Review a screen\n\nWhat the user gets.\n\n## When to use\n\n- When a screen needs a review.\n\n{{shared:working-in-figma}}\n\n${body}\n## What this skill does not do\n\n- It does not fix the design.\n\n{{shared:footer}}\n`;

// A small Figma edition in a temporary folder, changed the way a mistake would change it.
function edition(files, { shared = {}, listing } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "uxg-figma-"));
  made.push(dir);
  mkdirSync(join(dir, "figma", "src", "_shared"), { recursive: true });
  const blocks = { "working-in-figma": "## Working in Figma\n\n1. Work on what the user selected.", footer: FOOTER, ...shared };
  for (const [name, text] of Object.entries(blocks)) writeFileSync(join(dir, "figma", "src", "_shared", `${name}.md`), text + "\n");
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, "figma", "src", `${name}.md`), text);
  if (listing) writeFileSync(join(dir, "figma", "listing.json"), JSON.stringify(listing));
  return dir;
}
function run(dir, ...flags) {
  const r = spawnSync("node", [BUILD, "--root", dir, ...flags], { encoding: "utf8" });
  return { status: r.status, out: r.stdout + r.stderr };
}
const fails = (name, pattern, files, options) =>
  test(name, () => {
    const r = run(edition(files, options));
    assert.equal(r.status, 1, r.out);
    assert.match(r.out, pattern);
  });

test("the repository's Figma skills are built from their sources and pass every check", () => {
  const r = spawnSync("node", [BUILD, "--check"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

// "Never state a number you did not measure" holds for the skills' own examples too:
// every "#aaaaaa on #bbbbbb ... 4.54:1" in a skill is computed again with the helper.
test("every contrast ratio that a Figma skill states is the one the helper computes", () => {
  const dir = join(ROOT, "figma", "skills");
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".md")) : [];
  const wrong = [];
  let found = 0;
  for (const f of files) {
    const text = readFileSync(join(dir, f), "utf8");
    // Two ways to write it: "#aaa on #bbb: 4.54:1" and "4.54:1 in Light (#aaa on #bbb)".
    for (const m of text.matchAll(/(#[0-9a-fA-F]{6}) on (#[0-9a-fA-F]{6})/g)) {
      const before = text.slice(Math.max(0, m.index - 40), m.index);
      const after = text.slice(m.index + m[0].length, m.index + m[0].length + 60);
      const inBrackets = /\($/.test(before) && /^\)/.test(after);
      const said = inBrackets
        ? before.match(/(\d{1,2}\.\d{2}):1[^#\n(]{0,30}\($/)
        : after.match(/^[^#\n]{0,60}?(\d{1,2}\.\d{2}):1/);
      if (!said) continue;
      found++;
      const ratio = formatRatio(wcagRatio(parseColor(m[1]), parseColor(m[2])));
      if (ratio !== Number(said[1]).toFixed(2)) wrong.push(`${f}: ${m[1]} on ${m[2]} is ${ratio}:1, the text says ${said[1]}:1`);
    }
  }
  assert.deepEqual(wrong, []);
  if (files.length) assert.ok(found >= 3, `only ${found} ratios found; the pattern of this test no longer matches the texts`);
});

// The criteria of WCAG 2.2, from W3C's own repository. A skill that names a criterion
// must use a number that exists, and the criterion's own name when it writes a name.
const WCAG = JSON.parse(readFileSync(join(ROOT, "scripts", "test", "fixtures", "wcag22-criteria.json"), "utf8")).criteria;
const WCAG_BY_NUM = new Map(WCAG.map((c) => [c.num, c]));
const plain = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

test("every WCAG criterion that a Figma skill names exists in WCAG 2.2, with its own name", () => {
  const dir = join(ROOT, "figma", "skills");
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".md")) : [];
  const names = WCAG.map((c) => ({ num: c.num, name: plain(c.name) })).sort((a, b) => b.name.length - a.name.length);
  const wrong = [];
  let found = 0;
  for (const f of files) {
    const text = readFileSync(join(dir, f), "utf8");
    for (const m of text.matchAll(/(?<![\d.#])([1-4]\.[1-5]\.\d{1,2})(?![\d.]|:1| px| pt)/g)) {
      found++;
      const c = WCAG_BY_NUM.get(m[1]);
      if (!c) { wrong.push(`${f}: ${m[1]} is not a criterion of WCAG 2.2`); continue; }
      if (c.removed) { wrong.push(`${f}: ${m[1]} ${c.name} was removed in WCAG 2.2`); continue; }
      // When the words after the number are the full name of some criterion, it must be this one.
      const after = plain(text.slice(m.index + m[1].length, m.index + m[1].length + 80));
      const said = names.find((n) => after.startsWith(n.name));
      // "2.1.1, 2.1.2 Keyboard" is a label for two criteria: the name may be that of the one before.
      const listed = (text.slice(Math.max(0, m.index - 40), m.index).match(/(?:[1-4]\.[1-5]\.\d{1,2}(?:, | and ))+$/) || [""])[0];
      if (said && said.num !== m[1] && !plain(c.name).startsWith(said.name) && !listed.includes(said.num)) {
        wrong.push(`${f}: ${m[1]} is "${c.name}", the text names "${WCAG_BY_NUM.get(said.num).name}"`);
      }
    }
  }
  assert.deepEqual(wrong, []);
  if (files.length) assert.ok(found >= 20, `only ${found} criteria found; the pattern of this test no longer matches the texts`);
});

test("the accessibility skill sorts each of the 55 A and AA criteria into one group", () => {
  const file = join(ROOT, "figma", "skills", "uxg-accessibility.md");
  if (!existsSync(file)) return;
  const text = readFileSync(file, "utf8");
  const start = text.indexOf("## The 55 criteria in a design");
  const end = text.indexOf("## Results and verdict");
  assert.ok(start > 0 && end > start, "the section with the three groups was renamed; update this test");
  const need = new Set(WCAG.filter((c) => c.level === "A" || c.level === "AA").map((c) => c.num));
  assert.equal(need.size, 55);
  const seen = new Map();
  const twice = [];
  for (const group of text.slice(start, end).split(/\n### /).slice(1)) {
    const title = group.split("\n")[0];
    const nums = new Set([...group.matchAll(/(?<![\d.])([1-4]\.[1-5]\.\d{1,2})(?![\d.])/g)].map((m) => m[1]));
    for (const [, lo, hi] of group.matchAll(/([1-4]\.[1-5]\.\d{1,2}) to ([1-4]\.[1-5]\.\d{1,2})/g)) {
      const base = lo.slice(0, lo.lastIndexOf("."));
      for (let k = Number(lo.split(".")[2]); k <= Number(hi.split(".")[2]); k++) nums.add(`${base}.${k}`);
    }
    for (const n of nums) {
      if (!need.has(n)) continue;
      if (seen.has(n)) twice.push(`${n} is in "${seen.get(n)}" and in "${title}"`);
      seen.set(n, title);
    }
  }
  assert.deepEqual(twice, []);
  assert.deepEqual([...need].filter((n) => !seen.has(n)), []);
});

// The measurement skill carries a table for agents that cannot calculate. Every cell,
// and the values it gives to check a calculation tool, come from the helper's own code.
test("the sample sizes and the A/B check values in the measurement skill are the helper's", () => {
  const file = join(ROOT, "figma", "skills", "uxg-metrics.md");
  if (!existsSync(file)) return;
  const text = readFileSync(file, "utf8");
  const num = (t) => Number(t.replace(/,/g, ""));
  const head = text.match(/\| Baseline \|([^\n]+)\|\n/);
  assert.ok(head, "the sample size table was renamed; update this test");
  const points = head[1].split("|").map((c) => Number(c.match(/(\d+(?:\.\d+)?) point/)[1]));
  const wrong = [];
  let cells = 0;
  for (const row of text.matchAll(/^\| (\d+)% \|([^\n]+)\|$/gm)) {
    const base = Number(row[1]) / 100;
    row[2].split("|").forEach((cell, i) => {
      cells++;
      const want = sampleSizePerArm(base, base + points[i] / 100);
      if (num(cell.trim()) !== want) wrong.push(`${row[1]}% and ${points[i]} points: the helper gives ${want}, the table says ${cell.trim()}`);
    });
  }
  assert.ok(cells >= 20, `only ${cells} cells found`);
  const check = text.match(/(\d+)% to (\d+)% must give ([\d,]+)/);
  assert.ok(check, "the check value for the sample size formula is gone");
  if (sampleSizePerArm(check[1] / 100, check[2] / 100) !== num(check[3])) wrong.push(`${check[1]}% to ${check[2]}%: the helper gives ${sampleSizePerArm(check[1] / 100, check[2] / 100)}`);

  const ab = text.match(/control ([\d,]+) users and ([\d,]+) conversions, variant ([\d,]+) and ([\d,]+) must give[^\n]*/);
  assert.ok(ab, "the check values for the A/B readout are gone");
  const [n1, x1, n2, x2] = ab.slice(1, 5).map(num);
  const line = ab[0].replace(/\u2212/g, "-");
  const r = compareProportions(x1, n1, x2, n2);
  const pc = (v) => (v * 100).toFixed(2);
  const w1 = wilsonInterval(x1, n1);
  const w2 = wilsonInterval(x2, n2);
  const expected = [
    `p = ${sampleRatioMismatch(n1, n2).p.toFixed(3)}`,
    `${pc(x1 / n1)}% (${pc(w1.low)}% to ${pc(w1.high)}%)`,
    `${pc(x2 / n2)}% (${pc(w2.low)}% to ${pc(w2.high)}%)`,
    `+${pc(x2 / n2 - x1 / n1)} points (${pc(r.interval.low)} to +${pc(r.interval.high)})`,
    `+${(((x2 / n2) / (x1 / n1) - 1) * 100).toFixed(1)}%`,
    `z = ${r.z.toFixed(2)}`,
    `p = ${r.p.toFixed(4)}`,
  ];
  for (const e of expected) if (!line.includes(e)) wrong.push(`the A/B check line does not hold "${e}"`);
  assert.deepEqual(wrong, []);
});

test("a source is built with its shared blocks filled in", () => {
  const dir = edition({ "uxg-review": skill("uxg-review") });
  const r = run(dir);
  assert.equal(r.status, 0, r.out);
  const built = readFileSync(join(dir, "figma", "skills", "uxg-review.md"), "utf8");
  assert.match(built, /## Working in Figma\n\n1\. Work on what the user selected\./);
  assert.ok(built.trimEnd().endsWith(FOOTER));
  assert.doesNotMatch(built, /\{\{/);
  assert.equal(run(dir, "--check").status, 0);
});

test("--check writes nothing and fails when a built file is out of date", () => {
  const dir = edition({ "uxg-review": skill("uxg-review") });
  assert.equal(run(dir).status, 0);
  writeFileSync(join(dir, "figma", "src", "uxg-review.md"), skill("uxg-review", { body: "## Steps\n\n1. Look at the screen.\n" }));
  const r = run(dir, "--check");
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /uxg-review\.md: out of date/);
  assert.doesNotMatch(readFileSync(join(dir, "figma", "skills", "uxg-review.md"), "utf8"), /Look at the screen/);
});

test("a built file with no source is reported", () => {
  const dir = edition({ "uxg-review": skill("uxg-review") });
  mkdirSync(join(dir, "figma", "skills"), { recursive: true });
  writeFileSync(join(dir, "figma", "skills", "uxg-old.md"), "old");
  const r = run(dir);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /uxg-old\.md: no source/);
});

fails("an unknown shared block", /no shared block "severity"/, { "uxg-review": skill("uxg-review", { body: "{{shared:severity}}\n" }) });
fails("a name that is not the file name", /name "uxg-other" is not the file name/, { "uxg-review": skill("uxg-other") });
fails("a name outside the family", /must start with "uxg-"/, { critique: skill("critique") });
fails("a name Figma would refuse", /not a valid Figma skill name/, { "uxg-Review": skill("uxg-Review") });
fails("an extra frontmatter field", /name, then description, and nothing else/, {
  "uxg-review": skill("uxg-review").replace("---\n\n#", "license: MIT\n---\n\n#"),
});
fails("a description over Figma's limit", /description has 1030 characters/, { "uxg-review": skill("uxg-review", { description: "x".repeat(1030) }) });
fails("a description that breaks the YAML", /must be wrapped in double quotes/, {
  "uxg-review": skill("uxg-review", { description: "Reviews a screen. Use when: someone asks." }),
});
fails("two skills with one description", /same description as/, { "uxg-review": skill("uxg-review"), "uxg-audit": skill("uxg-audit") });
fails("a file over Figma's size limit", /built file is \d+ bytes; Figma allows 65536/, {
  "uxg-review": skill("uxg-review", { body: "## Steps\n\n" + "Look at the screen and write down what you see. ".repeat(1400) + "\n" }),
});
fails("a missing required section", /no "## What this skill does not do" section/, {
  "uxg-review": skill("uxg-review").replace("## What this skill does not do", "## Limits"),
});
fails("a missing footer", /last line must be the shared footer/, { "uxg-review": skill("uxg-review").replace("{{shared:footer}}\n", "") });
fails("an em dash", /contains an em dash/, { "uxg-review": skill("uxg-review", { body: "Look \u2014 then report.\n" }) });
fails("a hype word", /hype word "seamless"/, { "uxg-review": skill("uxg-review", { body: "A seamless review.\n" }) });
fails("the helper that Figma does not have", /names the uxg helper/, { "uxg-review": skill("uxg-review", { body: "Run `uxg contrast`.\n" }) });
fails("a subagent", /names subagents/, { "uxg-review": skill("uxg-review", { body: "Start a subagent.\n" }) });
fails("a project file", /points to a project file/, { "uxg-review": skill("uxg-review", { body: "Read design/brief.md first.\n" }) });
fails("another product", /names another product/, { "uxg-review": skill("uxg-review", { body: "Works in Claude too.\n" }) });
fails("a web address", /holds a web address/, { "uxg-review": skill("uxg-review", { body: "See https://example.com for more.\n" }) });
fails("a tool the Figma server does not have", /`figma_get_selection` is not a tool/, {
  "uxg-review": skill("uxg-review", { body: "Call `figma_get_selection` first.\n" }),
});
fails("a skill that is not in the edition", /\/uxg-missing is not a skill/, {
  "uxg-review": skill("uxg-review", { body: "Next, if you have it: `/uxg-missing`.\n" }),
});
fails("a verdict that claims conformance", /gives the verdict/, { "uxg-review": skill("uxg-review", { body: "**Meets WCAG 2.2 AA**\n" }) });
fails("an open code fence", /code fence is not closed/, { "uxg-review": skill("uxg-review", { body: "```\nresult\n" }) });

test("a real tool name and a real skill name pass", () => {
  const r = run(
    edition({
      "uxg-review": skill("uxg-review", { body: "When you have `get_screenshot`, use it. Next, if you have it: `/uxg-audit`.\n" }),
      "uxg-audit": skill("uxg-audit", { description: "Audits the selected screen. Use when someone asks for an audit." }),
    }),
  );
  assert.equal(r.status, 0, r.out);
});

const LAST_LINE = "Part of UX Grandmaster for Figma. Open source under the MIT license.";
const describe = (text) => `${text} ${"It lists each finding with a fix. ".repeat(14)}\n\n${LAST_LINE}`;
const entry = {
  title: "Review a screen",
  tagline: "A ranked review of the selected screen",
  description: describe("Reviews a screen."),
  category: "Critique",
  examplePrompts: ["/uxg-review this screen", "/uxg-review the checkout flow", "/uxg-review chat only"],
  thumbnailIdea: "A phone screen with a report frame beside it.",
};
test("a complete listing passes", () => {
  const r = run(edition({ "uxg-review": skill("uxg-review") }, { listing: { "uxg-review": entry } }));
  assert.equal(r.status, 0, r.out);
});
fails("a skill with no listing entry", /no entry for uxg-review/, { "uxg-review": skill("uxg-review") }, { listing: {} });
fails("a listing entry with no skill", /entry "uxg-gone" has no skill/, { "uxg-review": skill("uxg-review") }, { listing: { "uxg-review": entry, "uxg-gone": entry } });
fails("a listing with a web address", /holds a web address/, { "uxg-review": skill("uxg-review") }, {
  listing: { "uxg-review": { ...entry, description: describe("More at https://example.com") } },
});
fails("a tagline that is too long", /tagline is longer than 80/, { "uxg-review": skill("uxg-review") }, {
  listing: { "uxg-review": { ...entry, tagline: "x".repeat(81) } },
});
fails("an example prompt for another command", /does not start with \/uxg-review/, { "uxg-review": skill("uxg-review") }, {
  listing: { "uxg-review": { ...entry, examplePrompts: ["/uxg-review this screen", "review this screen", "/uxg-review chat only"] } },
});
fails("a hype word in an example prompt", /hype word/, { "uxg-review": skill("uxg-review") }, {
  listing: { "uxg-review": { ...entry, examplePrompts: ["/uxg-review and make it seamless", "/uxg-review this screen", "/uxg-review chat only"] } },
});
fails("a title that is too long", /title is longer than 40/, { "uxg-review": skill("uxg-review") }, {
  listing: { "uxg-review": { ...entry, title: "x".repeat(41) } },
});
fails(
  "two skills with the same title",
  /have the same title/,
  { "uxg-review": skill("uxg-review"), "uxg-audit": skill("uxg-audit", { description: "Audits the selected screen. Use when someone asks for an audit." }) },
  { listing: { "uxg-review": entry, "uxg-audit": { ...entry, examplePrompts: ["/uxg-audit a", "/uxg-audit b", "/uxg-audit c"] } } },
);
fails("a description that is too short", /description has \d+ characters; it needs 500 to 900/, { "uxg-review": skill("uxg-review") }, {
  listing: { "uxg-review": { ...entry, description: `Reviews a screen.\n\n${LAST_LINE}` } },
});
fails("a description without the closing line", /does not end with/, { "uxg-review": skill("uxg-review") }, {
  listing: { "uxg-review": { ...entry, description: describe("Reviews a screen.").replace(LAST_LINE, "The end of the text.") } },
});
fails("a listing with two example prompts", /needs three example prompts, it has 2/, { "uxg-review": skill("uxg-review") }, {
  listing: { "uxg-review": { ...entry, examplePrompts: ["/uxg-review this screen", "/uxg-review chat only"] } },
});
fails("a listing with no thumbnail idea", /has no thumbnailIdea/, { "uxg-review": skill("uxg-review") }, {
  listing: { "uxg-review": { ...entry, thumbnailIdea: "" } },
});
