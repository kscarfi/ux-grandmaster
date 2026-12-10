# Changelog

All notable changes to this project are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- The Claude directory edition puts the short commands in `commands/` instead of `.claude-plugin/commands/`. The directory refused 1.2.0 because it accepts no file in `.claude-plugin/` but the manifest from organizations that are not Verified. `check-platforms` now checks the directory's file rules (location, type, nothing extra in `.claude-plugin/`), which `claude plugin validate --profile directory` does not.
- The Claude directory edition is plain text throughout. The directory's automatic policy check refused 1.2.0 for commands and web addresses in skill and agent text. The build now describes each `uxg` command as the measurement it makes, names sources instead of linking them, drops the README install line, command-line options, `$ARGUMENTS` (Claude Code appends the arguments without it) and file names such as `AGENTS.md` and `DESIGN.md` (the check reads `.md` after a name as a web address), and the words README and URL (when other text names the README or a link field, the check stops exempting the addresses there), and leaves out `writing-grandmaster-skills`, which runs the eval suite this edition does not ship. The build fails if any such text remains.

## [1.2.0] - 2026-12-07

### Changed

- The short commands `brief`, `research`, `critique`, `a11y`, `handoff` and `ux-check` are platform commands now, not skills. They were skills that only pointed to another skill, which adds noise to every agent's skill list (suggested in the awesome-copilot review). Claude Code gets them as user-only Markdown commands in `.claude-plugin/commands/` (`/ux-grandmaster:<name>`), Gemini CLI and Qwen Code as TOML commands in `commands/` (`/<name>`), both generated from one list. Other agents route requests in words through `using-ux-grandmaster`.
- The Gemini and Qwen commands carry their own instructions instead of naming a skill that no longer exists.
- The Claude directory edition includes the short commands and an install line in its README.

### Added

- `scripts/check-platforms.mjs` (part of `npm run check`): the Agent Plugins 1.0.0 manifest check and vally lint (`@microsoft/vally` 0.20.0, a dev dependency, the version the intake pins) that the awesome-copilot intake runs, and `claude plugin validate --strict` on the full plugin and on the directory edition, all on a clean copy of what a commit contains.
- `npm run check:install`: install smoke tests on the agent CLIs found on the machine (GitHub Copilot CLI, Gemini CLI, Claude Code), each in an empty home folder.
- `check-skills` now fails pointer skills (under 8 lines of method), relative links that do not resolve, and backticked skill names that do not exist in skills, references, agents, commands, rules and the session note.
- A submission checklist in `docs/platforms.md`.

### Fixed

- `docs/platforms.md` described session hooks for Cursor, Codex and Copilot that the plugin does not ship. Only Claude Code runs the hook; the others get the same text from the always-on rule, the context file or the skill description.

### Removed

- The skills `a11y`, `brief`, `critique`, `handoff`, `research` and `ux-check` (now commands; see Changed).

## [1.1.1] - 2026-11-30

### Fixed

- `improving-ui`, `refining-generated-designs` and `reviewing-ux-in-code` linked to references in another skill's folder. Each now has its own copy in `references/`, so every skill stands alone (Agent Skills valid-refs, found by the awesome-copilot intake lint).
- `scripts/check-skills.mjs` now rejects links that leave a skill's folder and checks that copied references match the original.

## [1.1.0] - 2026-11-22

### Added

- Routing by message and by attached input: Figma and design tool links, screenshots, code, transcripts, CSVs, PRDs, org charts and more, with skill chains (`skills/using-ux-grandmaster/references/routing.md`).
- `designing-in-figma` reads through the Figma MCP server or, without one, the REST API; `uxg figma` (outline, text, inventory, export).
- `working-with-design-tools` for Penpot, Sketch, Canva, Framer, Webflow, Storybook and design system MCP servers.
- `refining-generated-designs`: the quality gate for every generated page, artifact, canvas and deck.
- `running-design-operations`, `running-research-operations`, `operating-ai-in-design`, `collaborating-across-disciplines`, `presenting-design-work`, `leading-design-teams`, `growing-design-careers`.
- Network hosts declared in the Claude Code manifest; an OpenAI directory submission archive (`scripts/build-submission.mjs`).
- Eval cases for routing, DesignOps, collaboration, generated artifacts and Figma (with a mocked Figma MCP server).

### Changed

- The bootstrap skill now loads each skill in a chain before using it, keeps advice to three ranked changes, and states the states rule for single screens directly.
- Session note and always-on rules cover design tool links, research and design-team topics.

### Removed

- The Superpowers reference in the README.

## [1.0.0] - 2026-11-20

First public release.

### Added

- Repository foundation: license, code of conduct, security policy, contributing guide, build log and 1.0 build plan.
- `uxg` command-line helpers: `contrast`, `library`, `funnel`, `cohort`, `ab-test`, `sources`, `decision`, `screenshot`, `axe` and `setup`, with tests.
- Personal design library: index and search your own books and papers locally, with page citations.
- First eval cases and original fixtures.
- Skills for the whole method, four subagents and a session hook.
- For developers: `uxg scan` finds UX problems in code with file and line; `reviewing-ux-in-code`, `improving-ui` and `following-platform-guidelines` (Apple, Android, Android XR, Meta Horizon OS, Windows, web) skills; `ux-check` short command.
- Platform manifests for Claude Code, Agent Plugins clients, Cursor, Antigravity, Gemini CLI and Factory Droid, generated from one source.

[Unreleased]: https://github.com/kscarfi/ux-grandmaster/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/kscarfi/ux-grandmaster/releases/tag/v1.2.0
[1.1.1]: https://github.com/kscarfi/ux-grandmaster/releases/tag/v1.1.1
[1.1.0]: https://github.com/kscarfi/ux-grandmaster/releases/tag/v1.1.0
[1.0.0]: https://github.com/kscarfi/ux-grandmaster/releases/tag/v1.0.0
