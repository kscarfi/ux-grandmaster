#!/usr/bin/env node
// Generates every platform manifest and platform-specific copy from the single
// sources of truth: package.json (version), skills/, agents/ and the texts below.
// Also copies the blocks that a skill and an agent share (see SHARED).
// Run `node scripts/build-platforms.mjs` after changing those, and
// `node scripts/build-platforms.mjs --check` in CI to fail on drift.
//
// Formats were checked against each platform's official docs on 2026-11-19, and
// against the real CLIs (Claude Code 2.1.358, Copilot CLI 1.0.129, Codex CLI
// 0.180.0, Gemini CLI 0.74.1, Qwen Code 0.35.1) on 2026-12-31.
// See docs/platforms.md for the sources and findings.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

const META = {
  name: "ux-grandmaster",
  displayName: "UX Grandmaster",
  version: pkg.version,
  description:
    "A design methodology for AI agents: frame the problem, research, design with your system, get an independent critique, prove accessibility, then hand off.",
  author: { name: "Kemal Salih Carfi", url: "https://kscarfi.com" },
  homepage: "https://github.com/kscarfi/ux-grandmaster",
  repository: "https://github.com/kscarfi/ux-grandmaster",
  license: "MIT",
  keywords: ["design", "ux", "ui", "accessibility", "research", "design-systems", "critique", "wcag"],
};

const OWNER = { name: "Kemal Salih Carfi", url: "https://kscarfi.com" };

// The one text that starts UX Grandmaster on design work. Every always-on file,
// rule and session hook below is generated from it, so they cannot drift apart.
const bootstrap = (skill = "using-ux-grandmaster") => `UX Grandmaster is installed: a design methodology plugin (frame, research, explore, design inside the design system and platform guidelines, independent critique, measured accessibility, verify, hand off, measure).

When a request involves designing, building, reviewing, critiquing, auditing or polishing anything a user sees (a screen, page, flow, component, app or UX copy), or choosing or checking its colors, type, layout, theme or design tokens, shares a Figma or design tool link, a UI screenshot, research notes or UX data, asks whether something is good, easy to use, accessible or ready to ship, asks how other products handle something or for research with users, or concerns design teams (DesignOps, ResearchOps, AI in design, collaboration, leadership, careers), the first step is to load the "${skill}" skill, before writing any design, code or review. That skill sizes the task and picks one skill or a chain of skills from the message and the attached files. A request like "design a screen" with no information about its users starts with framing questions, not a finished screen. This also holds for a short question that you could answer yourself and when there are no files to open. Backend, data pipeline, infrastructure, type, test and rename work does not use it.`;
const BOOTSTRAP = bootstrap();

// Short commands. They are platform commands, not skills: a skill that only
// points at another skill adds noise to the skill list (awesome-copilot review,
// 2026-12-07). Generated for platforms with a command format: Claude Code and
// Cursor (Markdown, commands/), Gemini CLI (TOML, commands/) and GitHub Copilot
// (Markdown, com.github.copilot/commands/). Claude Code reads only the .md files
// in commands/ and Gemini CLI only the .toml files, so both can live there.
// On other platforms the user asks in words and using-ux-grandmaster routes it.
const COMMANDS = {
  brief: {
    description: "Frame a design problem and write an approved design brief",
    hint: "[design problem]",
    body: "Use UX Grandmaster's `framing-design-problems` skill on the request below. When the user confirms the problem statement and the success metric, continue with `writing-design-briefs` and save the approved brief to `design/brief.md`.",
  },
  research: {
    description: "Plan design research or run sourced desk research",
    hint: "[topic or question]",
    body: "Use UX Grandmaster's `researching-users-and-markets` skill on the topic below. If no topic is given, ask for the research question first. If the user shares data files instead of a topic, use `analyzing-ux-data`.",
  },
  critique: {
    description: "Get an independent, severity-ranked critique of a design",
    hint: "[file, URL, Figma link or screenshot]",
    body: "Use UX Grandmaster's `critiquing-designs` skill on the design named below. If none is named, use the design most recently worked on in this session, and say which one. Return the verdict and the severity-ranked table.",
  },
  a11y: {
    description: "Audit a design or page against WCAG 2.2 AA",
    hint: "[file, URL or token file]",
    body: "Use UX Grandmaster's `auditing-accessibility` skill on the target named below. If none is named, use the design most recently worked on in this session, and say which one. Start the report with the one-line verdict.",
  },
  handoff: {
    description: "Prepare a developer handoff spec with acceptance criteria",
    hint: "[screen or flow]",
    body: "Use UX Grandmaster's `verifying-before-handoff` skill on the design named below; if it does not pass, report what blocks handoff and stop. When it passes, use `preparing-handoff` and save the spec under `design/handoff/`.",
  },
  "ux-check": {
    description: "Find UX and accessibility problems in this code, with file and line",
    hint: "[folder, file or URL]",
    body: "Use UX Grandmaster's `reviewing-ux-in-code` skill on the target named below. With no target, review the current change (`git diff` against the main branch) if there is one, otherwise the whole project. Keep it fast: scan the code, confirm each candidate in the code, check the platform guidelines, and report the top fixes first with file and line. Offer to apply them.",
  },
};

const json = (o) => JSON.stringify(o, null, 2) + "\n";
const files = new Map();
const put = (path, content) => files.set(path, content);

const stop = (problems) => {
  console.error(problems.join("\n"));
  process.exit(1);
};

// Shared blocks: text that a skill and an agent both need, because a subagent does
// not see the skill. It stands between <!-- shared:NAME --> and <!-- /shared:NAME -->
// in the source and is copied between the same markers in the targets.
const SHARED = {
  "wcag-checks": { source: "skills/auditing-accessibility/SKILL.md", targets: ["agents/accessibility-auditor.md"] },
};
const MARKER = /<!-- (\/?)shared:([\w-]+) -->/g;
const blockOf = (name) => new RegExp(`(<!-- shared:${name} -->\n)([\\s\\S]*?)(<!-- /shared:${name} -->)`);
const markdownIn = (dir) =>
  readdirSync(join(ROOT, dir), { recursive: true })
    .map((f) => `${dir}/${f.replaceAll("\\", "/")}`)
    .filter((f) => f.endsWith(".md") && !f.startsWith("agents/claude/"))
    .sort();
const blocks = {};
{
  const problems = [];
  const holders = {};
  for (const file of [...markdownIn("skills"), ...markdownIn("agents")]) {
    const text = readFileSync(join(ROOT, file), "utf8");
    const seen = {};
    for (const [, close, name] of text.matchAll(MARKER)) (seen[name] ??= []).push(close ? "end" : "start");
    for (const [name, marks] of Object.entries(seen)) {
      if (![SHARED[name]?.source, ...(SHARED[name]?.targets ?? [])].includes(file)) {
        problems.push(`${file}: unknown shared block "${name}". Declare it in SHARED in scripts/build-platforms.mjs.`);
      } else if (marks.join() !== "start,end" || !blockOf(name).test(text)) {
        problems.push(`${file}: the block "${name}" needs one start and one end marker, each on its own line.`);
      } else (holders[name] ??= {})[file] = text.match(blockOf(name))[2];
    }
  }
  for (const [name, { source, targets }] of Object.entries(SHARED)) {
    const has = holders[name];
    // Nowhere: nothing to copy. On one side only: a marker was lost, and the copy would go stale unseen.
    if (!has || problems.length) continue;
    const missing = [source, ...targets].filter((f) => !(f in has));
    if (missing.length) problems.push(...missing.map((f) => `${f}: no block "${name}", but ${Object.keys(has).join(", ")} has one. Add <!-- shared:${name} --> and <!-- /shared:${name} --> to it, or remove them everywhere.`));
    blocks[name] = has[source];
  }
  if (problems.length) stop(problems);
}
const withShared = (text, file) =>
  Object.entries(blocks).reduce((t, [name, block]) => (SHARED[name].targets.includes(file) ? t.replace(blockOf(name), (m, start, old, end) => start + block + end) : t), text);
// Markers are for this script. A generated copy is what an agent reads, so it has none.
const withoutMarkers = (text) => text.replace(/<!-- (?:\/?shared:[\w-]+|checklist:(?:start|end)[^\n]*) -->\n/g, "").replace(/\n{3,}/g, "\n\n");

// Claude Code
const claudeManifestPath = ".claude-plugin/plugin.json";
// Asked by Claude Code when the plugin is enabled. The value reaches hooks only.
const USER_CONFIG = {
  library_path: {
    type: "directory",
    title: "Your design library (optional)",
    description:
      "A folder of design books, papers and notes you own. UX Grandmaster indexes it on your machine and cites it by title and page. Nothing is uploaded or shared. Leave empty to skip.",
  },
};
// Links read by Anthropic's directory listing (not by Claude Code itself).
const DIRECTORY_LINKS = {
  icon: "./assets/icon.png",
  documentationUrl: "https://github.com/kscarfi/ux-grandmaster#readme",
  supportUrl: "https://github.com/kscarfi/ux-grandmaster/issues",
  privacyPolicyUrl: "https://kscarfi.github.io/ux-grandmaster/privacy/",
  termsOfServiceUrl: "https://github.com/kscarfi/ux-grandmaster/blob/main/LICENSE",
};
const OPENAI_INTERFACE = {
  displayName: "UX Grandmaster",
  shortDescription: "Design method for AI agents",
  longDescription:
    "UX Grandmaster helps you design and review products the way a senior product designer would. It frames vague requests before designing, designs inside your design system and your platform's guidelines, finds UX and accessibility problems in your code with file and line, critiques designs with fresh eyes, and checks accessibility against WCAG 2.2 AA. It picks the right skill from your message and what you attach: a Figma link, a screenshot, code, interview notes or a CSV.",
  developerName: "Kemal Salih Carfi",
  category: "Productivity",
  capabilities: ["Read", "Write"],
  websiteURL: "https://kscarfi.github.io/ux-grandmaster/",
  supportURL: "https://github.com/kscarfi/ux-grandmaster/issues",
  privacyPolicyURL: "https://kscarfi.github.io/ux-grandmaster/privacy/",
  termsOfServiceURL: "https://github.com/kscarfi/ux-grandmaster/blob/main/LICENSE",
  defaultPrompt: [
    "Design a money transfer screen for our banking app.",
    "Check my app for UX and accessibility problems.",
    "What did we learn from these interview notes?",
  ],
  brandColor: "#1B1F3B",
  composerIcon: "./assets/icon.png",
  logo: "./assets/icon.png",
};
// Hosts that the skills and scripts reach. The field only tells people what to expect:
// `claude plugin validate` lists the hosts, and nothing is allowed or blocked by it
// (plugin manifest reference, read 2026-12-31). So the hosts that only `uxg setup` needs,
// npm and the Playwright downloads, belong here too.
const NETWORK_HOSTS = [
  // The Figma API, and the bucket its links to exported images point to. Figma's docs do not
  // name the bucket; the name comes from responses quoted by others (searched 2026-12-31).
  "api.figma.com", "figma-alpha-api.s3.us-west-2.amazonaws.com",
  "developer.apple.com", "developer.android.com", "m3.material.io", "developers.meta.com",
  "learn.microsoft.com", "fluent2.microsoft.design", "www.w3.org", "developer.mozilla.org", "web.dev",
  "docs.flutter.dev", "reactnative.dev", "www.nngroup.com", "baymard.com", "design-system.service.gov.uk",
  "registry.npmjs.org", "cdn.playwright.dev", "playwright.download.prss.microsoft.com",
];
// Subagents. agents/<name>.md is the source: name and description only, because
// Gemini CLI refuses an agent file with any key or tool name it does not know.
// Claude Code and Copilot get copies that also limit the tools: a reviewer can
// read, run the uxg checks and look at Figma, but cannot edit or start agents.
// Tool names that a session does not have are ignored (Claude Code 2.1.358).
const FIGMA_READ = ["get_screenshot", "get_metadata", "get_design_context", "get_variable_defs"];
const CLAUDE_FIGMA_SERVERS = ["figma", "Figma", "plugin_figma_figma", "claude_ai_Figma"];
const LOOK = {
  claude: ["Read", "Glob", "Grep", "Bash", "WebFetch", ...CLAUDE_FIGMA_SERVERS.flatMap((s) => FIGMA_READ.map((t) => `mcp__${s}__${t}`))],
  copilot: ["read", "search", "shell", "web", ...FIGMA_READ.map((t) => `figma/${t}`)],
};
const AGENT_TOOLS = {
  "design-critic": LOOK,
  "accessibility-auditor": LOOK,
  "usability-walker": LOOK,
  "research-scout": { claude: ["Read", "Glob", "Grep", "WebSearch", "WebFetch"], copilot: ["read", "search", "web"] },
};
// The critic carries the whole checklist, so a critique does not depend on the
// subagent finding a file in another folder.
const CHECKLIST = readFileSync(join(ROOT, "skills", "critiquing-designs", "references", "checklist.md"), "utf8")
  .trim()
  .replace(/^(#+) /gm, "#$1 ");
const agentSource = {};
for (const f of readdirSync(join(ROOT, "agents")).filter((f) => f.endsWith(".md"))) {
  const name = f.replace(/\.md$/, "");
  if (!AGENT_TOOLS[name]) throw new Error(`agents/${f}: add its tools to AGENT_TOOLS`);
  agentSource[name] = withShared(readFileSync(join(ROOT, "agents", f), "utf8"), `agents/${f}`).replace(
    /(<!-- checklist:start[^\n]*-->\n)[\s\S]*?(<!-- checklist:end -->)/,
    (m, start, end) => `${start}\n${CHECKLIST}\n\n${end}`,
  );
  put(`agents/${f}`, agentSource[name]);
}
const withTools = (text, value) => text.replace(/^(---\n[\s\S]*?)\n---\n/, (m, head) => `${head}\ntools: ${value}\n---\n`);

// Claude Code fills in \${CLAUDE_PLUGIN_ROOT} in agent text, so its copies hold real paths.
const RUN_CLAUDE =
  '> **Running `uxg`:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs" <command>`. If Node.js is missing, measure with a tool you have, or write "not measured". Below, `uxg <command>` is short for this.';
for (const [name, text] of Object.entries(agentSource)) {
  put(
    `agents/claude/${name}.md`,
    withTools(withoutMarkers(text), AGENT_TOOLS[name].claude.join(", "))
      .replace(/^> \*\*Running `uxg`:\*\*.*$/m, () => RUN_CLAUDE)
      .replace(/`(skills\/[^`]+)` in the plugin's folder/g, (m, path) => `\`\${CLAUDE_PLUGIN_ROOT}/${path}\``),
  );
}

// Claude Code: hooks/claude-hooks.json, named in the manifest. Not hooks/hooks.json,
// because Cursor and Gemini CLI read that file by default and would run a hook
// written for another agent. The note is a static file printed with cat, so it
// also works on a computer without Node.js.
put(
  claudeManifestPath,
  json({
    ...META,
    ...DIRECTORY_LINKS,
    agents: Object.keys(agentSource).map((n) => `./agents/claude/${n}.md`),
    hooks: "./hooks/claude-hooks.json",
    network: { hosts: NETWORK_HOSTS },
    userConfig: USER_CONFIG,
  }),
);
const sessionNote = (text) => JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: text } }) + "\n";
const sessionHooks = (commands) =>
  json({ hooks: { SessionStart: [{ matcher: "startup|resume|clear|compact", hooks: commands.map((command) => ({ type: "command", command })) }] } });
put(
  "hooks/claude-note.json",
  sessionNote(
    `${bootstrap("ux-grandmaster:using-ux-grandmaster")}\n\nShort commands the user can type: ${Object.keys(COMMANDS).map((n, i) => (i ? `:${n}` : `/ux-grandmaster:${n}`)).join(", ")}.`,
  ),
);
put(
  "hooks/claude-hooks.json",
  sessionHooks([
    'cat "${CLAUDE_PLUGIN_ROOT}/hooks/claude-note.json"',
    // The library folder chosen at install reaches hooks only, so the hook passes it on. With no folder
    // it prints an empty line. One expansion instead of an "if", because Windows without Git Bash runs
    // hooks in PowerShell, where a shell "if" is a syntax error (PowerShell prints the empty line).
    'echo "${CLAUDE_PLUGIN_OPTION_LIBRARY_PATH:+The user chose a design library for UX Grandmaster: $CLAUDE_PLUGIN_OPTION_LIBRARY_PATH - when a design decision needs a source, search it with the uxg library search command, which the skills explain. If uxg library status shows no index, run uxg library index --dir with that folder once.}"',
  ]),
);
for (const [name, c] of Object.entries(COMMANDS)) {
  put(
    `commands/${name}.md`,
    `---\ndescription: ${c.description}\nargument-hint: "${c.hint}"\ndisable-model-invocation: true\n---\n\n${c.body}\n\nRequest: $ARGUMENTS\n`,
  );
}
put(
  ".claude-plugin/marketplace.json",
  json({
    name: "ux-grandmaster",
    description: "UX Grandmaster: a design methodology plugin for AI agents.",
    owner: OWNER,
    plugins: [{ name: META.name, source: "./", description: META.description }],
  }),
);

// Agent Plugins 1.1.0 (Codex, Cursor, GitHub Copilot, VS Code, Kiro)
put(
  "plugin.json",
  // Agent Plugins 1.0.0, not 1.1.0: Codex CLI 0.170 rejects 1.1.0 manifests, and 1.0.0 has no displayName.
  json({
    $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
    ...(({ displayName, ...rest }) => rest)(META),
    // Read by Codex and the OpenAI plugin portal (developers.openai.com/plugins/deploy/submission).
    // Codex reads hooks for an Agent Plugins plugin only from this field, not from
    // hooks/hooks.json (Codex CLI 0.180.0), and asks the user to trust them once.
    extensions: { "com.openai": { interface: OPENAI_INTERFACE, hooks: "./hooks/codex-hooks.json" } },
  }),
);
put("hooks/codex-note.json", sessionNote(BOOTSTRAP));
put("hooks/codex-hooks.json", sessionHooks(['cat "${PLUGIN_ROOT}/hooks/codex-note.json"']));

// Codex marketplace
put(
  ".agents/plugins/marketplace.json",
  json({
    name: "ux-grandmaster",
    owner: OWNER,
    plugins: [{ name: META.name, source: "./", description: META.description }],
  }),
);

// GitHub Copilot reads its own folder: agents (.agent.md), an always-on rule and
// short commands. The rule must be .mdc: .md and .instructions.md files there are
// ignored (Copilot CLI 1.0.129).
for (const [name, text] of Object.entries(agentSource)) {
  put(`com.github.copilot/agents/${name}.agent.md`, withTools(withoutMarkers(text), JSON.stringify(AGENT_TOOLS[name].copilot)));
}
put(
  "com.github.copilot/rules/ux-grandmaster.mdc",
  `---\ndescription: Use UX Grandmaster on design work\nalwaysApply: true\n---\n\n${BOOTSTRAP}\n`,
);
for (const [name, c] of Object.entries(COMMANDS)) {
  put(
    `com.github.copilot/commands/${name}.md`,
    `---\ndescription: ${c.description}\nargument-hint: "${c.hint}"\n---\n\n${c.body}\n\nRequest: $ARGUMENTS\n`,
  );
}
put(
  ".github/plugin/marketplace.json",
  json({
    name: "ux-grandmaster",
    owner: OWNER,
    plugins: [{ name: META.name, source: "./", description: META.description }],
  }),
);

// Cursor: its own manifest so it also loads agents, commands and the always-on rule.
// Paths are listed one by one so the Claude Code copies and TOML files are left out.
put(
  ".cursor-plugin/plugin.json",
  json({
    name: META.name,
    description: META.description,
    version: META.version,
    logo: "assets/icon.png",
    author: { name: META.author.name },
    homepage: META.homepage,
    repository: META.repository,
    license: META.license,
    keywords: META.keywords,
    skills: "./skills/",
    agents: Object.keys(agentSource).map((n) => `./agents/${n}.md`),
    commands: Object.keys(COMMANDS).map((n) => `./commands/${n}.md`),
    rules: "./rules/",
  }),
);
put(
  ".cursor-plugin/marketplace.json",
  json({ name: "ux-grandmaster", owner: OWNER, plugins: [{ name: META.name, source: "./", description: META.description }] }),
);

// Always-on rule for Cursor and Antigravity
put(
  "rules/AGENTS.md",
  `---\ndescription: Use UX Grandmaster on design work\nalwaysApply: true\n---\n\n${BOOTSTRAP}\n`,
);

// Antigravity
put(
  ".antigravity-plugin/plugin.json",
  json({
    $schema: "https://antigravity.google/schemas/v1/plugin.json",
    name: META.name,
    displayName: META.displayName,
    logo: "assets/icon.svg",
    description: META.description,
    version: META.version,
    author: META.author,
    homepage: META.homepage,
    repository: META.repository,
    license: META.license,
    keywords: META.keywords,
    suggestedPrompts: [
      "Help me frame this design problem before we design anything",
      "Critique this screen and rank the issues by severity",
      "Audit this page against WCAG 2.2 AA",
    ],
  }),
);

// Gemini CLI: manifest, context file and TOML commands
put(
  "gemini-extension.json",
  json({ name: META.name, version: META.version, description: META.description, contextFileName: "GEMINI.md" }),
);
put("GEMINI.md", `# UX Grandmaster\n\n${BOOTSTRAP}\n\nSkills are in the \`skills/\` folder of this extension.\n`);
for (const [name, c] of Object.entries(COMMANDS)) {
  put(`commands/${name}.toml`, `description = "${c.description}"\nprompt = """\n${c.body}\n\nRequest: {{args}}\n"""\n`);
}

// Factory Droid
put(
  ".factory-plugin/plugin.json",
  json({ name: META.name, description: META.description, version: META.version, author: META.author, license: META.license }),
);

// Everything in these folders is written above, so any other file is left over from
// an older build or in the wrong place, and platforms would load it.
const GENERATED_FOLDERS = [
  "agents/claude", "commands", "com.github.copilot", "hooks", "rules",
  ".claude-plugin", ".cursor-plugin", ".antigravity-plugin", ".factory-plugin", ".agents", ".github/plugin",
];
const orphans = GENERATED_FOLDERS.filter((d) => existsSync(join(ROOT, d))).flatMap((d) =>
  readdirSync(join(ROOT, d), { recursive: true, withFileTypes: true })
    .filter((e) => !e.isDirectory() && ![".DS_Store", "Thumbs.db"].includes(e.name))
    .map((e) => relative(ROOT, join(e.parentPath ?? e.path, e.name)).replaceAll("\\", "/"))
    .filter((f) => !files.has(f)),
);

// Write or check
const check = process.argv.includes("--check");
const drift = [];
for (const [path, content] of files) {
  const full = join(ROOT, path);
  const current = existsSync(full) ? readFileSync(full, "utf8") : null;
  if (current === content) continue;
  if (check) drift.push(path);
  else {
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
}
const list = (names) => names.map((d) => `- ${d}`).join("\n");
const leftOver = `Not written by this script, in a folder where everything is. Delete them, or move them if they are sources. Files:\n${list(orphans)}`;
if (check) {
  if (drift.length) console.error(`Out of date. Run node scripts/build-platforms.mjs. Files:\n${list(drift)}`);
  if (orphans.length) console.error(leftOver);
  if (drift.length || orphans.length) process.exit(1);
  console.log(`All ${files.size} platform files are up to date.`);
} else {
  console.log(`Wrote ${files.size} platform files for version ${META.version}.`);
  if (orphans.length) console.warn(leftOver);
}
