import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const LINT = join(ROOT, "scripts", "check-skills.mjs");
const made = [];
after(() => made.forEach((d) => rmSync(d, { recursive: true, force: true })));

// A copy of the texts, changed the way a mistake would change them.
function lintWith(change) {
  const dir = mkdtempSync(join(tmpdir(), "uxg-lint-"));
  made.push(dir);
  for (const f of ["skills", "agents", "commands", "hooks", "rules", "com.github.copilot", "GEMINI.md", "README.md", "scripts/commands"]) {
    cpSync(join(ROOT, f), join(dir, f), { recursive: true });
  }
  change((file, edit) => writeFileSync(join(dir, file), edit(readFileSync(join(dir, file), "utf8"))));
  const r = spawnSync("node", [LINT, dir], { encoding: "utf8" });
  return { status: r.status, out: r.stdout + r.stderr };
}
const fails = (name, pattern, change) =>
  test(name, () => {
    const r = lintWith(change);
    assert.equal(r.status, 1, r.out);
    assert.match(r.out, pattern);
  });

test("the repository's own texts pass", () => {
  const r = lintWith(() => {});
  assert.equal(r.status, 0, r.out);
});

fails("a skill that uses uxg needs the path note", /presenting-design-work.*path note/, (edit) =>
  edit("skills/presenting-design-work/SKILL.md", (t) => t.replace(/^> \*\*Running `uxg`.*$/m, "")));
fails("a skill that uses uxg needs the compatibility field", /presenting-design-work.*compatibility/, (edit) =>
  edit("skills/presenting-design-work/SKILL.md", (t) => t.replace(/^compatibility:.*\n/m, "")));
fails("an agent that uses uxg needs the path note", /design-critic.*path note/, (edit) =>
  edit("agents/design-critic.md", (t) => t.replace(/^> \*\*Running `uxg`.*$/m, "")));
fails("a Claude Code agent needs a tools list", /agents\/claude\/research-scout.*tools list/, (edit) =>
  edit("agents/claude/research-scout.md", (t) => t.replace(/^tools:.*\n/m, "")));
fails("a reviewer cannot start agents or edit files", /design-critic.*must not edit/, (edit) =>
  edit("agents/claude/design-critic.md", (t) => t.replace(/^tools: /m, "tools: Agent, ")));
fails("a long description", /writing-ux-copy.*characters; keep it under/, (edit) =>
  edit("skills/writing-ux-copy/SKILL.md", (t) => t.replace(/^description: .*$/m, `description: Writes copy. Use when ${"a design needs words and ".repeat(12)}more.`)));
fails("a spaced hyphen in a description", /writing-ux-copy.*spaced hyphen/, (edit) =>
  edit("skills/writing-ux-copy/SKILL.md", (t) => t.replace(/^description: .*$/m, "description: Writes interface copy - labels and errors. Use when a design needs words.")));
fails("a command the helper does not have", /`uxg measure` is not a command/, (edit) =>
  edit("skills/improving-ui/SKILL.md", (t) => `${t}\nRun \`uxg measure page.html\`.\n`));
fails("an option the helper does not have", /`uxg axe` has no option --viewport/, (edit) =>
  edit("skills/improving-ui/SKILL.md", (t) => `${t}\nRun \`uxg axe page.html --viewport 360\`.\n`));
fails("a hype word from the taste guide", /hype word "delightful"/, (edit) =>
  edit("skills/improving-ui/SKILL.md", (t) => `${t}\nMake it delightful.\n`));

test("an old check date is a warning, not a failure", () => {
  const r = lintWith((edit) => edit("skills/designing-in-figma/SKILL.md", (t) => t.replace(/checked \d{4}-\d{2}-\d{2}/, "checked 2020-01-01")));
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /designing-in-figma.*facts checked on 2020-01-01/);
});
