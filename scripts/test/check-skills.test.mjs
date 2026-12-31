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
fails("a long description", /writing-ux-copy.*characters; keep it to 320/, (edit) =>
  edit("skills/writing-ux-copy/SKILL.md", (t) => t.replace(/^description: .*$/m, `description: Writes copy. Use when ${"a design needs words and ".repeat(12)}more.`)));
fails("a spaced hyphen in a description", /writing-ux-copy.*spaced hyphen/, (edit) =>
  edit("skills/writing-ux-copy/SKILL.md", (t) => t.replace(/^description: .*$/m, "description: Writes interface copy - labels and errors. Use when a design needs words.")));
fails("a command the helper does not have", /`uxg measure` is not a command/, (edit) =>
  edit("skills/improving-ui/SKILL.md", (t) => `${t}\nRun \`uxg measure page.html\`.\n`));
fails("an option the helper does not have", /`uxg axe` has no option --viewport/, (edit) =>
  edit("skills/improving-ui/SKILL.md", (t) => `${t}\nRun \`uxg axe page.html --viewport 360\`.\n`));
fails("a subcommand the helper does not have", /improving-ui.*`uxg sources` has no subcommand "verify" \(add, check, render\)/, (edit) =>
  edit("skills/improving-ui/SKILL.md", (t) => `${t}\nRun \`uxg sources verify\`.\n`));
fails("a subcommand the helper does not have, with an argument", /improving-ui.*`uxg library` has no subcommand "find"/, (edit) =>
  edit("skills/improving-ui/SKILL.md", (t) => `${t}\nRun \`uxg library find "cards"\`.\n`));
fails("a command that needs a subcommand and has none", /improving-ui.*`uxg figma` needs a subcommand/, (edit) =>
  edit("skills/improving-ui/SKILL.md", (t) => `${t}\nRun \`uxg figma <url>\`.\n`));
fails("a wrong command in a code block", /improving-ui.*`uxg funnel` has no option --stages/, (edit) =>
  edit("skills/improving-ui/SKILL.md", (t) => `${t}\n\`\`\`bash\nuxg funnel events.csv --stages a,b\n\`\`\`\n`));
test("commands that exist pass, with or without a subcommand", () => {
  const r = lintWith((edit) =>
    edit("skills/improving-ui/SKILL.md", (t) => `${t}\nSee \`uxg help\`, \`uxg library\`, \`uxg library search "cards"\`, \`uxg sources check\`, \`uxg figma outline|text <url>\` and \`uxg decision add --title x\`.\n`));
  assert.doesNotMatch(r.out, /improving-ui.*uxg/);
});
fails("a verdict of full conformance in a skill", /auditing-accessibility.*No AA failure found in what was tested/, (edit) =>
  edit("skills/auditing-accessibility/SKILL.md", (t) => `${t}\nThe verdict is **Meets WCAG 2.2 AA**.\n`));
fails("a verdict of full conformance in an agent", /agents\/accessibility-auditor.*No AA failure found in what was tested/, (edit) =>
  edit("agents/accessibility-auditor.md", (t) => `${t}\nThe verdict is **Meets WCAG 2.2 AA**.\n`));
fails("a verdict of full conformance in an example report", /verifying-before-handoff.*No AA failure found in what was tested/, (edit) =>
  edit("skills/verifying-before-handoff/SKILL.md", (t) => `${t}\n> Accessibility: meets WCAG 2.2 AA.\n`));
for (const line of ["**Verdict: Meets WCAG 2.2 AA.**", "**Verdict:** Meets WCAG 2.2 AA", "Verdict: __meets WCAG 2.2 AA__", "> **Accessibility:** meets WCAG 2.2 AA"]) {
  fails(`a verdict of full conformance after its label: ${line}`, /verifying-before-handoff.*No AA failure found in what was tested/, (edit) =>
    edit("skills/verifying-before-handoff/SKILL.md", (t) => `${t}\n${line}\n`));
}
test("a text may name the wording it forbids", () => {
  const r = lintWith((edit) =>
    edit("skills/auditing-accessibility/SKILL.md", (t) => `${t}\nNever write "Meets WCAG 2.2 AA". When someone asks if a page meets WCAG, say **Does not meet WCAG 2.2 AA** or what was tested.\nDo not write "Verdict: Meets WCAG 2.2 AA", "**Verdict:** Meets WCAG 2.2 AA" or Verdict: "Meets WCAG 2.2 AA".\n**Verdict:** Does not meet WCAG 2.2 AA.\n`));
  assert.doesNotMatch(r.out, /No AA failure found/);
});
test("descriptions may take 320 characters, the router 700, and the list 11,000", () => {
  const describe = (n) => (t) => t.replace(/^description: .*$/m, `description: ${"Writes copy. Use when a design needs words. ".repeat(20).slice(0, n - 1)}.`);
  const at = lintWith((edit) => {
    edit("skills/writing-ux-copy/SKILL.md", describe(320));
    edit("skills/using-ux-grandmaster/SKILL.md", describe(700));
  });
  assert.doesNotMatch(at.out, /(writing-ux-copy|using-ux-grandmaster).*characters/);
  const over = lintWith((edit) => {
    edit("skills/writing-ux-copy/SKILL.md", describe(321));
    edit("skills/using-ux-grandmaster/SKILL.md", describe(701));
  });
  assert.match(over.out, /writing-ux-copy.*321 characters; keep it to 320/);
  assert.match(over.out, /using-ux-grandmaster.*701 characters; keep it to 700/);
  const quoted = lintWith((edit) => edit("skills/writing-ux-copy/SKILL.md", (x) => describe(320)(x).replace(/^description: (.*)$/m, 'description: "$1"')));
  assert.doesNotMatch(quoted.out, /writing-ux-copy.*characters/, "quotes are not part of the description");
});
fails("a hype word from the taste guide", /hype word "delightful"/, (edit) =>
  edit("skills/improving-ui/SKILL.md", (t) => `${t}\nMake it delightful.\n`));

test("an old check date is a warning, not a failure", () => {
  const r = lintWith((edit) => edit("skills/designing-in-figma/SKILL.md", (t) => t.replace(/checked \d{4}-\d{2}-\d{2}/, "checked 2020-01-01")));
  assert.equal(r.status, 0, r.out);
  assert.match(r.out, /designing-in-figma.*facts checked on 2020-01-01/);
});
