import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, sep } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const LEFT_OUT = "writing-grandmaster-skills";
const COMMIT = "0123456789abcdef0123456789abcdef01234567";
const made = [];
after(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));

// A freshly generated copy outside git, so that the commit comes from the environment.
function copy() {
  const dir = mkdtempSync(join(tmpdir(), "uxg-directory-"));
  made.push(dir);
  for (const f of ["package.json", "README.md", "LICENSE", "assets", "scripts", "skills", "agents"]) {
    cpSync(join(ROOT, f), join(dir, f), { recursive: true, filter: (p) => !p.includes(`${sep}${join("scripts", "test")}`) });
  }
  run(dir, "build-platforms.mjs");
  return dir;
}
function run(dir, script, ...args) {
  const r = spawnSync(process.execPath, [join(dir, "scripts", script), ...args], { cwd: dir, encoding: "utf8", env: { ...process.env, UXG_BUILD_COMMIT: COMMIT } });
  return { status: r.status, out: r.stdout + r.stderr };
}
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const texts = (stage) => walk(stage).filter((f) => /\.(md|json)$/.test(f)).map((f) => ({ file: relative(stage, f).split(sep).join("/"), text: readFileSync(f, "utf8") }));
const holding = (stage, re, except = []) => texts(stage).filter((t) => !except.includes(t.file) && re.test(t.text)).map((t) => `${t.file}: ${re.exec(t.text)[0]}`);
function frontmatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
  return m && Object.fromEntries([...m[1].matchAll(/^([\w-]+):[ ]?(.*)$/gm)].map((x) => [x[1], x[2]]));
}

describe("Claude directory edition", () => {
  let dir;
  let stage;
  let built;
  before(() => {
    dir = copy();
    built = run(dir, "build-submission.mjs", "claude-directory");
    stage = join(dir, "dist", "claude-directory");
  });

  test("builds", () => assert.equal(built.status, 0, built.out));

  test("holds the manifest, the texts and the icon, and nothing else", () => {
    const skills = readdirSync(join(ROOT, "skills")).filter((n) => n !== LEFT_OUT);
    const files = walk(stage).map((f) => relative(stage, f).split(sep).join("/"));
    const known = [
      ".claude-plugin/plugin.json", "LICENSE", "README.md", "assets/icon.png",
      ...["accessibility-auditor", "design-critic", "research-scout", "usability-walker"].map((n) => `agents/${n}.md`),
      ...["a11y", "brief", "critique", "handoff", "research", "ux-check"].map((n) => `commands/${n}.md`),
      ...skills.map((n) => `skills/${n}/SKILL.md`),
    ];
    assert.deepEqual(known.filter((f) => !files.includes(f)), [], "missing");
    assert.deepEqual(files.filter((f) => !known.includes(f) && !/^skills\/[a-z-]+\/references\/[a-z-]+\.md$/.test(f)), [], "unexpected");
    assert.equal(existsSync(join(stage, "skills", LEFT_OUT)), false);
    assert.match(readFileSync(join(stage, "README.md"), "utf8"), new RegExp(`${skills.length} skills and 4 subagents`));
  });

  test("the manifest names no hook, script, setting or host", () => {
    const m = JSON.parse(readFileSync(join(stage, ".claude-plugin", "plugin.json"), "utf8"));
    assert.equal(m.version, JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version);
    for (const key of ["hooks", "agents", "commands", "network", "userConfig"]) assert.equal(key in m, false, key);
  });

  test("no uxg command and no path into the plugin is left", () => {
    assert.deepEqual(holding(stage, /\buxg\b/i), []);
    assert.deepEqual(holding(stage, /CLAUDE_PLUGIN_ROOT|PLUGIN_ROOT|\$\{|user_config/), []);
    assert.deepEqual(holding(stage, /\bscripts\/|\.mjs\b|Node\.js/), []);
  });

  // The portal refused 40097dc for the blocks in these two skills.
  test("code blocks are written as text, with everything they say", () => {
    assert.deepEqual(holding(stage, /^[ \t]*(?:```|~~~)/m), []);
    const read = (name) => readFileSync(join(stage, "skills", name, "SKILL.md"), "utf8");
    const source = (name) => readFileSync(join(ROOT, "skills", name, "SKILL.md"), "utf8");
    assert.ok(read("using-ux-grandmaster").includes(/```\n(FRAME[^\n]*)\n```/.exec(source("using-ux-grandmaster"))[1]));
    const chart = /```mermaid\n([\s\S]*?)```/.exec(source("mapping-flows-and-ia"))[1];
    const flow = read("mapping-flows-and-ia");
    for (const [, label] of chart.matchAll(/[[{]([^\]}]+)[\]}]/g)) for (const word of label.match(/\w+/g)) assert.ok(flow.includes(word), `${label}: ${word}`);
    for (const word of ["? yes →", "? no →", "confirmed →", "failed →"]) assert.ok(flow.includes(word), word);
  });

  // The portal refused 7dcf866 for five changed lines with names that 1.2.0 has on other lines.
  test("the lines that name a file are the published ones", () => {
    const { lines } = JSON.parse(readFileSync(join(ROOT, "scripts", "directory-published.json"), "utf8"));
    const named = texts(stage).flatMap(({ file, text }) => text.split("\n").filter((l) => /[\w-]\.[A-Za-z][\w-]+/.test(l)).map((l) => ({ file, l })));
    assert.ok(named.length > 15, `${named.length} lines`);
    assert.deepEqual(named.filter(({ file, l }) => !lines[file]?.includes(l)), []);
    const router = readFileSync(join(stage, "skills", "using-ux-grandmaster", "SKILL.md"), "utf8");
    for (const s of ["The words of the request decide the route too: \"is it ready\"", "drop off to `analyzing-ux-data`.\n", "give each decision its own entry"]) assert.ok(router.includes(s), s);
  });

  test("no marker of the build is left", () => assert.deepEqual(holding(stage, /<!--/), []));

  test("no text points to a skill, agent or file that is not there", () => {
    const has = (p) => existsSync(join(stage, ...p.split("/")));
    const lost = [];
    for (const { file, text } of texts(stage).filter((t) => t.file.endsWith(".md"))) {
      for (const [, name] of text.matchAll(/`(?:ux-grandmaster:)?([a-z]+ing-[a-z-]+)`/g)) if (!has(`skills/${name}/SKILL.md`)) lost.push(`${file}: ${name}`);
      for (const [, name] of text.matchAll(/`ux-grandmaster:([a-z-]+)`/g)) if (!has(`skills/${name}/SKILL.md`) && !has(`agents/${name}.md`) && !has(`commands/${name}.md`)) lost.push(`${file}: ${name}`);
      for (const [, target] of text.matchAll(/\]\((?!https?:)([^)#\s]+)/g)) if (!has(`${dirname(file)}/${target}`)) lost.push(`${file}: ${target}`);
      if (file.startsWith("skills/")) {
        const skill = file.split("/").slice(0, 2).join("/");
        for (const [, ref] of text.matchAll(/(?<![\w/-])(references\/[a-z-]+\.md)/g)) if (!has(`${skill}/${ref}`)) lost.push(`${file}: ${ref}`);
      }
    }
    assert.deepEqual(lost, []);
    assert.deepEqual(holding(stage, new RegExp(LEFT_OUT)), []);
  });

  test("every skill and agent has valid front matter", () => {
    for (const { file, text } of texts(stage).filter((t) => /^skills\/[^/]+\/SKILL\.md$|^agents\//.test(t.file))) {
      const fm = frontmatter(text);
      assert.ok(fm, `${file}: no front matter`);
      assert.equal(fm.name, file.startsWith("agents/") ? basename(file, ".md") : file.split("/")[1], file);
      assert.ok(fm.description?.length > 20 && fm.description.length <= 1024, `${file}: description`);
      assert.doesNotMatch(fm.compatibility ?? "", /uxg|Node/, file);
      if (file.startsWith("agents/")) assert.ok(fm.tools, `${file}: tools`);
      assert.ok(text.replace(/^---[\s\S]*?\n---\n/, "").trim().split("\n").length > 8, `${file}: hardly any text left`);
    }
  });

  test("every text says what it measures with, where the original ran a script", () => {
    for (const name of readdirSync(join(stage, "skills"))) {
      if (!/^> \*\*Running `uxg`:\*\*/m.test(readFileSync(join(ROOT, "skills", name, "SKILL.md"), "utf8"))) continue;
      assert.match(readFileSync(join(stage, "skills", name, "SKILL.md"), "utf8"), /this edition has no helper scripts/i, name);
    }
  });

  test("the checks an auditor needs survive the rewriting", () => {
    const text = readFileSync(join(stage, "agents", "accessibility-auditor.md"), "utf8");
    for (const s of ["1.4.3", "4.1.2", "2.4.7"].filter((c) => readFileSync(join(ROOT, "agents", "accessibility-auditor.md"), "utf8").includes(c))) assert.ok(text.includes(s), s);
  });

  test("the build says which commit it came from, outside the folder that is uploaded", () => {
    assert.match(built.out, /0123456/);
    const stamp = JSON.parse(readFileSync(join(dir, "dist", "claude-directory.build.json"), "utf8"));
    assert.equal(stamp.commit, COMMIT);
    assert.equal(stamp.version, JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version);
    assert.match(stamp.builtAt, /^\d{4}-\d{2}-\d{2}T/);
    assert.deepEqual(holding(stage, new RegExp(COMMIT.slice(0, 7))), []);
  });
});

// The rewriting works with patterns, so a new sentence can slip through. The build must notice.
const refused = (name, pattern, addition, file = "skills/improving-ui/SKILL.md") =>
  test(`the directory build refuses ${name}`, () => {
    const dir = copy();
    writeFileSync(join(dir, file), `${readFileSync(join(dir, file), "utf8")}\n${addition}\n`);
    const r = run(dir, "build-submission.mjs", "claude-directory");
    assert.notEqual(r.status, 0, r.out);
    assert.match(r.out, pattern);
  });
refused("a reference to the skill it leaves out", /names a skill this edition does not ship \("writing-grandmaster-skills"\)/, `Use \`${LEFT_OUT}\`.`);
refused("a command without plain words for it", /No plain wording for `uxg figma outline/, "Run `uxg figma outline <url>`.");
refused("an option without plain words for it", /command-line option \(".*--no-such-option/, "Add `--no-such-option <x>`.");
refused("a web address", /web address/, "See https://example.com/page for more.");
refused("a code block", /improving-ui\/SKILL\.md: code block/, "Like this:\n\n```\nHome → Done\n```");
refused("an indented code block", /indented code block/, "Like this:\n\n    Home → Done");
refused("code that looks like an address", /looks like an address/, "Read `window.top` first.");
refused("a command of another program", /: shell command \(/, "Look at `git diff` first.");
refused("a file name the published version does not have", /reads as a web address \("sources\.md"\)/, "Keep them in `research/sources.md`.");
refused("a sentence with no space after its stop", /reads as a web address \("step\.Then"\)/, "Finish the step.Then go on.");
refused("a changed line with a file name that is published on another line", /reads as a web address \("taste\.md"\)/, "Read [references/taste.md](references/taste.md) again.");
refused("a tag", /: tag \(/, 'Use `<form action="#sent">` here.');
refused("a comment of the build", /build marker/, "<!-- checklist:start -->");

test("a refused directory build leaves no stamp that vouches for it", () => {
  const dir = copy();
  const stampFile = join(dir, "dist", "claude-directory.build.json");
  assert.equal(run(dir, "build-submission.mjs", "claude-directory").status, 0);
  assert.ok(existsSync(stampFile));
  for (const text of ["See https://example.com.", "Run `uxg figma outline <url>`."]) {
    const file = join(dir, "skills", "improving-ui", "SKILL.md");
    writeFileSync(file, `${readFileSync(file, "utf8")}\n${text}\n`);
    assert.notEqual(run(dir, "build-submission.mjs", "claude-directory").status, 0);
    assert.equal(existsSync(stampFile), false, text);
  }
});

test("commands and options become words that fit their sentence", () => {
  const dir = copy();
  const file = join(dir, "skills", "improving-ui", "SKILL.md");
  const added = [
    "Look at the page. `uxg screenshot <file>` and `uxg axe <file>` help.",
    "`uxg contrast` comes first.",
    "**Render it.** `uxg screenshot <file>` first, other tools, e.g. `uxg scan <folder>`, later.",
    "Pass `--date-format`, `--backdrop <token>` and `--split <control share>`.",
  ];
  writeFileSync(file, `${readFileSync(file, "utf8")}\n${added.join("\n\n")}\n`);
  const r = run(dir, "build-submission.mjs", "claude-directory");
  assert.equal(r.status, 0, r.out);
  const text = readFileSync(join(dir, "dist", "claude-directory", "skills", "improving-ui", "SKILL.md"), "utf8");
  for (const s of [
    "Look at the page. Screenshots and an axe-core check help.",
    "\nA contrast check comes first.",
    "**Render it.** Screenshots first, other tools, e.g. a scan of the code, later.",
    "Pass the date format, a background token and the control group's share.",
  ]) assert.ok(text.includes(s), `${s} in\n${text.slice(-400)}`);
  assert.deepEqual(holding(join(dir, "dist", "claude-directory"), /(?<!\be\.g|\bi\.e)\. (?:an? (?:axe|contrast|scan|browser|check)|screenshots|the decision log)\b/), []);
});

describe("OpenAI archive", () => {
  let dir;
  let stage;
  before(() => {
    dir = copy();
    // Without `zip` the folder is still written; the archive step is not tested here.
    run(dir, "build-submission.mjs", "openai");
    stage = join(dir, "dist", "ux-grandmaster");
  });
  test("has no hook, no setting, no Claude-only path and no marker", () => {
    const manifest = JSON.parse(readFileSync(join(stage, ".claude-plugin", "plugin.json"), "utf8"));
    for (const key of ["hooks", "agents", "network", "userConfig"]) assert.equal(key in manifest, false, key);
    assert.equal("hooks" in JSON.parse(readFileSync(join(stage, "plugin.json"), "utf8")).extensions["com.openai"], false);
    assert.equal(existsSync(join(stage, "hooks")), false);
    assert.deepEqual(holding(join(stage, "skills"), /CLAUDE_PLUGIN_ROOT|user_config\./), []);
    assert.deepEqual(holding(join(stage, "skills"), /<!-- \/?shared:/), []);
  });
  test("ships the helper the skills run, without its tests", () => {
    const r = spawnSync(process.execPath, [join(stage, "scripts", "uxg.mjs"), "contrast", "#000000", "#ffffff"], { encoding: "utf8" });
    assert.match(r.stdout, /21/);
    // Whatever the helper needs next to it: `uxg setup` reads its lockfile from scripts/runtime/.
    const needed = readdirSync(join(ROOT, "scripts"), { withFileTypes: true }).filter((e) => e.isDirectory() && e.name !== "test").map((e) => e.name);
    assert.deepEqual(needed.filter((d) => !existsSync(join(stage, "scripts", d))), []);
    assert.equal(existsSync(join(stage, "scripts", "lib", "eval-gate.mjs")), false, "the release gate is not part of the helper");
    assert.equal(existsSync(join(stage, "scripts", "test")), false);
  });
  test("is stamped with its commit next to the folder", () => {
    const name = readdirSync(join(dir, "dist")).find((f) => f.endsWith("-openai.build.json"));
    assert.equal(JSON.parse(readFileSync(join(dir, "dist", name), "utf8")).commit, COMMIT);
  });
});
