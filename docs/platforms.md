# Platform support

UX Grandmaster keeps every skill and agent once: skills in `skills/`, agents in `agents/`. Platform files are thin manifests, plus copies generated from those sources where a platform needs a different file name or folder. A platform is listed as supported only after its format is checked against its official docs and an install is tested on that platform.

Status values:

- **Verified format:** the manifest format was read in the platform's official docs on the date shown.
- **Install tested:** the plugin was installed and a skill fired on that platform.
- **Pending:** not checked yet.

## Shared layout

| File | Read by | Notes |
|---|---|---|
| `plugin.json` (root) | Agent Plugins clients: Codex, Cursor, GitHub Copilot, VS Code, Kiro | [Agent Plugins](https://agent-plugins.org) 1.0.0 (see the install findings below for why not 1.1.0). Closed manifest: `$schema`, `name`, `version`, `description`, `author`, `homepage`, `repository`, `license`, `keywords`, `extensions`. No component paths. |
| `skills/<name>/SKILL.md` | Every platform | Must follow the [Agent Skills specification](https://agentskills.io/specification). |
| `agents/<name>.md` | Claude Code, Cursor, Antigravity, Gemini CLI (preview) | Source of truth for subagents. Copied to other names where a platform needs them. |
| `.claude-plugin/` (manifest, marketplace, hooks) | Claude Code; also read by Copilot (legacy), Factory Droid and Codex as a fallback marketplace | Claude Code reads this manifest before the root one. |
| `.claude-plugin/commands/*.md` | Claude Code | Short commands, named in the Claude manifest's `commands` field so Claude Code does not scan the TOML files in `commands/`. User-only (`disable-model-invocation: true`). The Claude directory edition puts them in `commands/` instead, because the directory accepts nothing in `.claude-plugin/` but the manifest. |
| `commands/*.toml` | Gemini CLI, Qwen Code | The same short commands in TOML. Generated with the Markdown ones from one list in `scripts/build-platforms.mjs`. |
| `assets/icon.png` | Agent Plugins clients and the Claude plugin directory | Square PNG. Agent Plugins recommends 512 px; the Claude directory accepts 512 to 2048 px. |

## Hooks: why there is no root `hooks.json`

Platforms disagree on hook files with the same name:

| File | Claude Code | Cursor | Codex | Antigravity | Agent Plugins core |
|---|---|---|---|---|---|
| `hooks.json` (root) | not read | not read | not read | its own format (named groups) | portable format (`$schema`, `command`, `args`) |
| `hooks/hooks.json` | read by default | Cursor format, `sessionStart` | read by default | not read | not read |

One file cannot satisfy all of them. So the only hook, the session-start bootstrap, runs only in Claude Code, and other platforms get the same text another way:

- **Claude Code:** `.claude-plugin/hooks.json`, named in the Claude manifest. There is deliberately no `hooks/hooks.json`.
- **Cursor and Antigravity:** no hook. `rules/AGENTS.md` is always on and carries the same bootstrap text.
- **Gemini CLI and Qwen Code:** no hook. The context file named in `gemini-extension.json` carries the bootstrap text.
- **Codex, GitHub Copilot and everyone else:** no hook. The `using-ux-grandmaster` skill's description makes it load at the start of design work. (Codex runs plugin hooks only for manually installed, trusted plugins, and plugins with hooks are not eligible for its public directory.)

## Platforms

Install tests ran on 2026-11-20 on macOS, each CLI in an empty home folder, installing from a local clone of this repository. Skill counts below are from 1.0.0 (31 skills); 1.1.0 has 40; 1.2.0 has 34 skills plus 6 short commands, which are platform commands instead of skills. Rechecked on 2026-11-22 from GitHub: Claude Code 1.0.0 install, and GitHub Copilot CLI 1.1.0 install with 40 skills and no warnings. On 2026-12-07, 1.1.1 passed the awesome-copilot intake (manifest, vally lint, Copilot CLI install) and was approved. 1.2.0 passed vally lint 0.20.0 (the version the awesome-copilot intake pins) and `claude plugin validate --strict` on the full plugin and the directory edition, and `npm run check:install` installed it in GitHub Copilot CLI 1.0.121 (34 skills, no warnings) and loaded it in Claude Code 2.1.328 (34 skills, 6 commands, 4 agents, 1 hook).

| Platform | How it loads UX Grandmaster | Install command | Install test (2026-11-20) |
|---|---|---|---|
| Claude Code 2.1.328 | `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, hooks in `.claude-plugin/hooks.json` | `/plugin marketplace add kscarfi/ux-grandmaster`, then `/plugin install ux-grandmaster@ux-grandmaster` | Pass: `claude plugin validate` passes; 31 skills, 4 agents, session hook; evals run against it. |
| Codex CLI 0.170.0 | Root `plugin.json` (Agent Plugins 1.0.0); marketplace in `.agents/plugins/marketplace.json` | `codex plugin marketplace add kscarfi/ux-grandmaster`, then `codex plugin add ux-grandmaster@ux-grandmaster` | Pass: installed, 31 skills, `scripts/uxg.mjs` runs from the installed copy. |
| GitHub Copilot CLI 1.0.114 | Root `plugin.json` (Agent Plugins 1.0.0); agents in `com.github.copilot/agents/`; marketplace in `.github/plugin/marketplace.json` | `copilot plugin marketplace add kscarfi/ux-grandmaster`, then `copilot plugin install ux-grandmaster@ux-grandmaster` | Pass: 31 skills, no warnings. Agents not checked (needs a signed-in session). |
| Gemini CLI 0.70.0 | `gemini-extension.json`, `GEMINI.md`, `commands/*.toml` (short commands) | `gemini extensions install https://github.com/kscarfi/ux-grandmaster` | Pass: `gemini extensions validate` passes; 31 skills and the context file load. |
| Qwen Code 0.28.0 | Reads the Gemini extension | `qwen extensions install https://github.com/kscarfi/ux-grandmaster` | Pass: 31 skills. |
| Antigravity CLI | `.antigravity-plugin/plugin.json`, `agents/`, `rules/AGENTS.md` | `agy plugin install https://github.com/kscarfi/ux-grandmaster` | Pass: 31 skills, 4 agents, 1 always-on rule; short commands converted to skills. `--strict` lists three expected warnings: `GEMINI.md`, `commands/` and the root `plugin.json` are for other platforms. |
| Factory Droid | `.factory-plugin/plugin.json`; marketplace from `.claude-plugin/marketplace.json` | `droid plugin marketplace add https://github.com/kscarfi/ux-grandmaster`, then `droid plugin install ux-grandmaster@ux-grandmaster` | Pass: installed and enabled, 31 skills in the plugin cache. |
| OpenCode 1.19.6 | Skills folder added in `opencode.json` | Clone the repository, then add its `skills` folder to `"skills"` in `opencode.json` | Pass: `opencode debug skill` lists all 31 skills. |
| Cursor | `.cursor-plugin/plugin.json` (skills, agents, always-on rule); `.cursor-plugin/marketplace.json` | Cursor plugin marketplace | Not tested: the Cursor CLI needs a signed-in account to add a marketplace. Format verified against the docs. |
| VS Code agent plugins, Kiro | Root `plugin.json` (Agent Plugins 1.0.0) | Per client | Not tested. |
| Kimi Code, Devin CLI, Pi, Hermes Agent, Grok Build CLI | Agent Skills from `skills/` | Per client | Not tested. Any client that reads Agent Skills can load the `skills/` folder. |

Findings from the install tests:

- Codex CLI 0.170 rejects Agent Plugins 1.1.0 manifests ("missing or invalid plugin.json") and accepts 1.0.0. The root manifest targets 1.0.0, which has no `displayName`; Copilot also warned about `displayName`.
- Gemini CLI, Cursor and Codex read `hooks/hooks.json` by default. Claude Code's hook therefore lives in `.claude-plugin/hooks.json`, named in the Claude manifest, so other agents never run a Claude-only command.
- Copilot CLI marks direct installs from a path or repository as deprecated; install through the marketplace.

Notes from the docs:

- Codex runs plugin hooks only for plugins installed manually in the desktop app, after the user trusts them; plugins with hooks are not eligible for its public directory.
- Gemini CLI was replaced by Antigravity CLI for unpaid and Google One users on 2026-06-18; Gemini CLI extensions still exist for other users.
- Antigravity ignores `mcp.json` and `.mcp.json`; it reads `mcp_config.json`.

## Capability gaps

Subagents, hooks and slash commands are not part of the portable Agent Plugins core. Every skill says what to do when a capability is missing. For example, when subagents are not available, the critique runs inline with a fresh-eyes checklist and says so in its report.

## Claude directory edition

The Claude directory (claude.ai/directory/manage) accepts only text plugins from organizations that are not Verified: no hooks, scripts, `package.json` or lockfiles. On 2026-11-22 the portal blocked the full repository for these reasons. The `claude-directory` branch holds a text-only edition with every skill and agent, built by `npm run build:directory`; in that edition the skills measure with the tools the agent has instead of the `uxg` scripts. To update it, run the build and replace the branch contents with `dist/claude-directory/`.

## Submission checklist

Each of these cost a review round once. Check them before every submission.

- **Run `npm run check` and `npm run check:install` on the commit you submit.** `check` includes the awesome-copilot vally lint (after `npm install`) and `claude plugin validate --strict` on the full plugin and on the directory edition.
- **Every skill stands alone.** No link may leave the skill's folder; copy a shared reference into the skill's `references/`. `check-skills` enforces this and keeps the copies identical.
- **No pointer skills.** A skill that only sends the agent to another skill is noise in the skill list; make it a platform command. `check-skills` fails a skill with under 8 lines of method.
- **awesome-copilot issue form:** open it from the "External plugin submission" form, never with a plain issue (the intake only runs on the form's hidden marker). Leave "Plugin path" empty for a plugin at the repository root: `/` fails with "Plugin path escapes repository directory". Give the release tag as `refs/tags/vX.Y.Z` and the full 40-character SHA of that tag's commit (`git rev-parse vX.Y.Z^{commit}`).
- **Tags:** create a tag only after the release commit exists, in its own command, and check it with `git rev-parse` before pushing.
- **Claude directory edition, files:** nothing in `.claude-plugin/` but `plugin.json`; only Markdown, text, JSON, YAML and images; files only in `skills/`, `agents/`, `commands/`, `assets/`, plus `README.md` and `LICENSE`. `claude plugin validate --profile directory` does not check these portal rules; `check-platforms` does. 1.2.0 was refused once for `.claude-plugin/commands/`.
- **Claude directory edition, text:** the directory's policy check refuses, in every file but the top-level README, changelog and license: install, download and shell commands, package manager names, variables such as `$TOKEN`, settings, credentials, hook and agent instruction file names, command-line options, web addresses and bare domains. It matches words, so harmless text can trip it. Addresses may stay only in the manifest's link fields, and only while no other file names the README, a URL or a link field. `DESIGN.md` counts as a bare domain. `build-submission.mjs claude-directory` rewrites these and fails on any that remain (refusal of 1.2.0, 2026-12-09).
- **Claude directory warnings that are expected:** the portal lists `icon`, `documentationUrl`, `supportUrl`, `privacyPolicyUrl` and `termsOfServiceUrl` as unrecognized `plugin.json` fields. They are the directory's own listing fields (plugins reference, "Directory listing fields"); Claude Code ignores them at load time, and the portal's warning says to keep listing fields. `claude plugin validate --strict` passes with them.

## Directory submissions (2026-12-07)

| Directory | How | Status |
|---|---|---|
| Claude directory | Developer portal, `claude-directory` branch (text-only edition) | 1.1.0: one commit passed the scan, the next (privacy link change only) went to a content policy review; waiting for the reviewer |
| Cursor Marketplace | Publisher application form | Submitted |
| GitHub Copilot (awesome-copilot) | External plugin issue, tag `v1.1.1` | Approved 2026-12-07: github/awesome-copilot#6666. The reviewer suggested removing skills that only redirect to other skills, done in 1.2.0. (#6565 was closed because it bypassed the form.) |
| Antigravity Marketplace | Interest form | Submitted |
| Gemini CLI extension gallery | `gemini-cli-extension` repository topic, daily crawl | Waiting for crawl |
| OpenAI (ChatGPT and Codex) | Developer portal, archive from `node scripts/build-submission.mjs openai` | Draft saved; the portal is not accepting skills-only submissions |
| mcp.directory | Submit-skill form, link to `skills/using-ux-grandmaster/SKILL.md` | Submitted |
| Factory | Not open to outside submissions | Users add this repository as a marketplace |
