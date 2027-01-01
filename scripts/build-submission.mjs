#!/usr/bin/env node
// Builds directory submission archives that follow each directory's rules. Prints the
// commit it was built from and writes it next to the output, in dist/<name>.build.json.
//
//   node scripts/build-submission.mjs openai
//     Skills-only archive for the OpenAI plugin portal (platform.openai.com/plugins).
//     Rules checked 2026-11-22 (developers.openai.com/plugins/guides/submit-claude-plugin):
//     .claude-plugin/plugin.json with a description and skills/<name>/SKILL.md at the root;
//     no lifecycle hooks; no userConfig; Claude-specific wording made provider-neutral;
//     commands and agents converted or left out.
//   node scripts/build-submission.mjs claude-directory
//     Text-only folder for the Claude directory; see buildClaudeDirectory below.

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
// Comments that build-platforms.mjs uses to copy a block. No agent needs to read them.
const SHARED_MARKER = /<!-- \/?shared:[\w-]+ -->\n/g;
const target = process.argv[2];
// See changedLinesWithNames().
const NAME_WITH_DOT = /[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)*\.\p{L}[\p{L}\p{N}_-]+/u;
const PUBLISHED = join(ROOT, "scripts", "directory-published.json");
// The rewordings of finishingPhrases() that found their sentence in this build.
const finished = new Set();

if (target === "claude-directory") {
  await buildClaudeDirectory();
  process.exit(0);
}
if (target === "claude-directory-published" && process.argv[3]) {
  recordPublished(process.argv[3]);
  process.exit(0);
}
if (target !== "openai") {
  console.error("Usage: node scripts/build-submission.mjs openai|claude-directory|claude-directory-published <commit>");
  process.exit(2);
}

const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
const out = join(ROOT, "dist");
const stage = join(out, "ux-grandmaster");
rmSync(stage, { recursive: true, force: true });
forgetStamp(`ux-grandmaster-${pkg.version}-openai`);
mkdirSync(join(stage, ".claude-plugin"), { recursive: true });

// Manifest without hooks, userConfig or Claude-only fields.
const manifest = JSON.parse(readFileSync(join(ROOT, ".claude-plugin", "plugin.json"), "utf8"));
for (const k of ["agents", "hooks", "userConfig", "network"]) delete manifest[k];
writeFileSync(join(stage, ".claude-plugin", "plugin.json"), JSON.stringify(manifest, null, 2) + "\n");

// Skills, with the Claude-only path variable replaced by the neutral relative path.
const NOTE_CLAUDE =
  /> \*\*Running `uxg`:\*\* `node "\$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/uxg\.mjs" <command>`\. If `\$\{CLAUDE_PLUGIN_ROOT\}` is not filled in on your platform, the script is `\.\.\/\.\.\/scripts\/uxg\.mjs` from this skill's folder\./g;
const NOTE_NEUTRAL = "> **Running `uxg`:** `node <this skill's folder>/../../scripts/uxg.mjs <command>`.";
for (const name of readdirSync(join(ROOT, "skills"))) {
  const src = join(ROOT, "skills", name);
  const dst = join(stage, "skills", name);
  cpSync(src, dst, { recursive: true });
  const file = join(dst, "SKILL.md");
  let text = readFileSync(file, "utf8").replace(NOTE_CLAUDE, NOTE_NEUTRAL);
  text = text.replace(/In Claude Code the path is `\$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/uxg\.mjs`\. /g, "").replace(SHARED_MARKER, "");
  writeFileSync(file, text);
}

// The helper the skills run, with every folder it reads (no tests, no build tools), and public files.
cpSync(join(ROOT, "scripts", "uxg.mjs"), join(stage, "scripts", "uxg.mjs"));
for (const d of readdirSync(join(ROOT, "scripts"), { withFileTypes: true })) {
  if (d.isDirectory() && d.name !== "test") cpSync(join(ROOT, "scripts", d.name), join(stage, "scripts", d.name), { recursive: true });
}
rmSync(join(stage, "scripts", "lib", "eval-gate.mjs"), { force: true });
for (const f of ["README.md", "LICENSE", "assets/icon.png"]) cpSync(join(ROOT, f), join(stage, f), { recursive: true });
// Root Agent Plugins manifest with extensions.com.openai.interface: the portal reads the listing from it.
// The portal takes no hooks, so the pointer to them goes too.
const portable = JSON.parse(readFileSync(join(ROOT, "plugin.json"), "utf8"));
delete portable.extensions["com.openai"].hooks;
writeFileSync(join(stage, "plugin.json"), JSON.stringify(portable, null, 2) + "\n");

// The Claude Code platform note is not useful in other agents.
rmSync(join(stage, "skills", "using-ux-grandmaster", "references", "claude-code.md"), { force: true });

// Fail if anything Claude-only is left.
const leftovers = listFiles(join(stage, "skills")).filter((f) => /CLAUDE_PLUGIN_ROOT|user_config\./.test(readFileSync(f, "utf8")));
if (leftovers.length) {
  console.error(`Claude-only references remain in:\n${leftovers.join("\n")}`);
  process.exit(1);
}

stamp(`ux-grandmaster-${pkg.version}-openai`, pkg.version);
const zip = join(out, `ux-grandmaster-${pkg.version}-openai.zip`);
rmSync(zip, { force: true });
const r = spawnSync("zip", ["-qr", zip, "ux-grandmaster"], { cwd: out });
if (r.status !== 0) {
  console.error("zip failed. Install zip, or compress dist/ux-grandmaster by hand.");
  process.exit(1);
}
console.log(`Wrote ${zip}`);
console.log(existsSync(zip) ? "Upload it at https://platform.openai.com/plugins (Create plugin > Skills only)." : "");

// ---------------------------------------------------------------------------
// Claude directory edition (claude.ai/directory/manage).
// Organizations that are not Verified may submit text-only plugins: no hooks,
// scripts, package.json or lockfiles, and only Markdown, text, JSON, YAML and
// PNG-like images (rules shown by the portal on 2026-11-22). This edition keeps
// every skill and agent, and tells the agent to measure with the tools it has
// when the uxg scripts are not installed.
async function buildClaudeDirectory() {
  const stage = join(ROOT, "dist", "claude-directory");
  rmSync(stage, { recursive: true, force: true });
  forgetStamp("claude-directory");
  mkdirSync(join(stage, ".claude-plugin"), { recursive: true });
  mkdirSync(join(stage, "assets"), { recursive: true });

  const m = JSON.parse(readFileSync(join(ROOT, ".claude-plugin", "plugin.json"), "utf8"));
  const manifest = {
    name: m.name, displayName: m.displayName, version: m.version, description: m.description,
    author: m.author, homepage: m.homepage, repository: m.repository, license: m.license, keywords: m.keywords,
    icon: m.icon, documentationUrl: m.documentationUrl, supportUrl: m.supportUrl, privacyPolicyUrl: m.privacyPolicyUrl, termsOfServiceUrl: m.termsOfServiceUrl,
  };
  // Short commands are Markdown, which a text-only edition may hold. Only the .md
  // files: the TOML ones next to them are for Gemini CLI. Nothing but the manifest
  // may sit in .claude-plugin/ ("move other files out of .claude-plugin", portal,
  // 2026-12-07).
  mkdirSync(join(stage, "commands"), { recursive: true });
  for (const f of readdirSync(join(ROOT, "commands")).filter((f) => f.endsWith(".md"))) {
    cpSync(join(ROOT, "commands", f), join(stage, "commands", f));
  }
  writeFileSync(join(stage, ".claude-plugin", "plugin.json"), JSON.stringify(manifest, null, 2) + "\n");

  const EDITION_NOTE =
    "> **Measuring:** this edition has no helper scripts. Measure with a tool you have (a short script you write, a browser or design tool check) and say how each number was produced. Never state a number you did not measure.";
  const RUN_NOTE = /> \*\*Running `uxg`:\*\*[^\n]*/g;

  cpSync(join(ROOT, "skills"), join(stage, "skills"), { recursive: true });
  // The Claude Code copies of the agents, in the default folder.
  cpSync(join(ROOT, "agents", "claude"), join(stage, "agents"), { recursive: true });
  for (const f of readdirSync(join(stage, "agents"))) {
    const file = join(stage, "agents", f);
    writeFileSync(
      file,
      readFileSync(file, "utf8")
        // "tools:" straight after a full stop can read as an address, when a check joins the lines.
        .replace(/^(description: [^\n]*\n)(tools: [^\n]*\n)/m, "$2$1")
        .replace(RUN_NOTE, EDITION_NOTE)
        .replace(/and the uxg command/g, "and the design system, if any")
        .replace(/<!-- checklist:(?:start|end)[^\n]*-->\n\n?/g, "")
        .replace(/`\$\{CLAUDE_PLUGIN_ROOT\}\/skills\/([^/`]+)\/references\/([^/`]+)\.md`/g, (m, skill, ref) => `the ${ref} file of the \`${skill}\` skill`),
    );
  }
  for (const name of readdirSync(join(stage, "skills"))) {
    const file = join(stage, "skills", name, "SKILL.md");
    let t = readFileSync(file, "utf8").replace(RUN_NOTE, EDITION_NOTE).replace(/^compatibility: [^\n]*uxg[^\n]*\n/m, "");
    // No script, so nothing to hand to a reviewer.
    t = t.replace(/^- \*\*The full `uxg` command,\*\*[^\n]*\n/m, "").replace(/,?(?: and| plus)? the full `uxg` command(?: with its real path filled in \([^)]*\))?/g, "").replace(/ Subagents do not see this skill: when you start one that measures[^\n]*/g, "");
    if (name === "using-ux-grandmaster") {
      t = t.replace(/Find it once per session:[^\n]*\n/, EDITION_NOTE + "\n");
      t = t.replace(/UX Grandmaster ships one command-line helper, `uxg`[^\n]*\n/, "The full edition of UX Grandmaster ships a command-line helper, `uxg`. This edition does not. The table says what each command measures, so you can do the same with the tools you have.\n");
      t = t.replace(/\| `setup` \|[^\n]*\n/, "");
      t = t.replace(/If Node\.js is not available[^\n]*\n/, "");
      t = t.replace(/If the user has set up a design library \(see `uxg library status`\)[^\n]*\n/, "If the user has a design library and a way to search it, search it when a decision needs a principle or a source. Cite title and page. Paraphrase; quote at most a sentence. Never paste library text into files the user will commit, publish or share.\n");
      t = t.replace(/## 6\. Tools: the `uxg` helper[\s\S]*?(?=## 7\.)/, measuringSection());
      t = t.replace(/, `writing-grandmaster-skills` to change UX Grandmaster/, "");
      t = t.replace("come from `uxg` scripts or another tool you actually ran", "come from a tool you actually ran");
    }
    if (name === "designing-in-figma") {
      t = t.replace(/2\. \*\*Figma REST API\*\*[\s\S]*?(?=3\. \*\*Neither:\*\*)/, "");
      t = t.replace("3. **Neither:**", "2. **No Figma server:**");
    }
    // The skill about changing UX Grandmaster is not in this edition.
    t = t.replace(/ UX Grandmaster itself is one such layer; extend it with `writing-grandmaster-skills`\./, "");
    t = t.replace(/`uxg setup`[^.]*\./g, "a browser tool.");
    writeFileSync(file, t);
  }
  for (const f of ["codex.md", "cursor.md", "copilot.md", "gemini-cli.md", "antigravity.md", "other-agents.md"]) {
    rmSync(join(stage, "skills", "using-ux-grandmaster", "references", f), { force: true });
  }
  {
    const f = join(stage, "skills", "using-ux-grandmaster", "SKILL.md");
    const t = readFileSync(f, "utf8").replace(/## 8\. Platform differences[\s\S]*$/, "## 8. Platform notes\n\nRead [references/claude-code.md](references/claude-code.md) once per session for subagents, questions and short commands.\n");
    writeFileSync(f, t);
  }
  writeFileSync(
    join(stage, "skills", "using-ux-grandmaster", "references", "claude-code.md"),
    "# Claude Code\n\n- **Subagents:** start them with the Agent tool (named Task in some versions): `ux-grandmaster:design-critic`, `ux-grandmaster:accessibility-auditor`, `ux-grandmaster:research-scout`, `ux-grandmaster:usability-walker`.\n- **Questions:** use the question tool (AskUserQuestion) for one framing question at a time.\n- **Short commands:** the user can type `/ux-grandmaster:brief`, `/ux-grandmaster:research`, `/ux-grandmaster:critique`, `/ux-grandmaster:a11y`, `/ux-grandmaster:handoff` or `/ux-grandmaster:ux-check`. Each one starts the matching skill.\n- **Figma:** use the Figma MCP tools if they are connected.\n",
  );

  cpSync(join(ROOT, "assets", "icon.png"), join(stage, "assets", "icon.png"));
  cpSync(join(ROOT, "LICENSE"), join(stage, "LICENSE"));
  writeFileSync(
    join(stage, "README.md"),
    `# UX Grandmaster\n\nA design methodology for AI agents. UX Grandmaster makes Claude work like a senior product designer: it frames the problem before designing, uses evidence, designs inside your design system and your platform's guidelines, gets an independent critique, checks accessibility against WCAG 2.2 AA, and refines everything it generates before you see it.\n\nFor designers at every level, developers checking their own apps, researchers, and design leaders: ${readdirSync(join(stage, "skills")).filter((n) => n !== "writing-grandmaster-skills").length} skills and 4 subagents, chosen automatically from your message and what you attach (a Figma file, a screenshot, code, interview notes, a CSV).\n\nThis is the directory edition: skills, agents and short commands, all plain text. The full edition, with measuring scripts and the eval suite, is on the project's GitHub page.\n\nShort commands: \`/ux-grandmaster:brief\`, \`:research\`, \`:critique\`, \`:a11y\`, \`:handoff\` and \`:ux-check\`.\n\nDesigned and directed by Kemal Salih Carfi. MIT License.\n`,
  );

  // Contributor skill: it runs the eval suite, which this edition does not ship.
  rmSync(join(stage, "skills", "writing-grandmaster-skills"), { recursive: true, force: true });
  for (const file of listFiles(stage)) {
    if (!file.endsWith(".md") || file === join(stage, "README.md")) continue;
    writeFileSync(file, plainForDirectory(readFileSync(file, "utf8")));
  }
  const findings = [
    ...directoryTextFindings(stage),
    ...finishingPhrases().filter(([from]) => !finished.has(String(from))).map(([from]) => `  no text holds this sentence any more, so its rewording does nothing ("${String(from).slice(0, 70)}")`),
  ];
  if (findings.length) {
    console.error(`Text the directory's policy check refuses:\n${findings.join("\n")}`);
    process.exit(1);
  }
  console.log(`Wrote ${stage}`);
  stamp("claude-directory", m.version);
}

function stampFile(name) {
  return join(ROOT, "dist", `${name}.build.json`);
}

// A build that is refused leaves its text for a look. The stamp of an older build next to
// it would vouch for that text.
function forgetStamp(name) {
  rmSync(stampFile(name), { force: true });
}

// What a build was made from. Next to the output, not in it: the portal takes only the
// files it knows, and an upload should not change because of a date.
function stamp(name, version) {
  const git = (...args) => spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
  // run-evals.mjs builds in a copy without a repository and passes the commit.
  const head = process.env.UXG_BUILD_COMMIT ? null : git("rev-parse", "HEAD");
  const commit = process.env.UXG_BUILD_COMMIT || (head.status === 0 ? head.stdout.trim() : null);
  const sources = ["skills", "agents", "commands", "assets", "scripts", ".claude-plugin", "plugin.json", "LICENSE", "README.md"];
  const dirty = head?.status === 0 ? git("status", "--porcelain", "--", ...sources).stdout.trim() !== "" : null;
  writeFileSync(stampFile(name), JSON.stringify({ name, version, commit, dirty, builtAt: new Date().toISOString() }, null, 2) + "\n");
  console.log(`Built from ${commit ? `commit ${commit.slice(0, 7)}` : "an unknown commit"}${dirty ? " with uncommitted changes: do not submit this build" : ""}, version ${version}.`);
}

// ---------------------------------------------------------------------------
// Plain text for the Claude directory. Its automatic policy check refuses, in
// any file but the top-level README, changelog and license: install, download
// and shell commands, package manager names, variables such as $TOKEN, names of
// settings, credentials, hook or agent instruction files, command-line options,
// web addresses and bare domains (portal findings on v1.2.0 519d607,
// 2026-12-09). The skills keep their method; commands become descriptions of
// the measurement, and sources are named instead of linked.

function measuringSection() {
  return `## 6. Measuring

This edition has no helper scripts. Measure with the tools you have (a short script you write, a browser or design tool check), say how each number was produced, and never state a number you did not measure.

Keep two logs in the project. The source log is one Markdown file named \`sources\` in the \`research\` folder. In the decision log, give each decision its own entry: a title, what was decided, why, the evidence type (research, data, principle, standard, stakeholder or assumption), the source, and what would change it.

| Measurement | Use it for |
|---|---|
| Code scan | Likely UX and accessibility problems in a codebase, with file and line, plus the platform guidelines that apply |
| Contrast | WCAG 2.2 ratio and APCA for colors, token files or a list of pairs |
| axe-core | Automated accessibility checks in a real browser |
| Screenshots | Renders at several widths, to look at before saying done |
| Funnel, cohort, A/B test | Funnel conversion, retention, experiment results and sample size |
| Source log | Research sources with date and triangulation checks |
| Decision log | Decisions in \`design/decisions.md\` |

`;
}

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(join(dir, e.name)) : [join(dir, e.name)],
  );
}

function joinList(items) {
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items[0];
}

// One `uxg ...` command, described as the measurement it makes.
function plainUxg(cmd) {
  const [, sub = "", ...rest] = cmd.trim().split(/\s+/);
  const args = rest.join(" ");
  const widths = /--widths? ([\d,]+)/.exec(args)?.[1]?.split(",");
  switch (sub) {
    case "":
    case "<command>":
      return "a measurement";
    case "contrast":
      return args.includes("--tokens") ? "a contrast check of the token files" : "a contrast check";
    case "axe":
      return "an axe-core check";
    case "screenshot":
      return widths ? `screenshots at ${joinList(widths)} px` : "screenshots";
    case "scan":
      return "a scan of the code";
    case "decision":
      return "the decision log";
    case "library":
      return "a search of the user's design library";
    case "sources":
      return args.startsWith("check")
        ? "a check of the source log"
        : "an entry in the source log (claim, title, your summary, primary or secondary, publication date)";
    case "ab-test":
      if (args.includes("--plan")) return "a sample size calculation from the baseline rate and the smallest change worth detecting";
      return args ? "a two-proportion test on users and conversions per group, after a sample ratio check" : "an A/B test calculation";
    case "funnel":
      return "a funnel by step, over time, split by segment";
    case "cohort":
      return "a weekly retention cohort";
    case "setup":
      return "a browser check";
  }
  throw new Error(`No plain wording for \`${cmd}\``);
}

function flagWords() {
  return {
  "--theme dark": "the dark theme",
  "--full-page": "full-page captures",
  "--width 360": "360 px",
  "--json": "JSON output",
  "--pairs": "pair lists",
  "--backdrop": "the backdrop color",
  "--backdrop <token>": "a background token",
  "--date-format": "the date format",
  "--split <control share>": "the control group's share",
  "--relative": "relative",
  "--evidence-type assumption": "assumptions",
  "--revisit": "revisit",
  };
}

// The example flow of mapping-flows-and-ia, without a code block.
function mermaidInWords() {
  // Labels without round brackets: Mermaid refuses them in a box without quotes.
  return `A Mermaid flowchart works in most places: a box for each step, a diamond for each decision, a label on each branch. Give the user the diagram, not a list. This is what the diagram of a money transfer holds, with "Saved recipient?" and "Confirm" as its decisions:

- Home → Choose recipient → Saved recipient?
- Saved recipient? yes → Enter amount
- Saved recipient? no → Add IBAN → Enter amount
- Enter amount → Review: amount, fee, arrival time → Confirm
- Confirm, confirmed → Sent
- Confirm, failed → Error: keep details, retry → back to Review`;
}

function plainPhrases() {
  return [
  [SHARED_MARKER, ""],
  [/Add each one to the decision log with `uxg decision add --evidence-type assumption[^`]*`\./, "Add each one to the decision log as an assumption, with what would change it."],
  // The step before this one took the uxg command out of the list.
  ["pass the screenshots, the list of flows (not your conclusions)", "pass the screenshots and the list of flows (not your conclusions)"],
  // Frontmatter link: the manifest's homepage field carries it.
  [/\n {2}project: https?:\/\/\S+/g, ""],
  // following-platform-guidelines
  [/Run `uxg scan <folder>` to detect it from the project \(it reads [^)]*\), or ask\./, "Detect it from the project files (web, Apple, Android, Flutter or Unity projects), or ask."],
  [/Add `\.md` to the URL, for example `https:\/\/[^`]*`\./, "Read the Markdown version when you can."],
  [/start from the index at `https:\/\/[^`]*`\./, "start from the Horizon design index for agents on Meta's developer site."],
  ["read the developer.android.com design pages; m3.material.io pages render with scripts", "read the design pages on Android's developer site; Material 3 pages need a full browser to render"],
  [/Entry point: https?:\/\/\S+ \(add `\.md` to any page URL for Markdown\)\./, "Entry point: the Human Interface Guidelines on Apple's developer site. Each page has a Markdown version."],
  // Sources named, not linked.
  [/ \(https?:\/\/[^)\s]+\)/g, ""],
  [/, https?:\/\/\S+ \(/g, " ("],
  ["web.dev Learn Accessibility", "Learn Accessibility, Google's web course"],
  ["GOV.UK Design System", "UK government Design System"],
  ["GOV.UK", "UK government guidance"],
  // Sentences whose command would read badly as a plain phrase.
  ["Run `uxg scan <folder>` (add `--json` to process the results). It:", "Scan the code (a short script, a search, or by reading it). Look for what a scanner would:"],
  ["- detects the platforms", "- the platforms"],
  [" and lists their official guidelines;", " and their official guidelines;"],
  ["- flags candidates:", "- candidates:"],
  [/`uxg contrast <fg> <bg>` per pair, or `uxg contrast --tokens <file> --pairs <pairs\.json>` for every pair/, "A contrast check per pair, or of the token files for every pair"],
  [/ \(`uxg library search "<topic>"`\)/g, ""],
  [" (`uxg screenshot <file-or-url>`)", ""],
  ["may search it with `uxg library search`.", "may search it."],
  [/ \(`uxg decision`\)/g, ""],
  [/ \(`uxg ab-test` checks it\.\)/, ""],
  [/`uxg decision add --evidence-type stakeholder` \(or `research`, `data`, `standard`\)\./, "Log it in the decision log with the evidence type: stakeholder (or research, data, standard)."],
  [/Check the sample ratio first\. `uxg ab-test [^`]*` stops on a mismatch\./, "Check the sample ratio first, against the split you planned (not always 50/50). On a mismatch, do not read the result until assignment, logging and bot filtering are checked."],
  ["open it with `uxg screenshot` to check it renders", "take screenshots of it to check it renders"],
  [/(?:with|using) `uxg decision(?: add)?(?: [^`]*)?`/g, "in the decision log"],
  [/\bfigma\.com link/g, "Figma link"],
  [" or, when no server is connected, the Figma REST API -", " -"],
  ["- `llms.txt` pointing to the above.", "- An index file for agents that points to the above."],
  [" (github.com/kscarfi/leeward-design-system)", ", on the author's GitHub,"],
  // Sentences about what a script prints or covers. This edition has no scripts.
  [/Check `list-without-empty-state` with care: the scan cannot see [^\n]*/, "A list without an empty state is a problem only when the list can be empty."],
  [/When the output says "Partial scan" or "No source files found", say so[^\n]*/, "If you could read only a part of the code, say so. Never report such a review as a clean result."],
  [" (`uxg scan --rules` lists them)", ""],
  [/Check every theme\. One run does that for a CSS file with several themes\. [^|\n]*? \|/, "Check every theme and name it. |"],
  [/: one run covers every theme of a CSS file\. A JSON file counts as one theme, so check the generated CSS or run once for each theme\./, "."],
  [/Answer these four questions with the command, not with a script of your own\.[^\n]*/, "Give the rates and intervals by segment for the move the question is about: when people leave after step b, that is the move from b to the next step. When no step is named, use the move with the lowest rate."],
  [" (`uxg funnel` notes them)", ""],
  [/For a test that was planned with an uneven split, add [^.\n]*\. /, ""],
  [" For a test planned with an uneven split, pass the same `--split` here too.", ""],
  ["If a file has dates such as 05/01/2026, ask which part is the day and pass `--date-format`. Do not report a cohort cell marked \"so far\" as a retention rate.", "If a file has dates such as 05/01/2026, first ask whether the day or the month comes first. Do not report a period that is not over yet as a retention rate."],
  ["; `uxg scan` high, medium and low keep their names", ""],
  ["If a tool cannot run, or `uxg contrast` lists pairs it could not measure, mark those checks", "If a check cannot run, or you could not measure a pair, mark those checks"],
  ["If the result has a note about a redirect or an error page, it is not about the page you were asked to audit: say so.", "If the page redirected or showed an error page, you did not see the page you were asked to audit: say so."],
  ["When it lists pairs it could not measure or declarations it could not read, report those as not tested.", "Report pairs you could not measure as not tested."],
  ["through the Figma MCP server or REST API.", "through the Figma MCP server."],
  ["on the colors from the variables or the inventory", "on the colors from the variables or the fills"],
  ["raw colors and one-off sizes from the inventory", "raw colors and one-off sizes in the file"],
  // Words the check reads as install steps, files or package managers.
  ["Install the system first.", "Load the system first."],
  ["the design system installed", "the design system loaded"],
  ["install or reference the design system", "load or reference the design system"],
  ["the contrast and axe scripts", "contrast and axe checks"],
  ["`$value`, `$type`, aliases in `{braces}`", "value and type fields, aliases in braces"],
  ["DTCG JSON (`$value`)", "DTCG JSON"],
  ["in the dependencies (`package.json`)", "the project uses,"],
  ["a Compose app may also ship to large screens", "a Compose app may also run on large screens"],
  ["with the system setting (Dynamic Type, font scale)", "with the system text size (Dynamic Type, font scale)"],
  ["Quote briefly and cite: page title, URL and the date you read it.", "Quote briefly and cite the page title and the date you read it."],
  ["Agent docs in the project: `DESIGN.md`, `AGENTS.md`, `llms.txt`,", "Design docs in the project: `DESIGN.md`,"],
  // design-critic and accessibility-auditor point at skills by name.
  ["the `critiquing-designs` skill, `references/checklist.md`,", "the `critiquing-designs` skill"],
  [" (see `using-ux-grandmaster/references/authorities.md`)", " (the authorities list in the `using-ux-grandmaster` skill)"],
  [" (`uxg setup --check`)", ""],
  // measuring-design-impact
  // 4,168 is the output of this command. With other numbers the pattern does not match, and the build stops at the code block.
  [/:\n\n\s*```bash\n\s*uxg ab-test --plan --baseline 0\.59 --mde 0\.03\n\s*```/, ". For example, to detect a rise from 59% to 62% (3 points, absolute) with a two-sided test (alpha 5%, power 80%), you need about 4,170 users per group."],
  // Code blocks. The check refused 40097dc for the two below, also without a command in them.
  [/```\n(FRAME →[^\n]*)\n```/, "**$1**"],
  [/Mermaid works in most places:\n\n```mermaid\nflowchart TD\n {2}A\[Home\][\s\S]*?\n```/, mermaidInWords()],
  // Code that looks like an address (the check names window.top), and a tag.
  ["`MaterialTheme.typography`", "`typography` of `MaterialTheme`"],
  ["`Theme.of(context).textTheme`", "`textTheme` of the active `Theme`, read from the `context`"],
  ['`<form action="#sent">` opens', "a form with the action `#sent` opens"],
  // DESIGN.md reads as a web address (.md is a country domain).
  ["- `DESIGN.md`:", "- A design guide for agents, one Markdown file:"],
  [/`DESIGN\.md`|\ba DESIGN\.md\b|DESIGN\.md/g, "a design guide for agents"],
  // Naming the README or a link field (url, homepage) makes the check read the
  // addresses there too, so the skills say "page" and "the project's docs".
  ["URL parameters", "query parameters"],
  ["A URL of a live site or app", "A live site or app"],
  ["from the README, the code", "from the project's docs, the code"],
  [/\bURLs?\b/g, "page"],
  // Short commands: Claude Code appends the arguments when the text has no placeholder.
  [/\n\nRequest: \$ARGUMENTS\n?/g, "\n"],
  ];
}

// Wording for the finished text: words the check could read as a command, a setting or an
// install step, and sentences that still speak of a script this edition does not have.
// The build fails when one of these no longer finds its sentence.
function finishingPhrases() {
  return [
  ["the current change (`git diff`)?", "the current change (uncommitted edits, or what this branch adds to the main branch)?"],
  ["(`git diff` against the main branch)", "(uncommitted edits, or what this branch adds to the main branch)"],
  ["types, tests or build setup.", "types, tests or build tooling."],
  ["## 2. Compute with scripts", "## 2. Compute, do not estimate"],
  ["| Question | Command |", "| Question | What to compute |"],
  ["from the script output.", "from the calculation you ran."],
  ["(the screenshot script reports sideways overflow)", "(look closely at the narrow widths)"],
  ["Console errors reported by the screenshot script are fixed.", "Errors the browser reports while the page loads are fixed."],
  ["**The user's library,** if set up:", "**The user's library,** if there is one:"],
  ["If the user's design library is set up, search it with a search of the user's design library and cite the page.", "If the user has a design library you can search, search it and cite the page."],
  ["If the user's library is set up, search it", "If the user has a library you can search, search it"],
  ["the Figma link and node ids.", "the Figma link and the ids of the frames."],
  ["\"Where\" is `file:line`, or", "\"Where\" is the file and the line number, or"],
  ["Respecting reduced-motion settings (2.3.3)", "Respecting the reduced-motion preference (2.3.3)"],
  ["Report the tool, its version and the settings.", "Report the tool, its version and how you ran it."],
  ["into settings or search", "into a preferences page or search"],
  ["Save as `design/handoff/<screen>.md`, or in", "Save it in `design/handoff/`, one Markdown file per screen, or in"],
  // Lines that changed since the published version and name a file (see changedLinesWithNames).
  ["Link decisions from `design/decisions.md` that", "From the decision log (the Markdown file `decisions` in the project's `design` folder), link those that"],
  ["its decisions are logged in `design/decisions.md`.", "its decisions are in the decision log (the Markdown file `decisions` in the project's `design` folder)."],
  ["then [references/checklist.md](references/checklist.md) section by section, then the report", "then this skill's checklist (the `checklist` file in its `references` folder) section by section, then the report"],
  [/ So do the words: ("is it ready"[^\n]*?\.)( Many requests need a chain of skills\.[^\n]*)\n/, "$2\n\nThe words of the request decide the route too: $1\n"],
  ["Send {amount}", "Send [amount]"],
  ["custom properties, `var(--…)`.", "custom properties, read with the CSS `var` function."],
  ["as you go: an entry in the source log (claim, title, your summary, primary or secondary, publication date). Run a check of the source log before reporting.", "as you go, in one Markdown file named `sources` in the project's `research` folder (create it if it is missing): claim, title, link, your summary, primary or secondary, publication date and the date you read it. Before you report, check that no field is missing, that no source is older than 24 months unless you say so, and that each key claim has two sources, one of them primary."],
  ["Screenshots and an axe-core check read web pages only, so", "A browser screenshot and an axe-core check work on web pages only, so"],
  ["- Screenshots at 320, 360, 768 and 1280 px and look at the images.", "- Take screenshots at 320, 360, 768 and 1280 px and look at the images."],
  ["- An axe-core check and a contrast check for new color pairs.", "- Run an axe-core check on the page, and a contrast check on new color pairs."],
  ];
}

function plainForDirectory(text) {
  let t = text;
  for (const [from, to] of plainPhrases()) t = t.replace(from, to);
  // An option without plain words stays as it is, and directoryTextFindings() refuses it.
  t = t.replace(/`(--[^`]+)`/g, (m, flag) => flagWords()[flag] ?? m);
  t = t.replace(/`(uxg(?: [^`]*)?)`/g, (m, cmd, at, all) => {
    const words = plainUxg(cmd);
    const before = all.slice(all.lastIndexOf("\n", at - 1) + 1, at);
    // The start of a line, a list item, a table cell or a sentence.
    const starts = /^\s*(?:(?:[-*]|\d+\.)\s+(?:\[[ x]\]\s+)?)?$|\|\s*$|[.!?][*"')]*\s+$/.test(before) && !/\b(?:e\.g|i\.e|vs)\.\s+$/.test(before);
    return starts ? words[0].toUpperCase() + words.slice(1) : words;
  });
  for (const [from, to] of finishingPhrases()) {
    if (from instanceof RegExp ? !from.test(t) : !t.includes(from)) continue;
    finished.add(String(from));
    t = from instanceof RegExp ? t.replace(from, to) : t.replaceAll(from, to);
  }
  // Tables whose last column is a web address become lists of page names.
  t = t.replace(/^\| (Platform|Topic|Framework) \| Page \|\n\|---\|---\|\n((?:\|[^\n]*\| https?:\/\/[^\n]*\|\n)+)/gm, (m, head, rows) =>
    "Pages to read on the official site, by name:\n\n" +
    rows.trim().split("\n").map((r) => `- ${r.split("|")[1].trim()}`).join("\n") + "\n",
  );
  return t;
}

// A name with a dot reads as a web address ("sources.md": md is a country's domain). The portal
// refused 77294d7 and 7dcf866 for "a new web address" although 7dcf866 has none. The best
// explanation so far: it takes every line an update changes, and a file name in such a line counts
// as new even when the published version has the same name elsewhere. So a line with such a name
// must stand word for word in the same file of the published version.
function changedLinesWithNames(rel, text) {
  const published = new Set(JSON.parse(readFileSync(PUBLISHED, "utf8")).lines[rel] ?? []);
  return text.split("\n").filter((line) => !published.has(line)).flatMap((line) => NAME_WITH_DOT.exec(line)?.[0] ?? []);
}

// Run this after the directory has published a version, with that version's commit on the
// claude-directory branch. It records the lines changedLinesWithNames() compares with.
function recordPublished(commit) {
  const git = (...args) => {
    const r = spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 });
    if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
    return r.stdout;
  };
  const lines = {};
  for (const file of git("ls-tree", "-r", "--name-only", commit).trim().split("\n")) {
    if (!/\.(md|txt|json|ya?ml)$/.test(file)) continue;
    const named = git("show", `${commit}:${file}`).split("\n").filter((line) => NAME_WITH_DOT.test(line));
    if (named.length) lines[file] = named;
  }
  const version = JSON.parse(git("show", `${commit}:.claude-plugin/plugin.json`)).version;
  writeFileSync(PUBLISHED, `${JSON.stringify({ version, commit: git("rev-parse", commit).trim(), lines }, null, 2)}\n`);
  console.log(`Recorded ${Object.values(lines).flat().length} lines of version ${version}.`);
}

function directoryRefuses() {
  return [
  ["build marker", /<!--/],
  ["web address", /https?:\/\/|\bwww\./i],
  ["bare domain", /\b[a-z0-9-]+\.(?:com|org|net|io|dev|app|design|gov|uk)\b|\b[A-Z][A-Z0-9_-]+\.(?:md|txt)\b/],
  ["names the README or a link field", /\b(?:readme|urls?|homepage|changelog)\b/i],
  ["dependency or setting wording", /\bdependenc|\bsystem setting/i],
  ["shell command", /`uxg\b|\buxg (?:contrast|axe|screenshot|scan|decision|library|sources|ab-test|funnel|cohort|setup)\b/],
  ["shell command", /`(?:git|node|bash|sh|cd|docker|make|python3?) [^`]*`/],
  ["install or download step", /\binstall|\bdownload/i],
  ["package manager", /\b(?:npm|npx|pnpm|yarn|pip|brew|curl|wget)\b/],
  ["variable", /\$[A-Za-z_{]/],
  ["settings, credentials, hook or agent file", /settings\.json|settings\.local|\.mcp\.json|\.env\b|CLAUDE\.md|AGENTS\.md|GEMINI\.md|llms\.txt|package\.json|SessionStart|\bhooks?\b/i],
  ["command-line option", /(?:^|[\s`(])--[a-z]/m],
  ["output of a script it does not have", /list-without-empty-state|\bpartial scan\b|\bone run\b|"so far"|\bthe inventory\b|\bthe result has a note\b|\blists pairs\b|keep their names/i],
  ["character code", /&#\d+;|&[a-z]+;/],
  ["link with a space in the target", /\]\([^)]*\s[^)]*\)/],
  // Refused in 40097dc (v1.3.1, 2027-01-01), although 1.2.0 was published with the same blocks.
  ["code block", /^[ \t]*(?:```|~~~)/m],
  ["indented code block", /^(?: {4}|\t)[ \t]*\S/m],
  ["code that looks like an address", /\b(?:window|document|location|self|parent)\.[a-z]+\b|`[A-Z]\w+\.[a-z]\w*(?:\([^`]*)?`/],
  ["tag", /<\/?[a-z][a-z0-9-]*(?:\s[^>]*)?>/],
  ];
}

export function directoryTextFindings(stage) {
  const found = [];
  // A cut that is too greedy once removed "to the design-critic subagent" with the text around it.
  for (const skill of readdirSync(join(stage, "skills"))) {
    const source = readFileSync(join(ROOT, "skills", skill, "SKILL.md"), "utf8");
    const built = readFileSync(join(stage, "skills", skill, "SKILL.md"), "utf8");
    for (const agent of ["design-critic", "accessibility-auditor", "research-scout", "usability-walker"]) {
      if (source.includes(agent) && !built.includes(agent)) found.push(`  skills/${skill}/SKILL.md: no longer names the ${agent} subagent`);
    }
  }
  for (const file of listFiles(stage)) {
    const rel = relative(stage, file).replaceAll("\\", "/");
    if (!/\.(md|txt|json|ya?ml)$/.test(rel) || rel === "LICENSE") continue;
    const text = readFileSync(file, "utf8");
    for (const [what, re] of directoryRefuses()) {
      // The top-level README and the manifest's link fields may hold the project address.
      if (what === "web address" && rel === ".claude-plugin/plugin.json") continue;
      if (what === "bare domain" && rel === ".claude-plugin/plugin.json") continue;
      if (what === "names the README or a link field" && rel === ".claude-plugin/plugin.json") continue;
      if (what.endsWith("code block") && !rel.endsWith(".md")) continue;
      const m = re.exec(text);
      if (m) found.push(`  ${rel}: ${what} ("${text.slice(Math.max(0, m.index - 30), m.index + 40).replace(/\n/g, " ")}")`);
    }
    for (const name of changedLinesWithNames(rel, text)) found.push(`  ${rel}: a changed line with a name that reads as a web address ("${name}")`);
    if (rel.endsWith(".md")) {
      // Text cut for this edition must not leave a skill or agent that is not in it, or a broken sentence.
      for (const [, name] of text.matchAll(/`(?:ux-grandmaster:)?([a-z]+ing-[a-z-]+)`/g)) {
        if (!existsSync(join(stage, "skills", name))) found.push(`  ${rel}: names a skill this edition does not ship ("${name}")`);
      }
      const broken = /,,| ,|\b(?:a|the) full an? /i.exec(text);
      if (broken) found.push(`  ${rel}: a sentence was cut ("${text.slice(Math.max(0, broken.index - 30), broken.index + 40).replace(/\n/g, " ")}")`);
    }
  }
  return found;
}
