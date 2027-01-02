# Platform support

UX Grandmaster keeps every skill and agent once: skills in `skills/`, agents in `agents/`. Platform files are thin manifests, plus copies generated from those sources where a platform needs a different file name or folder. A platform is listed as supported only after its format is checked against its official docs and an install is tested on that platform.

Status values:

- **Verified format:** the manifest format was read in the platform's official docs on the date shown.
- **Install tested:** the plugin was installed and a skill fired on that platform.
- **Pending:** not checked yet.

## Shared layout

| File | Read by | Notes |
|---|---|---|
| `plugin.json` (root) | Agent Plugins clients: Codex, Qwen Code, GitHub Copilot, VS Code, Kiro | [Agent Plugins](https://agent-plugins.org) 1.0.0 (see the install findings below for why not 1.1.0). Closed manifest: `$schema`, `name`, `version`, `description`, `author`, `homepage`, `repository`, `license`, `keywords`, `extensions`. No component paths. |
| `skills/<name>/SKILL.md` | Every platform | Must follow the [Agent Skills specification](https://agentskills.io/specification). |
| `agents/<name>.md` | Gemini CLI (preview), Antigravity, Grok Build | Source of truth for subagents. Only `name` and `description` in the frontmatter, because Gemini CLI refuses files with keys it does not know. |
| `agents/claude/<name>.md` | Claude Code | Generated. Adds the `tools` list and the real path of the scripts. Named one by one in the Claude manifest. |
| `com.github.copilot/` (`agents/`, `rules/`, `commands/`) | GitHub Copilot CLI | Generated. Agents with a `tools` list, the always-on session note, and the short commands. |
| `.claude-plugin/` (manifest, marketplace) | Claude Code; also read by Copilot (legacy), Factory Droid and Codex as a fallback marketplace | Claude Code reads this manifest before the root one. |
| `commands/*.md` | Claude Code, Grok Build | Short commands. User-only in Claude Code (`disable-model-invocation: true`). |
| `commands/*.toml` | Gemini CLI | The same short commands in TOML. Gemini CLI reads only `.toml` here and Claude Code only `.md`, so both can share the folder. Generated from one list in `scripts/build-platforms.mjs`. |
| `hooks/*.json` | Claude Code, Codex | Generated. See the next section. |
| `.gitattributes` | Git | Line endings are LF on every system, so the check for generated files also works on Windows. |
| `dev/` | Contributors | Development tools with their own lockfile. Claude Code runs `npm ci` for a lockfile in the plugin's root, development packages included; that made 1.2.0 take 522 MB on disk. |
| `assets/icon.png` | Agent Plugins clients and the Claude plugin directory | Square PNG. Agent Plugins recommends 512 px; the Claude directory accepts 512 to 2048 px. |

`node scripts/build-platforms.mjs` writes the generated files, and with `--check` it fails when one is out of date or when a folder of generated files holds a file it does not write. A text that a skill and an agent both need stands between `<!-- shared:NAME -->` and `<!-- /shared:NAME -->` in both sources: the build copies it from the skill to the agent and leaves the markers out of the platform copies and the directory edition.

## Hooks: why there is no root `hooks.json`

Platforms disagree on hook files with the same name:

| File | Claude Code | Grok Build (formerly Cursor) | Codex | Antigravity | Agent Plugins core |
|---|---|---|---|---|---|
| `hooks.json` (root) | not read | not read | not read | its own format (named groups) | portable format (`$schema`, `command`, `args`) |
| `hooks/hooks.json` | read by default | Cursor format, `sessionStart` | read by default | not read | not read |

One file cannot satisfy all of them, so there is no file with a default name. The session note is written once, in `scripts/build-platforms.mjs`, and each platform gets it in its own way:

| Platform | How the note arrives | Needs the user |
|---|---|---|
| Claude Code | `hooks/claude-hooks.json`, named in the Claude manifest. It prints `hooks/claude-note.json`, on start, resume, clear and compact. A second command adds the design library folder, when the user chose one. | No |
| Codex | `hooks/codex-hooks.json`, named in the root manifest under `extensions["com.openai"].hooks`. It prints `hooks/codex-note.json`. | Trust the hook once |
| GitHub Copilot CLI | `com.github.copilot/rules/ux-grandmaster.mdc`, always on | No |
| Grok Build (formerly Cursor), Antigravity | `rules/AGENTS.md`, always on | No |
| Gemini CLI | `GEMINI.md`, the context file named in `gemini-extension.json` | No |
| Qwen Code, OpenCode, Factory Droid, VS Code, Kiro and others | Nothing. The README has a paragraph for the project's `AGENTS.md`. | Add the paragraph |

The hooks print a file with `cat` instead of running a script, so the note also arrives on machines without Node.js.
On Windows, Claude Code runs hooks in Git Bash or, without it, in PowerShell. The note works in both (tried with PowerShell 7.4 on Linux); the design library folder reaches the session only through bash. Codex on Windows was not tried.

## Platforms

Install tests ran on 2026-12-31 on Linux with 1.3.0, each CLI in an empty home folder, installing from a clean clone of this repository (`npm run check:install`, plus the session checks below). For Claude Code, Copilot CLI, Codex and Gemini CLI, "note arrives" means that the text was read in the request the CLI sent to the model: a small local server stood in for the model and saved the requests. Earlier rounds: 2026-11-20 (1.0.0, macOS), 2026-11-22, 2026-12-07 (1.2.0).

| Platform | How it loads UX Grandmaster | Install command | Install test |
|---|---|---|---|
| Claude Code 2.1.358 | `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `agents/claude/`, `commands/*.md`, `hooks/claude-hooks.json` | `/plugin marketplace add kscarfi/ux-grandmaster`, then `/plugin install ux-grandmaster@ux-grandmaster` | Pass: 34 skills, 6 commands, 4 agents, 1 hook, 4 MB on disk (1.2.0 took 522 MB); `claude plugin validate --strict` passes; note arrives with and without Node.js; evals run against it. |
| Claude chat and Cowork | The same plugin folder, or the Claude directory edition | Per client | Not tested. By the [platform table](https://claude.com/docs/plugins/platform-support) (read 2026-12-31), Cowork loads skills, commands, agents and hooks. Chat loads skills, and commands as skills; it ignores agents and hooks, except in conversations with the unified Claude experience. There the critique uses the fresh-eyes checklist. Both refuse a plugin with a `bin/` folder, which is why `uxg` is not put on the PATH that way. |
| Codex CLI 0.180.0 | Root `plugin.json` (Agent Plugins 1.0.0); marketplace in `.agents/plugins/marketplace.json`; `hooks/codex-hooks.json` | `codex plugin marketplace add kscarfi/ux-grandmaster`, then `codex plugin add ux-grandmaster@ux-grandmaster` | Pass: 34 skills; note arrives after the hook is trusted, and does not before. |
| GitHub Copilot CLI 1.0.129 | Root `plugin.json` (Agent Plugins 1.0.0); `com.github.copilot/`; marketplace in `.github/plugin/marketplace.json` | `copilot plugin marketplace add kscarfi/ux-grandmaster`, then `copilot plugin install ux-grandmaster@ux-grandmaster` | Pass: 34 skills, all with their descriptions; note arrives; the critic runs without the edit and task tools; commands work in interactive mode, not with `-p`. |
| Gemini CLI 0.74.1 | `gemini-extension.json`, `GEMINI.md`, `commands/*.toml`, `agents/*.md` | `gemini extensions install https://github.com/kscarfi/ux-grandmaster` | Pass: 34 skills, 4 agents, note arrives. |
| Qwen Code 0.35.1 | `skills/` only | `qwen extensions install https://github.com/kscarfi/ux-grandmaster:ux-grandmaster` | Pass: 34 skills. No commands, agents or context file: see the findings. |
| OpenCode 1.19.6 | Skills folder added in `opencode.json` | Clone the repository, then add its `skills` folder to `"skills"` in `opencode.json` | Pass: `opencode debug skill` lists all 34 skills. No note, commands or agents: a skills folder carries only skills. |
| Antigravity CLI | `.antigravity-plugin/plugin.json`, `agents/`, `rules/AGENTS.md` | `agy plugin install https://github.com/kscarfi/ux-grandmaster` | Last tested with 1.0.0 (2026-11-20): 31 skills, 4 agents, 1 always-on rule; short commands converted to skills. `--strict` listed three expected warnings: `GEMINI.md`, `commands/` and the root `plugin.json` are for other platforms. Not retested with 1.3.0. |
| Factory Droid | `.factory-plugin/plugin.json`; marketplace from `.claude-plugin/marketplace.json` | `droid plugin marketplace add https://github.com/kscarfi/ux-grandmaster`, then `droid plugin install ux-grandmaster@ux-grandmaster` | Last tested with 1.0.0 (2026-11-20): installed and enabled, 31 skills in the plugin cache. Not retested with 1.3.0. |
| Grok Build (formerly Cursor) | `.cursor-plugin/plugin.json` (skills, agents, commands, always-on rule, named file by file); `.cursor-plugin/marketplace.json` | Plugin marketplace | Not tested: adding a marketplace needs a signed-in account. Format checked against the published plugin schema on 2026-12-31. |
| VS Code agent plugins, Kiro | Root `plugin.json` (Agent Plugins 1.0.0) | Per client | Not tested. |
| Kimi Code, Devin CLI, Pi, Hermes Agent, Grok Build CLI | Agent Skills from `skills/` | Per client | Not tested. Any client that reads Agent Skills can load the `skills/` folder. |

Findings from the install tests:

- **Long skill lists get cut.** Copilot CLI 1.0.129 stops adding descriptions after about 15,000 characters. With 1.2.0, the last seven skills in the list, the router among them, had a name and no description. The descriptions are now short enough for all 34 (`check-skills` keeps them so).
- **Codex shows skill names only.** Codex CLI 0.180 lists plugin skills by name and path, without descriptions, unless `omit_skill_descriptions` is off. The session note is what tells it when to use them.
- **The router keeps its name.** A name that says more (`starting-design-work`) could help where agents see little else, so it was tried without the session note: 12 requests that should start the plugin, 3 runs each. Haiku 5.5 started it in 3 of 36 runs with the new name and 2 of 36 with the old one; Haiku 4.5 in 5 of 36 and 10 of 36. A rename would break links and commands for nothing (2026-12-31, [results](../evals/RESULTS.md)).
- **What works without the note:** the paragraph in the README. With it in the project file, Haiku 5.5 started the plugin in 13 of 36 runs instead of 2. Opus 5.6 needs neither: 12 of 12 with skill descriptions alone.
- Codex CLI 0.180 still rejects Agent Plugins 1.1.0 manifests ("missing or invalid plugin.json") and accepts 1.0.0. The root manifest targets 1.0.0, which has no `displayName`; Copilot also warned about `displayName`. The marketplace file's `policy` and `category` fields are optional in Codex.
- **Qwen Code loads only the skills** of a plugin whose root `plugin.json` is an Agent Plugins manifest. It finds the root file before `gemini-extension.json` and then ignores commands, agents and the context file. This was also true for 1.2.0, which said otherwise. Its hooks need Agent Plugins 1.1.0, which Codex refuses.
- **Gemini CLI `settings` are not used.** A setting declared in `gemini-extension.json` (for example the library folder) does not reach the shell tool in 0.74, so `uxg` would never see it. Use `UX_GRANDMASTER_LIBRARY` or `uxg library index --dir` instead.
- **Agent files:** Gemini CLI refuses an agent file with an unknown key or with `tools` as text. Copilot CLI and Gemini CLI do not fill in `${CLAUDE_PLUGIN_ROOT}` inside agent files, so the skill that starts an agent passes the full command. In Claude Code, `tools` takes exact names or a whole MCP server; patterns such as `mcp__figma__get_*` match nothing.
- Gemini CLI, Grok Build and Codex read `hooks/hooks.json` by default. That file does not exist here, so no agent runs a hook made for another one.
- Copilot CLI marks direct installs from a path or repository as deprecated; install through the marketplace.

Notes from the docs:

- Plugins with hooks are not eligible for the public Codex directory, so `build-submission.mjs openai` leaves the hook out of that archive.
- Cursor became Grok Build at the end of 2026 ([The New Stack](https://thenewstack.io/spacex-cursor-grok-build/)). The `.cursor-plugin/` format stayed.
- Gemini CLI was replaced by Antigravity CLI for unpaid and Google One users on 2026-06-18; Gemini CLI extensions still exist for other users.
- Antigravity ignores `mcp.json` and `.mcp.json`; it reads `mcp_config.json`.

## Capability gaps

Subagents, hooks and slash commands are not part of the portable Agent Plugins core. Every skill says what to do when a capability is missing. For example, when subagents are not available, the critique runs inline with a fresh-eyes checklist and says so in its report.

## Figma edition

Figma's agent (in Figma Design, FigJam and Slides) and Figma Make take custom skills: one Markdown file with `name` and `description` in the frontmatter, at most 65,536 characters of instructions, no folders and no scripts. Only the first skill of a prompt runs, and a skill cannot load another one. So the plugin cannot be added there as it is. `figma/skills/` holds an edition written for it: each skill stands alone, speaks of frames, components, variables, comments and boards, and names no helper, subagent or project file. `node scripts/build-figma-skills.mjs` builds it from `figma/src/` and checks Figma's limits; `--check` runs in CI. How to add, test and publish the skills, and what could not be verified, is in [figma/README.md](../figma/README.md).

The limits come from the `create_custom_skill` tool of the Figma MCP server (read 2027-01-02). The edition was written from Figma's official skills (`figma/mcp-server-guide`, commit `e72fb1f`), the open list `figma/community-resources`, and Figma's pages about the agent. It has not been run inside Figma.

## Claude directory edition

The Claude directory (claude.ai/directory/manage) accepts only text plugins from organizations that are not Verified: no hooks, scripts, `package.json` or lockfiles. On 2026-11-22 the portal blocked the full repository for these reasons. The `claude-directory` branch holds a text-only edition, built by `npm run build:directory`: 33 of the 34 skills (without `writing-grandmaster-skills`, which works on this repository and its evals), the four agents and the six short commands. In that edition the skills measure with the tools the agent has instead of the `uxg` scripts. To update it, run the build on a clean commit and replace the branch contents with `dist/claude-directory/`.

To tell a stale build:

- The build prints the commit it was made from and writes it to `dist/claude-directory.build.json`, with `"dirty": true` when the sources had uncommitted changes. The file stands next to the folder, because the portal accepts no file it does not know. Compare its `commit` with `git rev-parse HEAD`. A build that was refused leaves its text in the folder and no such file: do not submit a folder without one.
- The branch has no such file. Put the commit in the branch's commit message. To check, build again and compare: the output has no dates, so `diff -r --exclude=.git dist/claude-directory <checkout of the branch>` prints nothing when the branch is current.

## Submission checklist

Each of these cost a review round once. Check them before every submission.

- **Run `npm run check:release` on the commit you submit.** It includes the awesome-copilot vally lint, `claude plugin validate --strict` on the full plugin and on the directory edition, the install test for Claude Code, the browser tests and the secret scan, and it fails when one of them cannot run. It needs `npm run setup:dev`, `node scripts/uxg.mjs setup`, `claude` and `gitleaks`. `npm run check` runs with what the machine has and lists at the end what it did not check. `npm run check:install` also tries the other agent CLIs it finds.
- **Run the release gate against the last released version:** `node scripts/run-evals.mjs --compare <its commit> --max-total-cost-usd 80`. The first pass of both versions alone cost about $43 on 2026-12-31 (84 cases, 3 runs, Haiku 5.5 with a Sonnet 5.6 judge). Exit code 0 means no clear drop, 1 stops the release, 2 means the comparison is not finished. Record the table in `evals/RESULTS.md`. `check:release` does not run it, because it costs money.
- **Every skill stands alone.** No link may leave the skill's folder; copy a shared reference into the skill's `references/`. `check-skills` enforces this and keeps the copies identical.
- **No pointer skills.** A skill that only sends the agent to another skill is noise in the skill list; make it a platform command. `check-skills` fails a skill with under 8 lines of method.
- **awesome-copilot issue form:** open it from the "External plugin submission" form, never with a plain issue (the intake only runs on the form's hidden marker). Leave "Plugin path" empty for a plugin at the repository root: `/` fails with "Plugin path escapes repository directory". Give the release tag as `refs/tags/vX.Y.Z` and the full 40-character SHA of that tag's commit (`git rev-parse vX.Y.Z^{commit}`).
- **Tags:** create a tag only after the release commit exists, in its own command, and check it with `git rev-parse` before pushing.
- **Claude directory, every release:** the directory reads the `claude-directory` branch, not `main` or the tag. Build the edition from the released commit and push it to that branch, or the portal finds nothing new.
- **Claude directory edition, files:** nothing in `.claude-plugin/` but `plugin.json`; only Markdown, text, JSON, YAML and images; files only in `skills/`, `agents/`, `commands/`, `assets/`, plus `README.md` and `LICENSE`. `claude plugin validate --profile directory` does not check these portal rules; `check-platforms` does. 1.2.0 was refused once for `.claude-plugin/commands/`.
- **Claude directory edition, text:** the directory's policy check refuses, in every file but the top-level README, changelog and license: install, download and shell commands, package manager names, variables such as `$TOKEN`, settings, credentials, hook and agent instruction file names, command-line options, web addresses and bare domains. It matches words, so harmless text can trip it. Addresses may stay only in the manifest's link fields, and only while no other file names the README, a URL or a link field. `DESIGN.md` counts as a bare domain. `build-submission.mjs claude-directory` rewrites these and fails on any that remain (refusal of 1.2.0, 2026-12-09). Since 1.3.1 it also refuses code blocks, steps that start another AI agent, character codes, code that looks like an address (`window.top`) and links with a space in the target. The code blocks it named on 2027-01-01 were in the published 1.2.0 too, so the check gets stricter between versions, and a text that passed once can be refused later. An update is also refused for "a new web address", without saying which. The best explanation (two other plugins report the same, and 1.3.1 was accepted once it had no such line) is that every changed line is read, and a file name such as `decisions.md` in it counts as an address even when the live version has that name on another line. So a line that names a file stays word for word as it is live; `scripts/directory-published.json` holds those lines. After the directory publishes a version, record it: `node scripts/build-submission.mjs claude-directory-published <commit on the branch>`. Read the portal's message each time, and add what is new in it to `directoryRefuses()`.
- **Claude directory warnings that are expected:** the portal lists `icon`, `documentationUrl`, `supportUrl`, `privacyPolicyUrl` and `termsOfServiceUrl` as unrecognized `plugin.json` fields. They are the directory's own listing fields (plugins reference, "Directory listing fields"); Claude Code ignores them at load time, and the portal's warning says to keep listing fields. `claude plugin validate --strict` passes with them.

## Directory submissions

What this repository records, with the date of the record. 1.3.0 was not submitted anywhere. 1.3.1 went to the Claude directory only.

| Directory | How | Status |
|---|---|---|
| Claude directory | Developer portal, `claude-directory` branch (text-only edition) | 1.2.0 is published since 2026-12-10 (branch commit `9e2dac2`), after four refusals: for files in `.claude-plugin/commands/`, then three times for its text. 1.3.1 was refused on 2027-01-01 (branch commit `40097dc`) for two code blocks, and twice more the same day (`77294d7`, `7dcf866`) for a new web address. `7dcf866` has no address and no file name that 1.2.0 lacks, but five changed lines name a file. `5e9fb8e`, where no changed line does, was approved on 2027-01-01 and goes live by itself. |
| Cursor Marketplace | Publisher application form | Submitted (2026-11-22) |
| GitHub Copilot (awesome-copilot) | External plugin issue, tag `v1.1.1` | Approved 2026-12-07: github/awesome-copilot#6666. The reviewer suggested removing skills that only redirect to other skills, done in 1.2.0. (#6565 was closed because it bypassed the form.) |
| Antigravity Marketplace | Interest form | Submitted (2026-11-22) |
| Gemini CLI extension gallery | `gemini-cli-extension` repository topic, daily crawl | Waiting for the crawl (2026-11-22) |
| OpenAI (ChatGPT and Codex) | Developer portal, archive from `node scripts/build-submission.mjs openai` | Draft saved; the portal did not accept skills-only submissions (2026-11-22) |
| mcp.directory | Submit-skill form, link to `skills/using-ux-grandmaster/SKILL.md` | Submitted (2026-11-22) |
| Factory | Not open to outside submissions | Users add this repository as a marketplace |
| Figma Community (skills) | In Figma: Manage skills, More actions, Publish, Community. Files from `figma/skills/`, texts from `figma/listing.json` | Not submitted (2027-01-02). The skills are written and checked, not yet run in Figma |
| Figma's open list (`figma/community-resources`) | Pull request titled `Add [skill] NAME`, one entry per skill | Not submitted (2027-01-02) |
