import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, sep } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SKILL = "skills/auditing-accessibility/SKILL.md";
const AGENT = "agents/accessibility-auditor.md";
const made = [];
after(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));

// A freshly built copy, so that the test does not depend on when the repository was last built.
function copy() {
  const dir = mkdtempSync(join(tmpdir(), "uxg-build-"));
  made.push(dir);
  for (const f of ["package.json", "scripts", "skills", "agents"]) {
    cpSync(join(ROOT, f), join(dir, f), { recursive: true, filter: (p) => !p.includes(`${sep}${join("scripts", "test")}`) });
  }
  // Blocks with a known text, whatever the skill says today.
  for (const f of [SKILL, AGENT]) {
    const file = join(dir, f);
    const text = readFileSync(file, "utf8").replace(/<!-- shared:wcag-checks -->[\s\S]*<!-- \/shared:wcag-checks -->\n/, "");
    writeFileSync(file, `${text}\n<!-- shared:wcag-checks -->\nCheck the labels.\n<!-- /shared:wcag-checks -->\n\nAfter the block.\n`);
  }
  return {
    dir,
    read: (f) => readFileSync(join(dir, f), "utf8"),
    edit: (f, change) => writeFileSync(join(dir, f), change(readFileSync(join(dir, f), "utf8"))),
    add: (f, text) => writeFileSync(join(dir, f), text),
    build: (...args) => {
      const r = spawnSync(process.execPath, [join(dir, "scripts", "build-platforms.mjs"), ...args], { encoding: "utf8" });
      return { status: r.status, out: r.stdout + r.stderr };
    },
  };
}
const built = () => {
  const c = copy();
  const r = c.build();
  assert.equal(r.status, 0, r.out);
  return c;
};

test("a fresh build is up to date", () => {
  const r = built().build("--check");
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /^All \d+ platform files are up to date\.$/m);
});

test("the library folder question comes from the generator, not from the file it writes", () => {
  const c = copy();
  assert.equal(existsSync(join(c.dir, ".claude-plugin")), false);
  c.build();
  assert.equal(JSON.parse(c.read(".claude-plugin/plugin.json")).userConfig.library_path.type, "directory");
  c.edit(".claude-plugin/plugin.json", (t) => JSON.stringify({ ...JSON.parse(t), userConfig: undefined }, null, 2) + "\n");
  const r = c.build("--check");
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /\.claude-plugin\/plugin\.json/);
});

for (const orphan of ["commands/old-removed.md", "agents/claude/old-agent.md", "com.github.copilot/agents/old.agent.md", "com.github.copilot/notes.md", "hooks/hooks.json", ".claude-plugin/extra.json"]) {
  test(`a file that no build writes is reported: ${orphan}`, () => {
    const c = built();
    c.add(orphan, "Left over.\n");
    const r = c.build("--check");
    assert.equal(r.status, 1, r.out);
    assert.ok(r.out.includes(`- ${orphan}`), r.out);
    // A build says so too and does not delete a file it did not write.
    assert.ok(c.build().out.includes(orphan));
    assert.equal(c.read(orphan), "Left over.\n");
  });
}

test("files of the operating system are not orphans", () => {
  const c = built();
  c.add("commands/.DS_Store", "");
  assert.equal(c.build("--check").status, 0);
});

test("a shared block is copied from the skill to the agent and its platform copies", () => {
  const c = built();
  c.edit(SKILL, (t) => t.replace("Check the labels.", "Check the labels.\n\n- And the $1 names."));
  const drift = c.build("--check");
  assert.equal(drift.status, 1, drift.out);
  assert.match(drift.out, /- agents\/accessibility-auditor\.md/);
  assert.equal(c.build().status, 0);
  for (const f of [AGENT, "agents/claude/accessibility-auditor.md", "com.github.copilot/agents/accessibility-auditor.agent.md"]) {
    assert.match(c.read(f), /Check the labels\.\n\n- And the \$1 names\.\n/, f);
    assert.match(c.read(f), /After the block\./, f);
  }
  assert.equal(c.build("--check").status, 0);
});

test("editing the copy instead of the source is drift", () => {
  const c = built();
  c.edit(AGENT, (t) => t.replace("Check the labels.", "Check nothing."));
  assert.equal(c.build("--check").status, 1);
  c.build();
  assert.match(c.read(AGENT), /Check the labels\./);
});

test("only the sources keep the marker comments", () => {
  const c = built();
  assert.match(c.read(AGENT), /<!-- shared:wcag-checks -->/);
  for (const f of ["agents/claude/accessibility-auditor.md", "com.github.copilot/agents/accessibility-auditor.agent.md", "agents/claude/design-critic.md", "com.github.copilot/agents/design-critic.agent.md"]) {
    assert.doesNotMatch(c.read(f), /<!--/, f);
    assert.doesNotMatch(c.read(f), /\n{3}/, `${f}: a gap where the marker was`);
  }
  assert.match(c.read("agents/claude/design-critic.md"), /Severity|severity/);
});

const bad = (name, pattern, change) =>
  test(name, () => {
    const c = copy();
    change(c);
    for (const args of [[], ["--check"]]) {
      const r = c.build(...args);
      assert.equal(r.status, 1, r.out);
      assert.match(r.out, pattern);
      assert.doesNotMatch(r.out, /at .*\.mjs:\d+/, "a message, not a stack trace");
    }
  });
bad("markers missing in the target", /agents\/accessibility-auditor\.md: no block "wcag-checks".*skills\/auditing-accessibility\/SKILL\.md has one/s, (c) =>
  c.edit(AGENT, (t) => t.replace(/<!-- \/?shared:wcag-checks -->\n/g, "")));
bad("markers missing in the source", /skills\/auditing-accessibility\/SKILL\.md: no block "wcag-checks".*agents\/accessibility-auditor\.md has one/s, (c) =>
  c.edit(SKILL, (t) => t.replace(/<!-- \/?shared:wcag-checks -->\n/g, "")));
bad("a block that is not closed", /accessibility-auditor\.md: the block "wcag-checks" needs one start and one end marker/, (c) =>
  c.edit(AGENT, (t) => t.replace(/<!-- \/shared:wcag-checks -->\n/, "")));
bad("a block nobody declared", /skills\/critiquing-designs\/SKILL\.md: unknown shared block "wcag-cheks"/, (c) =>
  c.edit("skills/critiquing-designs/SKILL.md", (t) => `${t}\n<!-- shared:wcag-cheks -->\nx\n<!-- /shared:wcag-cheks -->\n`));

test("a repository without the block builds as before", () => {
  const c = copy();
  for (const f of [SKILL, AGENT]) c.edit(f, (t) => t.replace(/<!-- \/?shared:wcag-checks -->\n/g, ""));
  assert.equal(c.build().status, 0);
  assert.equal(c.build("--check").status, 0);
});

test("the manifest names every host that the scripts reach or point to", async () => {
  const c = built();
  const hosts = JSON.parse(c.read(".claude-plugin/plugin.json")).network.hosts;
  const { API } = await import(pathToFileURL(join(ROOT, "scripts", "lib", "figma.mjs")));
  const pages = readFileSync(join(ROOT, "scripts", "lib", "platforms.mjs"), "utf8").match(/https:\/\/[a-z0-9.-]+/g);
  const used = new Set([API, ...pages].map((u) => new URL(u).host));
  assert.deepEqual([...used].filter((h) => !hosts.includes(h)), []);
  // GET /v1/images answers with links to this bucket, and `uxg figma export` downloads them.
  assert.ok(hosts.includes("figma-alpha-api.s3.us-west-2.amazonaws.com"));
  assert.equal(new Set(hosts).size, hosts.length);
});
