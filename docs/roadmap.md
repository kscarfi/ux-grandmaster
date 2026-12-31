# Roadmap

How UX Grandmaster was built up to 1.0, and what each phase still needs. Each phase ends with its checks passing, not with a claim. Later releases are in the [changelog](../CHANGELOG.md).

## Phase 0: Foundation

- [x] License, code of conduct, security policy, contributing guide, changelog, build log
- [x] Platform research started ([platforms.md](platforms.md))
- [x] Public GitHub repository

## Phase 1: Evals before skills

- [x] First five cases: framing gate, seeded critique, accessibility audit, funnel diagnosis, trigger silence
- [x] An eval case for every skill, in `claude plugin eval` format (1.3.0)
- [ ] Three or more cases for each core skill
- [x] Trigger set: 12 requests that should start a skill and 8 near misses that should not (1.3.0)
- [x] Fixtures written from scratch: a screen with seeded issues and an analytics CSV with a known answer
- [x] Baseline without the plugin: the no-plugin arm in [RESULTS.md](../evals/RESULTS.md)

## Phase 2: Scripts

Node.js ES modules behind one entry point, `scripts/uxg.mjs`, each with tests (`node --test`), clear error messages and documented constants.

- [x] `contrast`: WCAG 2.2 ratio and APCA, for color pairs, token globs or a pairs file
- [x] `axe`: Playwright plus axe-core on a URL or local HTML
- [x] `screenshot`: renders a page at given viewport sizes
- [x] `funnel`, `cohort`, `ab-test`: analytics with sample ratio check, intervals and sample size
- [x] `sources`: research source log with date, staleness and triangulation checks
- [x] `decision`: appends a decision with its evidence to `design/decisions.md`
- [x] `library`: index and search the user's own design library ([library.md](library.md))
- [x] `setup`: installs the optional browser runtime for `screenshot` and `axe`
- [x] `scan`: finds likely UX and accessibility problems in web, SwiftUI, Compose, Flutter and React Native code, and detects the target platforms

## Phase 3: Agents

- [x] `design-critic`
- [x] `accessibility-auditor`
- [x] `research-scout`
- [x] `usability-walker`

## Phase 4: Skills

| Group | Skills |
|---|---|
| Bootstrap | `using-ux-grandmaster` (+ platform notes, authorities, taste guide in `references/`) |
| Frame and discover | `framing-design-problems`, `researching-users-and-markets`, `analyzing-ux-data` |
| Define | `synthesizing-research`, `writing-design-briefs`, `mapping-flows-and-ia` |
| Explore | `diverging-concepts` (with a local visual companion page) |
| Design | `designing-with-design-systems`, `designing-in-figma`, `designing-on-canvas`, `designing-in-code`, `designing-all-states`, `writing-ux-copy` |
| Verify | `critiquing-designs`, `auditing-accessibility`, `verifying-before-handoff`, `receiving-design-feedback` |
| Hand off and measure | `preparing-handoff`, `measuring-design-impact` |
| For developers and existing products | `reviewing-ux-in-code`, `improving-ui`, `following-platform-guidelines` |
| Systems and meta | `building-design-systems`, `writing-grandmaster-skills` |
| Short commands | `brief`, `research`, `critique`, `a11y`, `handoff`, `ux-check`: platform commands (Claude Code, GitHub Copilot CLI, Gemini CLI, Grok Build), not skills, since 1.2.0 |

Every skill states what to do when subagents, hooks or MCP tools are missing.

## Phase 5: Hooks

- [x] One session note, written once in `scripts/build-platforms.mjs` and generated for each platform: session hooks for Claude Code and Codex (`hooks/`), an always-on rule for Grok Build and Antigravity (`rules/AGENTS.md`) and for GitHub Copilot (`com.github.copilot/rules/`), and a context file for Gemini CLI (`GEMINI.md`). The hooks print a file, so they work without Node.js (1.3.0)

## Phase 6: Platforms

- [x] A manifest for every platform in [platforms.md](platforms.md), each checked against official docs on the day it is written
- [x] Install tested on every platform that can be installed on this machine (8 agents); the rest are marked as format-verified only

## Phase 7: Proof

- [x] Full eval run with and without the plugin, on two models (2026-11-22)
- [x] Pinned test and judge models, 3 runs per case, in `scripts/run-evals.mjs` and the weekly eval workflow (1.3.0)
- [x] `evals/RESULTS.md` written from the raw results, failures included, not edited

## Phase 8: Release

- [x] Plugin icon
- [x] `claude plugin validate` (including the directory profile), `gemini extensions validate` and `agy plugin validate` pass; `agy --strict` lists three expected cross-platform warnings
- [x] Final README with install steps for every platform tested
- [x] Changelog entry for 1.0.0
- [x] Submission to plugin directories, approved by Kemal; status in [platforms.md](platforms.md)

## Open questions

- **A browser inside evals:** `uxg screenshot` and `uxg axe` still cannot run in an eval. `EVAL_UX_GRANDMASTER_HOME` (1.3.0) makes a runtime outside the home folder reachable, and both packages are found. But in Claude Code 2.1.358 shell commands in an eval run on a read-only file system, and Chromium needs a folder to write to (tried 2026-12-31). Until that changes, the browser commands are tested by `scripts/test/browser-cli.test.mjs`, and eval graders accept a report that says the page was not rendered.
- **Three cases for each core skill:** every skill has one, the framing and trigger cases have more.
- **Small claims without evidence:** in write-ups by a small model (Haiku 5.5), a judge that can see the source still finds a wrong count ("4 of 5" for three people) or a claim nobody checked ("the most used blue"). This happens with 1.2.0, with 1.3.0 and without the plugin. Two rules were tried in `synthesizing-research` and `building-design-systems` and removed, because 3 runs each showed no clear effect. A script that recounts participants could work better than a rule.
- **The full `uxg` command for reviewers:** the skills ask the agent to pass it to a subagent. Haiku does so for a separate critique, but not when it builds and critiques in one request. The reviewer finds the script itself in most of those runs.
