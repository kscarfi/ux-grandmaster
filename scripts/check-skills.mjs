#!/usr/bin/env node
// Checks every skill and agent against the Agent Skills specification and the
// project's own writing rules. Exits 1 with a list of problems. Warnings (things
// that age or add up) are printed and do not fail the check.
//
// Usage: node scripts/check-skills.mjs [folder]   (default: this repository)

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { join } from "node:path/posix"; // Paths in messages look the same on Windows.
import { fileURLToPath } from "node:url";

const ROOT = process.argv[2] ?? resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PORTABLE_KEYS = new Set(["name", "description", "license", "compatibility", "metadata", "allowed-tools"]);
const MAX_DESCRIPTION = 1024; // Agent Skills specification
const MAX_LINES = 500; // Agent Skills specification recommendation
// A skill must carry its own method. A body this short is a pointer to another
// skill, which belongs in a platform command instead (awesome-copilot review, 2026-12-07).
const MIN_BODY_LINES = 8;
// Skill names start with a gerund ("auditing-accessibility"), so a backticked
// gerund phrase is a skill reference and must exist.
const SKILL_REF = /`([a-z]+ing(?:-[a-z0-9]+)+)`/g;
const HYPE = /\b(revolutionary|seamless(ly)?|magic(al(ly)?)?|effortless(ly)?|supercharge[ds]?|game-?changing|unlock(s|ed|ing)?|elevate[ds]?|delightful(ly)?)\b/i;
// Agents show skill names and descriptions in every session and cut the list when it
// is long. Copilot CLI 1.0.129 drops descriptions after about 15,000 characters of
// list, so the last skills (the router among them) had none in 1.2.0. A list of
// 11,000 leaves room for about 4,000 characters of the user's other skills, and with
// 34 skills that is about 320 for each one. Router: using-ux-grandmaster.
const ROUTER = "using-ux-grandmaster";
const MAX_SKILL_DESCRIPTION = 320;
const MAX_ROUTER_DESCRIPTION = 700;
const WARN_LIST_SIZE = 11000;
// A skill or agent that runs `uxg` must say where the script is: it is not on the PATH.
const PATH_NOTE = "> **Running `uxg`:**";
const MAX_CHECK_AGE_DAYS = 90;
const problems = [];
const warnings = [];

function frontmatter(text, file) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) {
    problems.push(`${file}: no YAML frontmatter at the top`);
    return {};
  }
  const out = {};
  let current = null;
  for (const line of m[1].split("\n")) {
    const top = line.match(/^([A-Za-z][\w-]*):\s?(.*)$/);
    if (top) {
      current = top[1];
      out[current] = top[2];
    } else if (current && /^\s+/.test(line)) {
      out[current] += "\n" + line;
    }
  }
  return out;
}

function checkProse(text, file) {
  if (text.includes("—")) problems.push(`${file}: contains an em dash`);
  const hype = text.match(HYPE);
  // The taste guide and the repository's own records list hype words on purpose.
  if (hype && !/(taste|build-log|RESULTS|roadmap)\.md$/.test(file)) problems.push(`${file}: hype word "${hype[0]}"`);
}

const withoutFrontmatter = (text) => text.replace(/^---\n[\s\S]*?\n---\n/, "");
const mentionsUxg = (body) => /`uxg\b/.test(body);

// An audit here does not test every criterion, so no report may say that a page meets
// WCAG. Only the verdict itself is refused, in bold or after its label, so that a text can
// still say which wording not to use: quoted, or inside a sentence.
const FULL_VERDICT = /\*\*Meets WCAG\b[^*\n]*\*\*|(?<!["'`\u201c][*_]*)\b(?:verdict|accessibility)[*_]*:[*_\s]*meets WCAG\b/i;
function checkVerdict(text, file) {
  const m = text.match(FULL_VERDICT);
  if (m) problems.push(`${file}: gives the verdict "${m[0]}"; write "No AA failure found in what was tested" and what was tested`);
}

// `uxg <command> <subcommand> --flag` in a text must exist in the helper.
const helperDir = join(ROOT, "scripts", "commands");
const helper = existsSync(helperDir)
  ? Object.fromEntries(readdirSync(helperDir).filter((f) => f.endsWith(".mjs")).map((f) => [basename(f, ".mjs"), readFileSync(join(helperDir, f), "utf8")]))
  : null;
// A command's subcommands are the plain words after its name in its own usage text.
const subcommands = (name) => [...new Set([...helper[name].matchAll(new RegExp(`^\\s*uxg ${name} ([a-z][a-z-]*)(?=\\s|$)`, "gm"))].map((m) => m[1]))];
function checkUxgCommands(text, file) {
  if (!helper) return;
  const inline = [...text.matchAll(/`uxg ([^`]+)`/g)];
  const inBlocks = [...text.matchAll(/^\s*uxg (.+)$/gm)];
  for (const [, command] of [...inline, ...inBlocks]) {
    const [name, ...rest] = command.trim().split(/\s+/);
    if (/^[<"]/.test(name) || name === "help") continue;
    if (!helper[name]) {
      problems.push(`${file}: \`uxg ${name}\` is not a command of the helper`);
      continue;
    }
    const known = subcommands(name);
    if (known.length && rest.length && !/^(--help|-h)$/.test(rest[0])) {
      const given = /^[a-z][a-z-]*(\|[a-z][a-z-]*)*$/.test(rest[0]) ? rest[0].split("|") : [];
      if (!given.length) problems.push(`${file}: \`uxg ${name}\` needs a subcommand (${known.join(", ")})`);
      for (const sub of given) if (!known.includes(sub)) problems.push(`${file}: \`uxg ${name}\` has no subcommand "${sub}" (${known.join(", ")})`);
    }
    for (const flag of rest.join(" ").match(/--[a-z][a-z-]*/g) ?? []) {
      if (!helper[name].includes(flag)) problems.push(`${file}: \`uxg ${name}\` has no option ${flag}`);
    }
  }
}

// Facts checked on a date go stale. Warn when nobody has looked for a while.
function checkDates(text, file) {
  for (const [, date] of text.matchAll(/\bchecked(?: on)?:? (\d{4}-\d{2}-\d{2})/gi)) {
    const age = Math.floor((Date.now() - Date.parse(date)) / 86400000);
    if (age > MAX_CHECK_AGE_DAYS) warnings.push(`${file}: facts checked on ${date}, ${age} days ago; check them again and update the date`);
  }
}

const skillsDir = join(ROOT, "skills");
let listSize = 0;
const skillNames = readdirSync(skillsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
for (const name of skillNames) {
  const file = join("skills", name, "SKILL.md");
  if (!existsSync(join(ROOT, file))) {
    problems.push(`${file}: missing`);
    continue;
  }
  const text = readFileSync(join(ROOT, file), "utf8");
  const fm = frontmatter(text, file);
  for (const key of Object.keys(fm)) {
    if (!PORTABLE_KEYS.has(key)) problems.push(`${file}: frontmatter key "${key}" is not portable`);
  }
  if (fm.name !== name) problems.push(`${file}: name "${fm.name}" does not match folder "${name}"`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) problems.push(`${file}: invalid skill name`);
  const desc = (fm.description ?? "").trim().replace(/^(["'])([\s\S]*)\1$/, "$2");
  if (!desc) problems.push(`${file}: empty description`);
  if (desc.length > MAX_DESCRIPTION) problems.push(`${file}: description is ${desc.length} characters, max ${MAX_DESCRIPTION}`);
  const limit = name === ROUTER ? MAX_ROUTER_DESCRIPTION : MAX_SKILL_DESCRIPTION;
  if (desc.length > limit) problems.push(`${file}: description is ${desc.length} characters; keep it to ${limit} so agents do not cut the skill list`);
  if (/ - /.test(desc)) problems.push(`${file}: description uses a spaced hyphen as a dash; use a comma, a colon or parentheses`);
  if (/^(the|a|an|rules|guide|how)\b/i.test(desc)) problems.push(`${file}: description starts with a noun phrase; start with what the skill does ("Audits ...")`);
  if (!/\buse\b/i.test(desc)) problems.push(`${file}: description does not say when to use the skill`);
  listSize += name.length + desc.length;
  const lines = text.split("\n").length;
  if (lines > MAX_LINES) problems.push(`${file}: ${lines} lines, keep under ${MAX_LINES}`);
  checkProse(text, file);
  checkVerdict(text, file);
  const body = withoutFrontmatter(text);
  checkUxgCommands(body, file);
  checkDates(body, file);
  if (mentionsUxg(body)) {
    if (!body.includes(PATH_NOTE) && !body.includes("${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs")) {
      problems.push(`${file}: uses \`uxg\` without the "Running \`uxg\`" path note; the script is not on the PATH`);
    }
    if (!/Node\.js/.test(fm.compatibility ?? "")) problems.push(`${file}: uses \`uxg\`; say "Node.js 20 or later" in the compatibility field`);
  }
  const bodyLines = body.split("\n").filter((l) => l.trim() && !l.startsWith("#")).length;
  if (bodyLines < MIN_BODY_LINES) {
    problems.push(`${file}: only ${bodyLines} lines of method; a skill that points to another skill belongs in a platform command`);
  }

  // Relative links must resolve inside the skill folder.
  for (const [, target] of text.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
    if (/^[a-z]+:/i.test(target) || target.startsWith("../")) continue;
    if (!existsSync(join(ROOT, "skills", name, target))) problems.push(`${file}: broken link ${target}`);
  }
  // Each skill must stand alone: no links outside its own folder (Agent Skills valid-refs).
  for (const [, rel] of text.matchAll(/\]\((\.\.\/[^)]+)\)/g)) {
    problems.push(`${file}: link ${rel} leaves the skill folder; copy the file into references/`);
  }
  // Shared references copied into a skill must match the original in using-ux-grandmaster.
  const shared = join(skillsDir, "using-ux-grandmaster", "references");
  if (name !== "using-ux-grandmaster" && existsSync(join(skillsDir, name, "references"))) {
    for (const f of readdirSync(join(skillsDir, name, "references"))) {
      const orig = join(shared, f);
      if (existsSync(orig) && readFileSync(orig, "utf8") !== readFileSync(join(skillsDir, name, "references", f), "utf8")) {
        problems.push(`skills/${name}/references/${f}: differs from skills/using-ux-grandmaster/references/${f}; keep the copies identical`);
      }
    }
  }
  checkSkillRefs(text, file);
  const refs = join(skillsDir, name, "references");
  if (existsSync(refs)) {
    for (const f of readdirSync(refs)) {
      const t = readFileSync(join(refs, f), "utf8");
      checkProse(t, join("skills", name, "references", f));
      checkVerdict(t, join("skills", name, "references", f));
      checkSkillRefs(t, join("skills", name, "references", f));
      checkUxgCommands(t, join("skills", name, "references", f));
      checkDates(t, join("skills", name, "references", f));
    }
  }
}

// Backticked skill names must exist, wherever they appear.
function checkSkillRefs(text, file) {
  for (const [, ref] of text.matchAll(SKILL_REF)) {
    if (!skillNames.includes(ref)) problems.push(`${file}: refers to unknown skill \`${ref}\``);
  }
}

// Commands, always-on rules, context files and the session note name skills too.
const extra = [
  ...["commands", "hooks", "rules", "com.github.copilot/commands", "com.github.copilot/rules"].flatMap((d) =>
    existsSync(join(ROOT, d)) ? readdirSync(join(ROOT, d)).map((f) => join(d, f)) : [],
  ),
  "GEMINI.md",
  "README.md",
];
for (const f of extra) {
  if (existsSync(join(ROOT, f))) checkSkillRefs(readFileSync(join(ROOT, f), "utf8"), f);
}

// agents/*.md are the portable sources; agents/claude/ and com.github.copilot/agents/
// are generated from them with the tools each platform allows.
const agentFiles = readdirSync(join(ROOT, "agents")).filter((f) => f.endsWith(".md"));
for (const f of agentFiles) {
  const file = join("agents", f);
  const text = readFileSync(join(ROOT, file), "utf8");
  const fm = frontmatter(text, file);
  const body = withoutFrontmatter(text);
  if (!fm.name || !fm.description) problems.push(`${file}: needs name and description`);
  if (fm.name && `${fm.name}.md` !== f) problems.push(`${file}: name "${fm.name}" does not match file name`);
  for (const key of Object.keys(fm)) {
    if (!["name", "description"].includes(key)) problems.push(`${file}: frontmatter key "${key}" is not portable (Gemini CLI refuses the file); set it per platform in build-platforms.mjs`);
  }
  if (!/use proactively/i.test(fm.description ?? "")) problems.push(`${file}: description should say when to "use proactively", so agents start it by themselves`);
  if (mentionsUxg(body) && !body.includes(PATH_NOTE)) problems.push(`${file}: uses \`uxg\` without the "Running \`uxg\`" path note; a subagent does not see the skill that has it`);
  if (!/do not start another/i.test(body)) problems.push(`${file}: say that the agent does the work itself and must not start another one`);
  checkProse(text, file);
  checkVerdict(text, file);
  checkSkillRefs(text, file);
  checkUxgCommands(body, file);
  for (const copy of [join("agents", "claude", f), join("com.github.copilot", "agents", f.replace(/\.md$/, ".agent.md"))]) {
    if (!existsSync(join(ROOT, copy))) {
      problems.push(`${copy}: missing; run node scripts/build-platforms.mjs`);
      continue;
    }
    const tools = frontmatter(readFileSync(join(ROOT, copy), "utf8"), copy).tools ?? "";
    if (!tools) problems.push(`${copy}: needs a tools list; without one the agent inherits every tool`);
    if (/\b(Agent|Task|Write|Edit|NotebookEdit)\b|"(edit|agent|task)"/.test(tools)) problems.push(`${copy}: a reviewer must not edit files or start agents`);
  }
}

for (const f of ["README.md", "evals/README.md", "evals/RESULTS.md", "docs/build-log.md", "docs/platforms.md", "docs/roadmap.md", "docs/library.md", "CONTRIBUTING.md", "SECURITY.md"]) {
  if (existsSync(join(ROOT, f))) checkProse(readFileSync(join(ROOT, f), "utf8"), f);
}

if (listSize > WARN_LIST_SIZE) warnings.push(`skill names and descriptions add up to ${listSize} characters; over ${WARN_LIST_SIZE}, agents with small list budgets drop some`);
if (warnings.length) console.warn(`${warnings.length} warning(s):\n${warnings.map((w) => `- ${w}`).join("\n")}`);
if (problems.length) {
  console.error(`${problems.length} problem(s):\n${problems.map((p) => `- ${p}`).join("\n")}`);
  process.exit(1);
}
console.log(`${skillNames.length} skills and ${agentFiles.length} agents pass. Skill list: ${listSize} characters.`);
