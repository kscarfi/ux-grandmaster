# Changelog

All notable changes to this project are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.3.0] - 2026-12-31

### Fixed

- **`uxg contrast` could report success without measuring anything.** Color formats it did not know (`oklch()`, `lab()`, `color()` and others) were skipped, and the command printed "Checked 0 pair(s)" with exit code 0. It now reads every CSS Color 4 format and the color objects of token files (DTCG, `hex`, `r`/`g`/`b`, `$ref`), and exits with 2 when a pair was not measured.
- **`uxg funnel --time` missed users.** It kept only the first time of each step, so a person who did a later step early and then completed all steps in order was dropped. It now looks for each step after the one before it. A step can also be listed twice (`view,cart,view`), which crashed with `--segment`.
- **`uxg decision add` could give a number twice** after a decision was deleted. It continues from the highest number.
- `uxg axe` refuses a theme it does not know instead of testing the wrong one, and `uxg scan --fail-on` ends with an error code for CI. `scan` refuses a second folder instead of leaving it out silently.
- **Install size in Claude Code: 522 MB to 4 MB on disk.** Claude Code installs the packages of a lockfile in the plugin's root, development ones too. They moved to `dev/`.
- **The session note did not arrive without Node.js.** The hook prints a file now. It also runs when a session is resumed, and tells the agent which design library folder the user chose; that setting had no effect before.
- **GitHub Copilot CLI** never got the session note, and showed the last seven skills, the router among them, without a description. An always-on rule carries the note, and all descriptions are short enough to fit.
- **Codex** shows skill names only, so nothing told it when to use them. A session hook carries the note (Codex asks once whether to trust it).
- Reviewers could be told to start another reviewer, and did not know where the `uxg` script was. The skills now decide in one place who reviews, and pass the full command.
- Three eval graders looked for the script in a form the agents rarely use, and reported "did not run" for runs that did. Four others asked the judge to compare with a source it could not see.
- Documentation said that Qwen Code loads the short commands and the context file. It loads the skills only.

### Added

- Agents for Claude Code and GitHub Copilot CLI have a `tools` list: read, search, look and measure, but not edit files or start agents.
- Short commands for GitHub Copilot CLI and Grok Build (formerly Cursor).
- `uxg contrast` takes several pairs in one command, and hex colors without `#`.
- `improving-ui`: a pass for forms (visible labels). `mapping-flows-and-ia`: a walk by the `usability-walker`. `researching-users-and-markets`: one scout per angle, and an answer to the decision behind the question. `using-ux-grandmaster`: names the skills to load before a single screen is designed.
- Evals: a case for every skill, cases in which the session reviews its own work, 20 short trigger requests, and `scripts/run-evals.mjs` with pinned models, a cost limit, a run without the session note and a run of the directory edition. A weekly workflow runs them when the repository has an API key.
- `check-skills` checks path notes, `compatibility`, commands and options that do not exist, agent tools, description length, and dates that are more than 90 days old. CI installs the development tools, so no check is skipped there.
- `npm run check:install` covers Codex and Qwen Code, the installed size, and the session hook.
- README: how the note reaches each platform, and a paragraph for the platforms that get none.

### Changed

- Skill descriptions are about half as long (15,237 to 8,044 characters for all 34, names included) and start with what the skill does.
- Claude Code commands moved from `.claude-plugin/commands/` to `commands/`, its hook to `hooks/`.
- One text for the session note on all platforms, generated from `scripts/build-platforms.mjs`.

### Fixed in the Claude directory edition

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
