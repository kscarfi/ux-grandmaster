#!/usr/bin/env node
// Builds the Figma edition: one Markdown file per skill, ready to upload as a Figma
// custom skill. A source in figma/src/<name>.md may hold lines of the form
// {{shared:<block>}}; each is replaced with figma/src/_shared/<block>.md, so that the
// rules every skill needs are written once. The result goes to figma/skills/<name>.md
// and is checked against Figma's limits and this project's writing rules.
//
// Usage: node scripts/build-figma-skills.mjs [--check] [--root <folder>]
//   --check   Write nothing. Exit 1 when a built file differs from its source.
//   --root    The repository to work on. Default: this repository.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const rootAt = args.indexOf("--root");
const ROOT = rootAt >= 0 ? resolve(args[rootAt + 1]) : resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "figma", "src");
const SHARED = join(SRC, "_shared");
const OUT = join(ROOT, "figma", "skills");

// Limits of a Figma custom skill, from the create_custom_skill tool of the Figma MCP
// server (read 2027-01-02): name 1 to 64 characters, description 1 to 1,024, instructions
// 1 to 65,536. Whether the upload counts characters or bytes, and whether the frontmatter
// counts, is not documented, so the whole file must fit in 65,536 bytes.
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_NAME = 64;
const MAX_DESCRIPTION = 1024;
const MAX_FILE_BYTES = 65536;
const WARN_FILE_BYTES = 40000; // "More context isn't always better" (Figma help center).
const WARN_DESCRIPTION = 400;
const PREFIX = "uxg-"; // One family in the slash menu, and no clash with other people's names.

// Tools of the Figma MCP server on 2027-01-02. A backticked name that looks like a tool
// and is not in this list is a made-up tool.
const TOOLS = new Set(
  `add_code_connect_map create_branch create_custom_skill create_generative_plugin create_new_file create_session
  create_shader download_assets edit_custom_skill export_video generate_diagram generate_figma_design generate_image
  generate_vector_illustration get_code_connect_map get_code_connect_suggestions get_comments
  get_context_for_code_connect get_design_context get_figjam get_figma_skill get_generative_plugin
  get_interaction_context get_libraries get_library_guidelines get_metadata get_motion_context get_screenshot
  get_shader get_variable_defs html_to_figma list_file_shaders list_generative_plugins list_library_guidelines
  list_shaders save_file_version search_design_system send_code_connect_mappings send_code_to_figma send_feedback
  set_comment_resolved_state update_generative_plugin update_library_guidelines update_shader upload_assets
  use_figma whoami`.split(/\s+/),
);
const TOOL_LIKE = /`((?:get|use|create|generate|search|list|set|upload|send|add|update|download|export|save|edit|figma)_[a-z_]+)`/g;

const HYPE = /\b(revolutionary|seamless(ly)?|magic(al(ly)?)?|effortless(ly)?|supercharge[ds]?|game-?changing|unlock(s|ed|ing)?|elevate[ds]?|delightful(ly)?)\b/i;
// A Figma skill runs alone: no helper script, no subagent, no project folder, no other
// file, no other product. Each of these names one of those.
const FOREIGN = [
  [/\buxg\b(?!-[a-z])/, "names the uxg helper, which Figma does not have"],
  [/\bsubagents?\b/i, "names subagents, which Figma does not have"],
  [/\b(design-critic|accessibility-auditor|usability-walker|research-scout)\b/, "names an agent of the plugin"],
  [/\breferences\//, "points to a references folder; a Figma skill is one file"],
  [/\bdesign\/(brief|decisions|handoff|measurement-plan)/, "points to a project file"],
  [/CLAUDE_PLUGIN_ROOT|\bClaude\b|\bCodex\b|\bCopilot\b|\bGemini\b|AskUserQuestion/, "names another product or its tool"],
  [/https?:\/\//, "holds a web address"],
  [/\{\{[^}]*\}\}/, "holds a placeholder that was not filled in"],
];
// An audit in Figma tests only part of WCAG, so no report may say that a design meets it.
const FULL_VERDICT = /\*\*Meets WCAG\b[^*\n]*\*\*|(?<!["'`\u201c][*_]*)\b(?:verdict|accessibility)[*_]*:[*_\s]*meets WCAG\b/i;
const REQUIRED_HEADINGS = ["## When to use", "## Working in Figma", "## What this skill does not do"];

const problems = [];
const warnings = [];
const rel = (...p) => ["figma", ...p].join("/");

if (!existsSync(SRC)) {
  console.error(`No figma/src folder in ${ROOT}`);
  process.exit(1);
}
const shared = new Map();
if (existsSync(SHARED)) {
  for (const f of readdirSync(SHARED).filter((f) => f.endsWith(".md")).sort()) {
    shared.set(f.slice(0, -3), readFileSync(join(SHARED, f), "utf8").replace(/\r\n/g, "\n").trimEnd());
  }
}
const sources = readdirSync(SRC).filter((f) => f.endsWith(".md")).sort();
const names = new Set(sources.map((f) => f.slice(0, -3)));
const usedShared = new Set();
const seenDescriptions = new Map();
const built = new Map();

for (const file of sources) {
  const name = file.slice(0, -3);
  const where = rel("src", file);
  const source = readFileSync(join(SRC, file), "utf8").replace(/\r\n/g, "\n");
  const text =
    source
      .split("\n")
      .map((line) => {
        const m = line.match(/^\{\{shared:([a-z0-9-]+)\}\}$/);
        if (!m) return line;
        if (!shared.has(m[1])) {
          problems.push(`${where}: no shared block "${m[1]}" in figma/src/_shared`);
          return line;
        }
        usedShared.add(m[1]);
        return shared.get(m[1]);
      })
      .join("\n")
      .trimEnd() + "\n";
  built.set(name, text);

  const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) {
    problems.push(`${where}: no frontmatter at the top`);
    continue;
  }
  const keys = fm[1].split("\n").map((l) => l.match(/^([A-Za-z][\w-]*):\s?(.*)$/));
  if (keys.some((k) => !k)) problems.push(`${where}: frontmatter has a line that is not "key: value" on one line`);
  const fields = Object.fromEntries(keys.filter(Boolean).map((k) => [k[1], k[2]]));
  const order = keys.filter(Boolean).map((k) => k[1]).join(",");
  // Figma's own skills use name and description; what the upload does with other fields is unknown.
  if (order !== "name,description") problems.push(`${where}: frontmatter must be name, then description, and nothing else (found: ${order})`);
  if (fields.name !== name) problems.push(`${where}: name "${fields.name}" is not the file name "${name}"`);
  if (!NAME.test(name) || name.length > MAX_NAME) problems.push(`${where}: "${name}" is not a valid Figma skill name (lowercase letters, digits, single hyphens, at most ${MAX_NAME})`);
  if (!name.startsWith(PREFIX)) problems.push(`${where}: the name must start with "${PREFIX}"`);
  const description = (fields.description ?? "").replace(/^"(.*)"$/, "$1");
  if (!description || description.length > MAX_DESCRIPTION) problems.push(`${where}: description has ${description.length} characters; Figma allows 1 to ${MAX_DESCRIPTION}`);
  else if (description.length > WARN_DESCRIPTION) warnings.push(`${where}: description has ${description.length} characters; short ones read better in the slash menu`);
  if (/^["']|["']$/.test(fields.description ?? "") && !/^"(.*)"$/.test(fields.description)) problems.push(`${where}: description has an unbalanced quote`);
  if (/:\s/.test(description) && !/^"(.*)"$/.test(fields.description)) problems.push(`${where}: description contains ": " and must be wrapped in double quotes to stay valid YAML`);
  if (seenDescriptions.has(description)) problems.push(`${where}: same description as ${seenDescriptions.get(description)}`);
  seenDescriptions.set(description, where);

  const body = text.slice(fm[0].length);
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes > MAX_FILE_BYTES) problems.push(`${where}: built file is ${bytes} bytes; Figma allows ${MAX_FILE_BYTES}`);
  else if (bytes > WARN_FILE_BYTES) warnings.push(`${where}: built file is ${bytes} bytes; long skills are followed less well`);
  if (!/^\s*# \S/.test(body)) problems.push(`${where}: the body must start with a "# Title" line`);
  for (const h of REQUIRED_HEADINGS) {
    if (!body.split("\n").includes(h)) problems.push(`${where}: no "${h}" section`);
  }
  if (shared.has("footer") && !body.trimEnd().endsWith(shared.get("footer"))) problems.push(`${where}: the last line must be the shared footer`);
  if (text.includes("\u2014")) problems.push(`${where}: contains an em dash`);
  const hype = text.match(HYPE);
  if (hype) problems.push(`${where}: hype word "${hype[0]}"`);
  for (const [pattern, why] of FOREIGN) {
    const m = text.match(pattern);
    if (m) problems.push(`${where}: "${m[0]}" ${why}`);
  }
  const verdict = text.match(FULL_VERDICT);
  if (verdict) problems.push(`${where}: gives the verdict "${verdict[0]}"; write "No AA failure found in what was tested" and what was tested`);
  for (const m of text.matchAll(TOOL_LIKE)) {
    if (!TOOLS.has(m[1])) problems.push(`${where}: \`${m[1]}\` is not a tool of the Figma MCP server`);
  }
  for (const m of text.matchAll(/(?<![\w/])\/(uxg?-[a-z0-9-]+)/g)) {
    if (!names.has(m[1])) problems.push(`${where}: /${m[1]} is not a skill of this edition`);
  }
  const fences = (text.match(/^```/gm) ?? []).length;
  if (fences % 2) problems.push(`${where}: a code fence is not closed`);
}

for (const block of shared.keys()) {
  if (!usedShared.has(block)) warnings.push(`${rel("src", "_shared", block + ".md")}: no skill uses this block`);
}

if (existsSync(OUT)) {
  for (const f of readdirSync(OUT).filter((f) => f.endsWith(".md"))) {
    if (!names.has(f.slice(0, -3))) problems.push(`${rel("skills", f)}: no source in figma/src; remove it or add the source`);
  }
}
let stale = 0;
for (const [name, text] of built) {
  const target = join(OUT, `${name}.md`);
  const current = existsSync(target) ? readFileSync(target, "utf8").replace(/\r\n/g, "\n") : null;
  if (current === text) continue;
  if (CHECK) {
    stale++;
    problems.push(`${rel("skills", name + ".md")}: out of date; run node scripts/build-figma-skills.mjs`);
  } else {
    mkdirSync(OUT, { recursive: true });
    writeFileSync(target, text);
  }
}

// The text for each skill's Community page lives beside the skills.
const LISTING_LAST_LINE = "Part of UX Grandmaster for Figma. Open source under the MIT license.";
const listingFile = join(ROOT, "figma", "listing.json");
if (existsSync(listingFile)) {
  let listing = {};
  try {
    listing = JSON.parse(readFileSync(listingFile, "utf8"));
  } catch (e) {
    problems.push(`${rel("listing.json")}: not valid JSON (${e.message})`);
  }
  const titles = new Map();
  for (const name of names) {
    const entry = listing[name];
    if (!entry) {
      problems.push(`${rel("listing.json")}: no entry for ${name}`);
      continue;
    }
    for (const key of ["title", "tagline", "description", "category"]) {
      if (typeof entry[key] !== "string" || !entry[key].trim()) problems.push(`${rel("listing.json")}: ${name} has no ${key}`);
    }
    const all = Object.values(entry).flat().filter((v) => typeof v === "string").join("\n");
    if (all.includes("\u2014")) problems.push(`${rel("listing.json")}: ${name} contains an em dash`);
    const hype = all.match(HYPE);
    if (hype) problems.push(`${rel("listing.json")}: ${name} has the hype word "${hype[0]}"`);
    if (/https?:\/\//.test(all)) problems.push(`${rel("listing.json")}: ${name} holds a web address; Figma's creator agreement does not allow advertising outside files`);
    if ((entry.tagline ?? "").length > 80) problems.push(`${rel("listing.json")}: ${name} tagline is longer than 80 characters`);
    if ((entry.title ?? "").length > 40) problems.push(`${rel("listing.json")}: ${name} title is longer than 40 characters`);
    const twin = titles.get(entry.title);
    if (twin) problems.push(`${rel("listing.json")}: ${name} and ${twin} have the same title`);
    else if (entry.title) titles.set(entry.title, name);
    const length = (entry.description ?? "").length;
    if (length < 500 || length > 900) problems.push(`${rel("listing.json")}: ${name} description has ${length} characters; it needs 500 to 900`);
    if (!(entry.description ?? "").endsWith(LISTING_LAST_LINE)) problems.push(`${rel("listing.json")}: ${name} description does not end with "${LISTING_LAST_LINE}"`);
    const prompts = Array.isArray(entry.examplePrompts) ? entry.examplePrompts : [];
    if (prompts.length !== 3) problems.push(`${rel("listing.json")}: ${name} needs three example prompts, it has ${prompts.length}`);
    for (const prompt of prompts) {
      if (typeof prompt !== "string" || !prompt.startsWith(`/${name}`)) problems.push(`${rel("listing.json")}: an example prompt of ${name} does not start with /${name}`);
    }
    if (typeof entry.thumbnailIdea !== "string" || !entry.thumbnailIdea.trim()) problems.push(`${rel("listing.json")}: ${name} has no thumbnailIdea`);
  }
  for (const name of Object.keys(listing)) if (!names.has(name)) problems.push(`${rel("listing.json")}: entry "${name}" has no skill`);

  // The table of skills in figma/README.md is made from the listing, in its order.
  const readmeFile = join(ROOT, "figma", "README.md");
  if (existsSync(readmeFile)) {
    const readme = readFileSync(readmeFile, "utf8").replace(/\r\n/g, "\n");
    const cell = (t) => String(t ?? "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
    const rows = Object.entries(listing)
      .filter(([name]) => names.has(name))
      .map(([name, e]) => `| [\`/${name}\`](skills/${name}.md) | ${cell(e.title)} | ${cell(e.tagline)} | ${cell(e.category)} |`);
    const table = ["| Skill | Name | What you get | Category |", "|---|---|---|---|", ...rows].join("\n");
    const marked = /<!-- skills:start -->\n[\s\S]*?<!-- skills:end -->/;
    if (!marked.test(readme)) problems.push(`${rel("README.md")}: no <!-- skills:start --> and <!-- skills:end --> lines for the table of skills`);
    else {
      const next = readme.replace(marked, () => `<!-- skills:start -->\n${table}\n<!-- skills:end -->`);
      if (next !== readme) {
        if (CHECK) problems.push(`${rel("README.md")}: the table of skills is out of date; run node scripts/build-figma-skills.mjs`);
        else writeFileSync(readmeFile, next);
      }
    }
  }
}

for (const w of warnings) console.log(`warning: ${w}`);
if (problems.length) {
  for (const p of problems) console.error(p);
  console.error(`\n${problems.length} problem(s) in the Figma edition.`);
  process.exit(1);
}
const sizes = [...built].map(([n, t]) => [n, Buffer.byteLength(t, "utf8")]);
const largest = sizes.reduce((a, b) => (b[1] > a[1] ? b : a), ["", 0]);
console.log(
  `${built.size} Figma skills ${CHECK ? "up to date" : "built"}` +
    (built.size ? `; largest ${largest[0]} with ${largest[1]} of ${MAX_FILE_BYTES} bytes.` : "."),
);
