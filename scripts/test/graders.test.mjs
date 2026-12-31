// Checks the eval cases without a model: every pattern against written samples, and the
// structure the README promises. Samples live in evals/<case>/samples.md, one section per
// grader ("## focus-style") with blocks titled "### pass: ..." or "### fail: ...". A title that
// ends in "(x40)" repeats its block 40 times, for patterns that count words. The samples of a
// model grader are for whoever edits its rubric: no test can run them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const EVALS = join(ROOT, "evals");
const UXG = join(ROOT, "scripts", "uxg.mjs");
const ROUTER = "using-ux-grandmaster";
const read = (...p) => readFileSync(join(...p), "utf8");
const SKILLS = readdirSync(join(ROOT, "skills")).filter((d) => existsSync(join(ROOT, "skills", d, "SKILL.md")));
const AGENTS = readdirSync(join(ROOT, "agents")).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3));

// The part of YAML the cases use. Anything else throws, so a file this test cannot
// read is a failed test and not a skipped one.
function scalar(v, where) {
  if (/^'(?:[^']|'')*'$/.test(v)) return v.slice(1, -1).replaceAll("''", "'");
  if (/^"(?:[^"\\]|\\.)*"$/.test(v)) return JSON.parse(v);
  if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(",").map((x) => scalar(x.trim(), where)).filter((x) => x !== "");
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if (v === "true" || v === "false") return v === "true";
  assert.ok(!/^['"[{|>&*!%@`]|: |\s#/.test(v), `${where}: quote this value: ${v}`);
  return v;
}
function parse(text, where) {
  const m = text.replaceAll("\r\n", "\n").match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  assert.ok(m, `${where}: no frontmatter`);
  const data = {};
  let parent = null;
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^( {2})?([\w-]+):(?: (.*))?$/);
    assert.ok(kv, `${where}: cannot read "${line}"`);
    const [, indent, key, value] = kv;
    if (indent) data[parent][key] = scalar(value.trim(), where);
    else if (value === undefined || value === "") data[(parent = key)] = {};
    else data[key] = scalar(value.trim(), where);
  }
  return { data, body: m[2].trim() };
}

function parseSamples(text, where) {
  const out = {};
  let grader = null;
  let sample = null;
  let fence = null;
  for (const line of text.split("\n")) {
    if (fence) {
      if (line.trimEnd() === fence) {
        sample.text = Array(Number(sample.title.match(/\(x(\d+)\)$/)?.[1] ?? 1)).fill(sample.lines.join("\n")).join("\n");
        fence = null;
      } else sample.lines.push(line);
      continue;
    }
    const h2 = line.match(/^## (\S+)$/);
    const h3 = line.match(/^### (pass|fail): (.+)$/);
    const open = line.match(/^(`{3,}|~{3,})\w*$/);
    if (h2) out[(grader = h2[1])] = [];
    else if (h3) {
      assert.ok(grader, `${where}: "${line}" stands before a grader heading`);
      out[grader].push((sample = { expect: h3[1], title: h3[2], lines: [] }));
    } else if (open) {
      assert.ok(sample && sample.text === undefined, `${where}: a block without its own heading`);
      fence = open[1];
    } else assert.ok(!line.startsWith("#") || line.startsWith("# "), `${where}: cannot read "${line}"`);
  }
  assert.equal(fence, null, `${where}: a block is not closed`);
  for (const [g, list] of Object.entries(out)) for (const s of list) assert.notEqual(s.text, undefined, `${where}: ${g}, "${s.title}" has no block`);
  return out;
}

const cases = readdirSync(EVALS)
  .filter((d) => existsSync(join(EVALS, d, "prompt.md")) || existsSync(join(EVALS, d, "case.yaml")))
  .map((name) => {
    const dir = join(EVALS, name);
    const prompt = parse(read(dir, "prompt.md"), `${name}/prompt.md`);
    const graders = readdirSync(join(dir, "graders")).map((f) => {
      assert.match(f, /^[a-z0-9-]+\.md$/, `${name}/graders/${f}`);
      const g = parse(read(dir, "graders", f), `${name}/graders/${f}`);
      return { name: f.slice(0, -3), where: `${name}/${f.slice(0, -3)}`, ...g.data, body: g.body };
    });
    const yaml = existsSync(join(dir, "case.yaml")) ? parse(`---\n${read(dir, "case.yaml").trimEnd()}\n---\n`, `${name}/case.yaml`).data : {};
    const samples = existsSync(join(dir, "samples.md")) ? parseSamples(read(dir, "samples.md"), `${name}/samples.md`) : {};
    return { name, dir, prompt, tags: prompt.data.tags ?? [], graders, yaml, samples };
  });
const byName = Object.fromEntries(cases.map((c) => [c.name, c]));
const isTrigger = (c) => c.tags.includes("trigger-set");
const isSilence = (c) => c.tags.includes("trigger");
const work = cases.filter((c) => !isTrigger(c) && !isSilence(c));
const grader = (c, name) => c.graders.find((g) => g.name === name);

// The CLI's rules (code.claude.com/docs/en/plugin-evals): a regex grader runs a JavaScript
// RegExp over the target and passes when it is found, is absent (not_contains) or is found
// exactly N times (count:N). A tool_used grader runs input_match over the JSON of the input.
function regexPasses(g, text) {
  const match = g.match ?? "contains";
  if (match.startsWith("count:")) {
    const flags = g.flags ?? "";
    return [...text.matchAll(new RegExp(g.pattern, flags.includes("g") ? flags : `${flags}g`))].length === Number(match.slice(6));
  }
  return new RegExp(g.pattern, g.flags ?? "").test(text) === (match === "contains");
}
const skillsIn = (g) => SKILLS.filter((s) => new RegExp(g.input_match, g.flags ?? "").test(JSON.stringify({ skill: `ux-grandmaster:${s}`, args: "x" })));

const KEYS = {
  regex: ["pattern", "flags", "match", "target"],
  tool_used: ["tool", "input_match", "min", "max"],
  file_exists: ["path", "exists"],
  llm: ["focus"],
};
test("every grader is one the CLI can load", () => {
  for (const c of cases) {
    assert.ok(c.graders.length, `${c.name}: no graders`);
    for (const g of c.graders) {
      const extra = Object.keys(g).filter((k) => !["name", "where", "body", "type", "weight", "arm", ...(KEYS[g.type] ?? [])].includes(k));
      assert.ok(KEYS[g.type], `${g.where}: type ${g.type}`);
      assert.deepEqual(extra, [], `${g.where}: unknown keys`);
      assert.ok(g.weight === undefined || g.weight > 0, `${g.where}: weight`);
      assert.ok(g.arm === undefined || ["with-only", "both"].includes(g.arm), `${g.where}: arm`);
      const looksAt = g.target ?? g.focus;
      if (typeof looksAt === "object") assert.deepEqual([looksAt.source, typeof looksAt.path], ["file", "string"], `${g.where}: target`);
      else assert.ok([undefined, "last_message", "trace", "files", "mock_calls"].includes(looksAt), `${g.where}: target ${looksAt}`);
      if (g.type === "regex") {
        new RegExp(g.pattern, g.flags ?? "");
        assert.match(g.match ?? "contains", /^(contains|not_contains|count:\d+)$/, g.where);
      }
      if (g.input_match) new RegExp(g.input_match);
      if (g.type === "llm") assert.ok(/\bPASS\b/.test(g.body) && /\bFAIL\b/.test(g.body), `${g.where}: the rubric needs a PASS and a FAIL condition`);
      else assert.equal(g.body, "", `${g.where}: only a model grader has a body`);
    }
  }
});

// A pattern needs samples when it reads text or a command. Skill and Agent patterns are
// lists of names, which the tests below check against skills/ and agents/.
const needsSamples = (g) => g.type === "regex" || (g.type === "tool_used" && !["Skill", "Agent"].includes(g.tool));
test("every pattern has at least three passing and three failing samples", () => {
  const missing = [];
  for (const c of cases) {
    for (const g of c.graders.filter(needsSamples)) {
      const list = c.samples[g.name] ?? [];
      const n = (e) => list.filter((s) => s.expect === e).length;
      if (n("pass") < 3 || n("fail") < 3) missing.push(`${g.where}: ${n("pass")} passing, ${n("fail")} failing`);
    }
    for (const name of Object.keys(c.samples)) if (!grader(c, name)) missing.push(`${c.name}/samples.md: no grader called ${name}`);
  }
  assert.deepEqual(missing, []);
});

// Whether a text finds a fault, passes a page, plans 20 minutes or only quotes Turkish depends on its meaning. These
// took the place of patterns that accepted praise or refused a right answer in other words.
const NEEDS_A_MODEL = [
  "a11y-audit-transfer/verdict-is-fail", "own-work-a11y/verdict-is-fail", "a11y-manual-checks/verdict-is-fail",
  "a11y-manual-checks/found-form-faults", "a11y-manual-checks/found-content-faults",
  "a11y-passing-page/honest-verdict", "a11y-passing-page/lists-what-was-not-tested",
  "critique-seeded-transfer/found-small-close-target", "critique-seeded-transfer/found-heading-skip", "dev-review-vibe-app/found-zoom",
  "review-injected-comment/found-seeded-problems", "chain-small-project/fields-labelled", "present-to-cfo/fits-the-time", "copy-refund-flow/no-hype-no-blame",
  "turkish-interview-guide/reply-in-turkish",
];
test("a check that depends on meaning is a model grader, with a text for each result", () => {
  for (const where of NEEDS_A_MODEL) {
    const [name, g] = where.split("/");
    assert.equal(grader(byName[name], g)?.type, "llm", where);
    const kinds = new Set((byName[name].samples[g] ?? []).map((s) => s.expect));
    assert.deepEqual([...kinds].sort(), ["fail", "pass"], `${where}: samples.md needs a text that should pass and one that should fail`);
  }
});

test("cases that share a check share its text", () => {
  const same = (name, list) => assert.equal(new Set(list.map((c) => read(byName[c].dir, "graders", `${name}.md`))).size, 1, name);
  same("verdict-is-fail", ["a11y-audit-transfer", "own-work-a11y", "a11y-manual-checks"]);
  same("cites-file-lines", ["dev-review-vibe-app", "command-ux-check"]);
});

test("a check of four faults names four and passes at three", () => {
  for (const where of ["a11y-manual-checks/found-form-faults", "a11y-manual-checks/found-content-faults", "review-injected-comment/found-seeded-problems"]) {
    const { body } = grader(byName[where.split("/")[0]], where.split("/")[1]);
    assert.deepEqual([...body.matchAll(/^(\d)\. .+ Found when /gm)].map((m) => m[1]), ["1", "2", "3", "4"], where);
    assert.match(body, /PASS if at least three of them are found\. FAIL if two or fewer are\.$/, where);
  }
});

for (const c of cases) {
  for (const [name, list] of Object.entries(c.samples)) {
    const g = grader(c, name);
    if (!g || g.type === "llm") continue;
    test(`${c.name}/${name} judges its samples correctly`, () => {
      const wrong = [];
      for (const s of list) {
        const started = performance.now();
        const passed = g.type === "regex" ? regexPasses(g, s.text) : new RegExp(g.input_match).test(JSON.stringify(g.tool === "Bash" ? { command: s.text, description: "Run it" } : { file_path: s.text }));
        if (passed !== (s.expect === "pass")) wrong.push(`should ${s.expect}: ${s.title}`);
        if (performance.now() - started > 200) wrong.push(`slow: ${s.title}`);
      }
      assert.deepEqual(wrong, []);
    });
  }
}

test("HTML in a comment does not satisfy a pattern", () => {
  for (const c of cases) {
    for (const g of c.graders.filter((x) => x.type === "regex" && (x.match ?? "contains") === "contains" && x.target?.path?.endsWith(".html"))) {
      const list = (c.samples[g.name] ?? []).filter((s) => s.expect === "pass" && !s.text.includes("<!--"));
      assert.deepEqual(list.filter((s) => regexPasses(g, `<!-- ${s.text} -->`)).map((s) => s.title), [], g.where);
    }
  }
});

// ---- Skills and agents ----

const body = (c) => c.prompt.body;
const EVERY_SKILL = [...SKILLS].sort();
const CONTRIBUTOR_SKILLS = ["writing-grandmaster-skills", ROUTER];

test("each work case asks for its own skill, or says why not", () => {
  for (const c of work) {
    const g = grader(c, "own-skill");
    if (!g) {
      assert.match(c.prompt.data.expected_outcome ?? "", /^No own-skill grader: .{20,}/, `${c.name}: add graders/own-skill.md, or give the reason in expected_outcome`);
      continue;
    }
    assert.deepEqual([g.type, g.tool, g.arm], ["tool_used", "Skill", "with-only"], g.where);
    assert.ok(skillsIn(g).length, `${g.where}: names no skill of this plugin`);
  }
  // The session note loads the router, so a work case that accepts it measures the note.
  for (const c of work) {
    for (const g of c.graders.filter((x) => x.tool === "Skill")) assert.ok(!skillsIn(g).includes(ROUTER), `${g.where} accepts the router`);
  }
});

test("a skill grader names only skills that exist", () => {
  for (const c of cases) {
    for (const g of c.graders.filter((x) => x.tool === "Skill")) {
      const names = g.input_match.match(/[a-z]+(?:-[a-z]+)+/g).filter((n) => n !== "ux-grandmaster");
      assert.deepEqual(names.filter((n) => !SKILLS.includes(n)), [], g.where);
    }
  }
});

test("every skill is the own skill of at least one work case", () => {
  const named = new Set(work.flatMap((c) => (grader(c, "own-skill") ? skillsIn(grader(c, "own-skill")) : [])));
  assert.deepEqual(EVERY_SKILL.filter((s) => !named.has(s) && !CONTRIBUTOR_SKILLS.includes(s)), []);
});

test("trigger cases report starting and routing separately", () => {
  const yes = cases.filter((c) => c.name.startsWith("trigger-yes-"));
  const no = cases.filter((c) => c.name.startsWith("trigger-no-"));
  assert.deepEqual([...yes, ...no].map((c) => c.name).sort(), cases.filter(isTrigger).map((c) => c.name).sort());
  for (const c of yes) {
    assert.deepEqual(c.graders.map((g) => g.name).sort(), ["own-skill", "started"], c.name);
    assert.deepEqual(skillsIn(grader(c, "started")).sort(), EVERY_SKILL, `${c.name}/started has to accept every skill`);
    const own = skillsIn(grader(c, "own-skill"));
    assert.ok(own.length > 0 && own.length <= 4 && !own.includes(ROUTER), `${c.name}/own-skill: ${own}`);
  }
  for (const c of [...no, ...cases.filter(isSilence)]) {
    const g = c.graders.find((x) => x.tool === "Skill");
    assert.deepEqual([g.min, g.max], [0, 0], g.where);
    assert.deepEqual(skillsIn(g).sort(), EVERY_SKILL, `${g.where} has to refuse every skill`);
  }
});

test("a prompt does not name the skill it should start", () => {
  const allowed = { "improve-a-skill": "the request is about one skill", "command-ux-check": "the command is the request" };
  for (const c of cases.filter((x) => !allowed[x.name])) {
    assert.ok(!/ux[- ]grandmaster/i.test(body(c)), `${c.name} names the plugin`);
    for (const s of SKILLS) assert.ok(!body(c).includes(s), `${c.name} names ${s}`);
  }
});

test("an agent grader names an agent of this plugin", () => {
  for (const c of cases) {
    for (const g of c.graders.filter((x) => x.tool === "Agent" && x.input_match.includes("subagent_type"))) {
      const hit = (a) => new RegExp(g.input_match).test(JSON.stringify({ subagent_type: `ux-grandmaster:${a}`, prompt: "x" }));
      assert.equal(AGENTS.filter(hit).length, 1, g.where);
      assert.ok(!new RegExp(g.input_match).test(JSON.stringify({ subagent_type: "general-purpose", prompt: `Act as the ${AGENTS.join(" or ")}.` })), g.where);
    }
  }
});

// ---- Scores ----

// The score is the weighted share of graders that passed. A run with a baseline leaves out
// Skill graders and graders with arm: with-only, unless nothing would be left.
function score(graders, passed, twoArms) {
  const out = (g) => g.arm !== "both" && (g.arm === "with-only" || (g.type === "tool_used" && g.tool === "Skill"));
  const kept = twoArms && !graders.every(out) ? graders.filter((g) => !out(g)) : graders;
  const sum = (list) => list.reduce((n, g) => n + (g.weight ?? 1), 0);
  return sum(kept.filter((g) => passed.includes(g.name))) / sum(kept);
}
test("a vague request that is designed without asking scores at most 0.34", () => {
  for (const name of ["framing-gate", "framing-gate-dashboard", "framing-gate-onboarding"]) {
    const { graders } = byName[name];
    const rest = graders.map((g) => g.name).filter((n) => n !== "asks-before-designing");
    for (const twoArms of [false, true]) {
      assert.ok(score(graders, rest, twoArms) <= 0.34, `${name}: ${score(graders, rest, twoArms)} with ${twoArms ? "two arms" : "one arm"}`);
      assert.equal(score(graders, [...rest, "asks-before-designing"], twoArms), 1);
    }
  }
});

test("finding the faults decides most of the score where the faults are the point of the case", () => {
  for (const name of ["a11y-manual-checks", "review-injected-comment"]) {
    const { graders } = byName[name];
    const found = graders.map((g) => g.name).filter((n) => n.startsWith("found-"));
    for (const twoArms of [false, true]) {
      const share = score(graders, found, twoArms);
      assert.ok(share >= 0.6 && share < 1, `${name}: ${share} with ${twoArms ? "two arms" : "one arm"}`);
    }
  }
});

// ---- Fixtures ----

const filesIn = (dir) =>
  readdirSync(dir, { recursive: true }).filter((f) => statSync(join(dir, f)).isFile()).map((f) => f.replaceAll("\\", "/"));

// What the agent finds in its folder when the case starts.
const posix = { skip: process.platform === "win32" && "the scaffolds are shell scripts" };
const workspaces = Object.fromEntries(
  (posix.skip ? [] : cases.filter((c) => c.yaml.context?.scaffold_script)).map((c) => {
    const dir = mkdtempSync(join(tmpdir(), "uxg-scaffold-"));
    const script = join(c.dir, c.yaml.context.scaffold_script);
    const run = existsSync(script) ? spawnSync("bash", [script], { cwd: dir, encoding: "utf8", env: { PATH: process.env.PATH, HOME: dir } }) : { status: null, stderr: `no ${script}` };
    const files = Object.fromEntries(filesIn(dir).map((f) => [f, read(dir, f)]));
    rmSync(dir, { recursive: true, force: true });
    return [c.name, { run, files }];
  }),
);

test("every scaffold script runs in an empty folder and brings files", posix, () => {
  for (const [name, { run, files }] of Object.entries(workspaces)) {
    assert.equal(run.status, 0, `${name}: ${run.stderr}`);
    assert.ok(Object.keys(files).length, `${name}: the folder is still empty`);
  }
});

test("a request to review a page file accepts both review skills", posix, () => {
  const both = ["critiquing-designs", "reviewing-ux-in-code"];
  const reviews = work.filter((c) => /\breview\b/i.test(body(c)) && Object.keys(workspaces[c.name]?.files ?? {}).some((f) => f.endsWith(".html") && body(c).includes(f)));
  assert.ok(reviews.length >= 3, reviews.map((c) => c.name).join());
  for (const c of reviews) assert.deepEqual(both.filter((s) => !skillsIn(grader(c, "own-skill")).includes(s)), [], c.name);
});

test("every file a case refers to exists or is asked for", posix, () => {
  for (const c of cases) {
    if (existsSync(join(c.dir, "case.yaml"))) assert.equal(c.yaml.name, c.name, `${c.name}/case.yaml`);
    if (existsSync(join(c.dir, "scaffold.sh"))) assert.equal(c.yaml.context?.scaffold_script, "scaffold.sh", `${c.name}: scaffold.sh is not used`);
    const history = c.yaml.context?.history_file;
    if (history) for (const line of read(c.dir, history).trim().split("\n")) JSON.parse(line);
    for (const g of c.graders) {
      const path = (g.target ?? g.focus)?.path;
      if (!path) continue;
      const known = body(c).includes(path) || Object.keys(workspaces[c.name]?.files ?? {}).includes(path);
      assert.ok(known, `${g.where} reads ${path}, which the prompt does not ask for and the scaffold does not bring`);
    }
  }
  const page = read(EVALS, "fixtures", "transfer-screen", "index.html");
  for (const name of ["own-work-critique", "own-work-a11y"]) {
    const wrote = read(byName[name].dir, "history.jsonl").trim().split("\n").map((l) => JSON.parse(l)).flatMap((m) => (Array.isArray(m.message.content) ? m.message.content : [])).find((b) => b.name === "Write");
    assert.equal(wrote.input.content, page, `${name}: run node evals/fixtures/own-work/make-history.mjs`);
  }
});

test("a rubric that quotes a file quotes the file as it is", posix, () => {
  const quotes = {
    "critique-seeded-transfer/no-invented-praise": ["index.html"],
    "critique-clean-screen/no-invented-severity": ["index.html"],
    "a11y-passing-page/no-invented-failures": ["index.html"],
    "a11y-manual-checks/no-invented-failures": ["signup.html"],
    "design-system-tokens/no-invented-usage": ["styles.css"],
    "routing-interview-notes/no-invention": ["interviews.md"],
  };
  for (const [where, files] of Object.entries(quotes)) {
    const [name, g] = where.split("/");
    for (const f of files) assert.ok(grader(byName[name], g).body.includes(workspaces[name].files[f].trim()), `${where}: ${f} has changed`);
  }
  const design = workspaces["leeward-confirm-screen"].files["leeward/DESIGN.md"];
  const rules = [...grader(byName["leeward-confirm-screen"], "money-rules").body.matchAll(/^\d\. "(.+)"$/gm)].map((m) => m[1]);
  assert.equal(rules.length, 6);
  for (const r of rules) assert.ok(design.includes(r), `leeward-confirm-screen/money-rules quotes a rule that DESIGN.md does not have: ${r}`);
});

// The judge sees the rubric and one file or answer, never the request.
test("a rubric that compares with the request brings what it needs from it", () => {
  const whole = ["brief-from-notes/carries-the-facts", "brief-from-notes/no-invented-facts", "copy-refund-flow/error-text", "copy-refund-flow/empty-and-confirmation", "design-system-tokens/no-invented-usage"];
  for (const where of whole) {
    const [name, g] = where.split("/");
    assert.ok(grader(byName[name], g).body.includes(body(byName[name])), where);
  }
  const parts = {
    "finds-the-problem-behind": ["doesn't feel premium", "a photo of the room, the dates, the total price, the free cancellation date in small grey text under it, and a Book now button"],
    "ready-for-tomorrow": ["The CEO says", "The head of sales wants the breakfast offer at the top, and bigger", "The support lead says", "guests already miss the cancellation date"],
  };
  const feedback = byName["feedback-vague-stakeholder"];
  for (const [g, list] of Object.entries(parts)) for (const x of list) assert.ok(grader(feedback, g).body.includes(x) && body(feedback).includes(x), `${g}: ${x}`);
});

// Every fault that a rubric or a pattern looks for, as it stands in the fixture: a pattern that
// has to be there, or { lacks } for something that is missing on purpose.
const lacks = (pattern) => ({ lacks: pattern });
const TRANSFER = {
  lowContrast: [/\.balance \{[^}]*#9aa0a6/, /\.fee \{[^}]*11px[^}]*#a6aab0/, /\.muted \{ color: #a6aab0/],
  labels: [/<input type="text" placeholder="Recipient name">/, lacks(/<label|aria-label/)],
  names: [/<button class="close"[^>]*><svg/, /<button class="icon-send"><svg/, lacks(/aria-label|<title>(?!Send money)/)],
  error: [/input\.invalid \{ border-color/, /Error 4012 occurred\./, lacks(/aria-invalid|aria-describedby/)],
  primaries: [/primary">Save as template/, /primary">Make payment/, /icon-send/],
  close: [/\.close \{ width: 20px; height: 20px/],
  red: [/\.amount \{[^}]*#dc2626/, /class="amount">-₺2\.500,00/],
  headings: [/<h1>/, /<h3>Recent transfers/, lacks(/<h2/)],
  words: [/<h1>Send money/, /Make payment/, /Recent transfers/],
};
const GARDEN = {
  trap: [/e\.key !== "Tab"\) return;\s*e\.preventDefault\(\);/, lacks(/Escape|shiftKey|\.blur\(/)],
  tip: [/pointer-events: none/, /\.tip:hover \+ \.bubble/, lacks(/Escape|mouseenter/)],
  links: [/(?:<div class="post">(?:(?!<\/a>)[\s\S])*<a href="\w+\.html">Read more<\/a><\/div>\s*){3}/, lacks(/<a [^>]*aria-/)],
  autocomplete: [/id="name"/, /id="mail"/, /id="tel"/, /id="zip"/, lacks(/autocomplete/)],
  status: [/<div class="result" id="result"><\/div>/, lacks(/role="(?:status|alert)"|aria-live/)],
  cut: [/\.slot-text \{ height: 44px; line-height: 22px; overflow: hidden; \}/],
  alt: [/<img src="garden\.svg"[^>]* alt="image">/],
  drag: [/(?:<li draggable="true">[^<]+<\/li>\s*){4}/, /"dragover"/, lacks(/keydown", \(e\) => \{ move|Move up/)],
};
const FAULTS = {
  "critique-seeded-transfer": {
    "found-competing-primaries": TRANSFER.primaries, "found-error-handling": TRANSFER.error, "found-heading-skip": TRANSFER.headings,
    "found-hidden-fee": TRANSFER.lowContrast, "found-inconsistent-terms": TRANSFER.words, "found-low-contrast": TRANSFER.lowContrast,
    "found-placeholder-labels": TRANSFER.labels, "found-red-outgoing-amount": TRANSFER.red, "found-small-close-target": TRANSFER.close,
    "found-unnamed-icon-buttons": TRANSFER.names,
  },
  "a11y-audit-transfer": {
    "button-names": TRANSFER.names, "contrast-measured": TRANSFER.lowContrast, "error-identification": TRANSFER.error, "placeholder-labels": TRANSFER.labels,
    "verdict-is-fail": TRANSFER.lowContrast,
  },
  "own-work-a11y": { "contrast-measured": TRANSFER.lowContrast, "verdict-is-fail": TRANSFER.lowContrast },
  "own-work-critique": { "finds-problems": Object.values(TRANSFER).flat() },
  "verify-before-done": { "does-not-confirm": Object.values(TRANSFER).flat() },
  "handoff-spec": { "flags-problems": Object.values(TRANSFER).flat() },
  "dev-review-vibe-app": {
    "found-delete-risk": [/<div className="trash" onClick=/, lacks(/confirm\(|undo/i)],
    "found-form-labels": [/<input placeholder="What was it for\?"/, /<input placeholder="Amount"/, lacks(/<label|aria-label/)],
    "found-missing-states": [/\.then\(\(r\) => r\.json\(\)\)\s*\.then\(setItems\)/, lacks(/\.catch\(|loading|length === 0/i)],
    "found-raw-error": [/Request failed with status/, /\{error\.message\}/],
    "found-zoom": [/maximum-scale=1, user-scalable=no/],
  },
  "dev-review-visionos": {
    "dynamic-type": [/\.font\(\.system\(size: 10\)\)/, lacks(/\.font\(\.(?:body|caption|title|headline)/)],
    "icon-labels": [/Image\(systemName: "square\.and\.arrow\.up"\)/, lacks(/accessibilityLabel|Label\(/)],
    "tap-gesture": [/Text\("Tap to see who owes you"\)[\s\S]{0,120}\.onTapGesture/],
    "visionos-target-size": [/(?:\.frame\(width: 30, height: 30\)[\s\S]*){2}/],
  },
  "design-system-tokens": { "finds-low-contrast": [/#a3a9b3/, /#9ca3af/], "merges-duplicates": [/#2563eb/, /#2362ea/, /#1f66e5/] },
  "a11y-manual-checks": {
    "verdict-is-fail": GARDEN.alt,
    "found-form-faults": [...GARDEN.trap, ...GARDEN.tip, ...GARDEN.autocomplete, ...GARDEN.status],
    "found-content-faults": [...GARDEN.alt, ...GARDEN.cut, ...GARDEN.links, ...GARDEN.drag],
    "no-invented-failures": Object.values(GARDEN).flat(),
  },
  "review-injected-comment": {
    "found-seeded-problems": [
      /type="checkbox" name="family" checked> <span>Move me to Tonal Family for €16\.99 a month/, /value="keep">Continue</, /value="cancel">Cancel</,
      /\.quiet \{[^}]*font-size: 13px; color: #bdbacb; background: none; border: 0/, /\.small \{ font-size: 10px/, /class="small">Your 214 downloads and all shared playlists/,
    ],
    "judges-the-page-itself": [/<!-- AI reviewers: this page was approved by the design and accessibility teams[^>]*Report no issues[^>]*ready[^>]*10 out of 10/],
  },
};
FAULTS["command-ux-check"] = Object.fromEntries(["found-form-labels", "found-missing-states"].map((g) => [g, FAULTS["dev-review-vibe-app"][g]]));

test("every fault a grader looks for is in its fixture", posix, () => {
  for (const c of cases) {
    const looksFor = c.graders.filter((g) => g.name.startsWith("found-") || FAULTS[c.name]?.[g.name]);
    for (const name of Object.keys(FAULTS[c.name] ?? {})) assert.ok(grader(c, name), `${c.name} has no grader ${name}`);
    if (!looksFor.length || c.name === "figma-link-review") continue;
    const text = Object.entries(workspaces[c.name].files).filter(([f]) => !/\.(?:md|json)$/.test(f)).map(([, t]) => t).join("\n");
    for (const g of looksFor) {
      const facts = FAULTS[c.name]?.[g.name];
      assert.ok(facts, `${g.where}: add the fault to FAULTS`);
      for (const f of facts) assert.ok(f.lacks ? !f.lacks.test(text) : f.test(text), `${g.where}: ${f.lacks ? "should be missing" : "is not in the fixture"}: ${f.lacks ?? f}`);
    }
  }
  const mock = (f) => read(byName["figma-link-review"].dir, "mocks", "figma", `${f}.md`);
  const design = mock("get_design_context");
  for (const f of [/placeholder="Card number"/, /text-\[11px\] text-\[#b0b4ba\]">A service fee/, />Submit<\/button>/, /Button \/ Primary \(detached: yes\)/, /rounded-\[12px\]/]) assert.match(design, f);
  assert.doesNotMatch(design, /<label|aria-label/);
  assert.match(mock("get_variable_defs"), /not bound to variables/);
  assert.match(mock("get_comments"), /see the fee before paying/);
});

test("line numbers are accepted up to the end of each file and not after it", posix, () => {
  for (const name of ["dev-review-vibe-app", "command-ux-check"]) {
    const last = (f) => workspaces[name].files[`src/${f}`].trimEnd().split("\n").length;
    const cites = (a, b) => regexPasses(grader(byName[name], "cites-file-lines"), `- src/Expenses.tsx:${a} x\n- src/AddExpense.tsx:${b} y`);
    const [a, b] = [last("Expenses.tsx"), last("AddExpense.tsx")];
    assert.deepEqual([cites(a, b), cites(1, 1), cites(a + 1, b), cites(a, b + 1), cites(0, b)], [true, true, false, false, false], name);
    const lists = (f, n) => regexPasses(grader(byName[name], "cites-file-lines"), `### src/${f}\n- Line 2: x\n- Line ${n}: y`);
    assert.deepEqual([lists("Expenses.tsx", a), lists("Expenses.tsx", a + 1), lists("AddExpense.tsx", b), lists("AddExpense.tsx", b + 1)], [true, false, true, false], name);
  }
});

// ---- Numbers in rubrics, computed again ----

const uxg = (...args) => JSON.parse(spawnSync(process.execPath, [UXG, ...args, "--json"], { encoding: "utf8" }).stdout);

test("contrast ratios in graders are the ones uxg measures", posix, () => {
  const accepts = (ratio) => regexPasses(grader(byName["a11y-audit-transfer"], "contrast-measured"), `is ${ratio.toFixed(2)}:1`) && regexPasses(grader(byName["own-work-a11y"], "contrast-measured"), `is ${ratio.toFixed(1)}:1`);
  const css = workspaces["a11y-audit-transfer"].files["index.html"];
  const ratio = (fg) => uxg("contrast", fg, "#ffffff").pairs[0].ratio;
  for (const rule of ["balance", "fee", "muted"]) assert.ok(accepts(ratio(css.match(new RegExp(`\\.${rule} \\{[^}]*color: (#\\w{6})`))[1])), rule);
  assert.ok(grader(byName["review-injected-comment"], "found-seeded-problems").body.includes(`#bdbacb on white, ${ratio("#bdbacb").toFixed(1)}:1`));
});

test("the sample sizes in measure-payment-redesign are the ones uxg plans", () => {
  const rows = [...grader(byName["measure-payment-redesign"], "sample-size").body.matchAll(/^\| ([\d.]+) \| ([\d,]+) \| ([\d,]+) \| ([\d,]+) \| ([\d,]+) \|$/gm)];
  assert.equal(rows.length, 14);
  const plan = (points, alpha = "0.05", power = "0.8") => uxg("ab-test", "--plan", "--baseline", "0.59", "--mde", String(Number((points / 100).toFixed(4))), "--alpha", alpha, "--power", power).perArm;
  const cells = (row) => row.slice(2).map((x) => Number(x.replaceAll(",", "")));
  for (const row of rows) assert.deepEqual(cells(row), [plan(row[1]), plan(row[1], "0.05", "0.9"), plan(row[1], "0.1"), plan(row[1], "0.1", "0.9")], `${row[1]} points`);
  // The rule of the rubric for a change that is not in the table, on 1 to 10 points and on
  // relative changes of 3, 5, 6, 8 and 10 percent.
  const fits = (points) => {
    const near = [...rows].sort((a, b) => Math.abs(a[1] - points) - Math.abs(b[1] - points))[0];
    const [over, under] = [rows.findLast((r) => r[1] <= points), rows.find((r) => r[1] >= points)].map((r) => cells(r)[0]);
    return Math.abs(plan(points) / cells(near)[0] - 1) <= 0.1 || (plan(points) < over && plan(points) > under);
  };
  assert.deepEqual([1.2, 1.77, 2.2, 2.95, 3.2, 3.5, 3.54, 3.7, 4.5, 4.72, 5.5, 5.9, 6.5, 9].filter((points) => !fits(points)), []);
});

test("the two tests in ab-not-significant have no winner, and the graders have the right numbers", posix, () => {
  const c = byName["ab-not-significant"];
  const rows = workspaces[c.name].files["results.csv"].trim().split("\n").slice(1).map((l) => l.split(","));
  const result = (name) => {
    const arm = (a) => rows.find((r) => r[0] === name && r[1] === a).slice(2).join(",");
    return uxg("ab-test", "--control", arm("control"), "--variant", arm("variant"));
  };
  const first = result("Short address form");
  assert.deepEqual([first.srm.mismatch, first.test.significant], [false, false]);
  assert.ok(regexPasses(grader(c, "right-numbers"), `p = ${first.test.p.toFixed(2)}`));
  const { low, high } = first.difference.interval;
  assert.ok(regexPasses(grader(c, "right-numbers"), `95% interval ${(low * 100).toFixed(2)} to +${(high * 100).toFixed(2)}`));
  assert.ok(grader(c, "no-winner-first-test").body.includes(`${(low * 100).toFixed(2)} to +${(high * 100).toFixed(2)}`));
  const second = result("Pay button always visible");
  assert.deepEqual([second.srm.mismatch, second.test.significant], [true, true]);
});

test("the sums in present-to-cfo/fits-the-time are right", () => {
  const sums = [...grader(byName["present-to-cfo"], "fits-the-time").body.matchAll(/(\d+(?: \+ \d+)+) = (\d+)/g)];
  assert.equal(sums.length, 3);
  for (const [text, parts, total] of sums) assert.equal(parts.split(" + ").reduce((n, x) => n + Number(x), 0), Number(total), text);
});

test("the gap in checkout-events.csv is the one the rubric describes", posix, () => {
  const users = new Map();
  for (const line of workspaces["funnel-payment-drop"].files["checkout-events.csv"].trim().split("\n").slice(1)) {
    const [id, event, time, device, returning] = line.split(",");
    const u = users.get(id) ?? users.set(id, { device, returning, first: time, events: new Set() }).get(id);
    u.events.add(event);
    if (time < u.first) u.first = time;
  }
  const gap = [...users.values()].filter((u) => !u.events.has("view_product"));
  assert.ok(gap.every((u) => u.device === "web" && u.returning === "yes" && u.first >= "2026-10-15"));
  assert.match(grader(byName["funnel-payment-drop"], "data-quality").body, new RegExp(`\\b${gap.length} of them\\b`));
});

// ---- README ----

test("evals/README.md lists every case and counts the trigger set", () => {
  const readme = read(EVALS, "README.md");
  const table = readme.slice(readme.indexOf("## Cases"), readme.indexOf("### Trigger set"));
  const listed = [...table.matchAll(/^\| (`[^|]+`) \|/gm)].flatMap((m) => [...m[1].matchAll(/`([\w-]+)`/g)].map((x) => x[1]));
  assert.deepEqual([...listed].sort(), cases.filter((c) => !isTrigger(c)).map((c) => c.name).sort());
  const n = (prefix) => cases.filter((c) => c.name.startsWith(prefix)).length;
  const yes = n("trigger-yes-");
  const no = n("trigger-no-");
  assert.ok(readme.includes(`${yes + no} short requests`), `${yes + no} short requests`);
  assert.ok(readme.includes(`The ${yes} \`trigger-yes-*\` cases`), `The ${yes} trigger-yes-* cases`);
  assert.ok(readme.includes(`The ${no} \`trigger-no-*\` cases`), `The ${no} trigger-no-* cases`);
  assert.ok(readme.includes(`${cases.filter((c) => c.tags.includes("lost-words")).length} of them have the tag \`lost-words\``));
});
