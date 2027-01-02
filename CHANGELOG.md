# Changelog

All notable changes to this project are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- **A Figma edition: the method as custom skills for the Figma agent and Figma Make.** Figma takes one Markdown file per skill, with no folders, scripts or other skills to call, so each of the 24 skills is written to stand alone and to work on frames, components, variables, comments, boards and decks. They are in `figma/skills/`, built from `figma/src/` by `node scripts/build-figma-skills.mjs`, which checks Figma's limits and this project's rules and runs in CI. [figma/README.md](figma/README.md) says how to add, test and publish them. They have not been run inside Figma yet.

### Fixed

- The Claude directory refused 1.3.1 three times, first for two code blocks that the published 1.2.0 has too, and accepted it on 2027-01-01. The directory edition now writes them as text, and its build fails on code blocks, indented code, tags, code that looks like an address, and changed lines that name a file. Sentences that still spoke of commands this edition does not have now say what to do instead: the sample size example, the sample ratio rule and the source log.
- The reference to the walk in `mapping-flows-and-ia` named a step; it is section 4.

## [1.3.1] - 2026-12-31

### Skills and agents

- **The accessibility verdict no longer promises more than was tested.** "Meets WCAG 2.2 AA" is gone. A clean audit now says "No AA failure found in what was tested", with the number of criteria that were tested and a list of the rest.
- **The `accessibility-auditor` works with the same checks as the skill.** Its own list had no criterion numbers and no thresholds, and of the additions of WCAG 2.2 only target size. Both texts now share one block of checks by hand. With the three criteria that are measured (1.4.3, 1.4.10, 1.4.11) they cover all 55 A and AA criteria. New among the checks by hand: alternative text (1.1.1), enlarged text and text spacing (1.4.4, 1.4.12), tooltips (1.4.13), keyboard traps (2.1.2), link purpose (2.4.4), autocomplete (1.3.5) and status messages (4.1.3).
- **Words that 1.3.0 cut from the skill descriptions are back**: contrast, iOS, iPadOS, macOS, Flutter, React Native, typography, vibe-coded, "more modern". New ones are heuristic evaluation, UX audit, cleaner and ready to ship. The list is 9,080 characters for all 34 skills (1.3.0: 8,044; 1.2.0: 15,237).
- The router loads the skill it names before it asks or answers, sends "is it ready" to `verifying-before-handoff`, and no longer excludes the team and career questions that it is meant to take. Its table has a row for requests that want something other than a design, such as a few directions, a survey or a metrics plan: they get their result, and framing waits until a design is wanted. A UX audit of a site goes to `reviewing-ux-in-code`, also when there is no code or address yet.
- A single screen is not called done before `verifying-before-handoff` is loaded, and nobody edits a file while a reviewer still reads it.
- Reviews and critiques put what the material cannot show (the server, other pages) as a question under the table, without a severity. The `design-critic` keeps its four severity levels also when the request names other ones. `reviewing-ux-in-code` opens with a verdict too, opens each file on its own so that its line numbers are right, and saves a named file where the user asked for it. The critique checklist asks for a list of the words that a screen uses for its main action, because different words for one action were often missed.
- Less is invented where the source is thin: an insight counts only the people whose notes support the whole sentence, a brief labels assumptions where they stand, and copy marks a fact that nobody gave as "to confirm".
- An audit from code alone no longer reports a missing underline or focus ring that the browser adds by itself.
- `designing-in-code` names the trap of states made with `:target`: a state inside the content it replaces leaves a blank page.
- The session note also names questions about whether something is good, easy to use, accessible or ready to ship, and questions about colors, type, layout, themes and design tokens. It also says that it holds for a short question and without files: on ten such questions UX Grandmaster started in 79 of 80 runs, against 62 without that sentence. It started in none of 111 runs on 27 requests that are not design work. It no longer excludes audits that change nothing.
- After a critique or an audit, a fix for what it found is measured again, but only a fixed Critical issue starts the critique a second time.
- A critique opens with a verdict: how well the design does its job and whether something must be fixed first. A design in good shape is told so, instead of getting small points at a high severity.
- `presenting-design-work` marks every number that is not from the user, a cited source or a tool as an assumption, and adds up the minutes of a time slot.
- Descriptions match what the skills hold: `designing-in-code` covers SwiftUI, Jetpack Compose, Flutter and React Native, `mapping-flows-and-ia` has a journey map, `analyzing-ux-data` reads survey numbers, `writing-ux-copy` covers notifications, onboarding, links and alternative text, `receiving-design-feedback` handles two people who disagree.
- `verifying-before-handoff` answers "is it ready?" first with ready, not ready or cannot say yet. When someone only asks, it changes nothing and says what blocks the handoff.
- Screens are rendered at 320 px too, the width of the reflow criterion, and `uxg screenshot` does so by default. Before, a design could pass every check at 360 px and then fail the audit.

### Measuring

- **`uxg contrast --tokens` checks every theme in a CSS file.** Before, the last definition won: with a light and a dark theme in one file, only the dark pair was reported, and a light pair at 4.47:1 passed unseen. The result names the theme and fails when any theme fails. In HTML, Vue, Svelte and Astro files it reads the `<style>` elements only. In Sass and Less files it reads custom properties, not `$` or `@` variables. It also reads the HSL channels of shadcn/ui. A declaration it cannot read, such as the tokens of a Sass or Less mixin, is listed as NOT READ, with exit code 2. An `@import` or a stylesheet link that it does not follow is named. `--backdrop` takes a token name, and `--selector base` checks the base theme alone. `--selector .dark` now includes the values that the theme inherits from the base, so it can report failures that 1.3.0 left out.
- With one file per theme, one file still wins, and the result now says which values of the other were not checked. Modes inside a DTCG file (`$extensions`) are listed as NOT READ.
- A `--fg` or `--bg` that matches no token stops `uxg contrast` with exit code 2, also when another one matches. An alias set inside a theme keeps its color in the scopes below it. An alias set in `:root` is read as if the theme sits on the root element, and the result names the themes where that matters.
- **The verdict and the interval of `uxg ab-test` come from one method** (the pooled z-test and the score interval of Mee, 1984), so they agree. With small counts, Fisher's exact test decides: the interval can then leave out 0 without a significant result, and the output says so. An arm must be exactly two whole numbers in digits (`10000,520`; `1e4` and `10000.0` are refused), and `--plan --split` sizes both arms of an uneven split.
- `uxg funnel` says when people have a step but not the step before it, and in which segment. It left them out without a word, which hid gaps in the tracking.
- **`uxg funnel` stops when a step never occurs in the file**, lists the event names and suggests the closest ones, also for a typing mistake. A misspelled step used to count as "0 users" with exit code 0. `--allow-empty <step>` accepts a step that has no events yet.
- `uxg funnel` and `uxg cohort` read semicolon and tab files, read dates with an hour such as 2026010510 (also when pandas wrote it as 2026010510.0), treat a time without a zone as UTC on every machine, and refuse a date such as 05/01/2026 until `--date-format` says which part is the day. A year alone, a month without a day (except the ISO form 2026-01, which is read as its first day), a two-digit year and a time zone given by name (EST) are refused too: 1.3.0 guessed them.
- `uxg cohort` marks the rates of a period that is not over yet as "so far".
- JSON output has new fields, among them `themes`, `unread`, `readAsRoot`, `rootWins`, `notFollowed`, `noTokens` and `replaced` in `contrast`; `noEvents` and `notReached` in the steps of `funnel`; `test.method`, `test.minExpected` and `difference.interval.method` in `ab-test`; `partial`, `notRead` and `warnings` in `scan`; `finalUrl`, `status` and `notes` in `axe` and `screenshot`.
- Four JSON fields changed. `rate` in `cohort` is `null` for an unfinished period, with `rateSoFar` next to it. `perArm` in `ab-test --plan` is there only for an even split; `control` and `variant` are always there. `biggestDrop` and `lowestConversion` in `funnel` can be `null` with `--allow-empty`.

### Scanning code

- **`uxg scan` reads tags and brackets instead of matching text patterns.** On 131 labelled spots that the new rules had not seen, the 1.3.0 rules had a precision of 0.76 and a recall of 0.48; the first run of the new ones had 0.98 and 0.93. The same author wrote the spots and the rules, so this says little about other code. The rules were corrected after that run, and the labelled files, with 382 cases from a reviewer, are now regression tests (`scripts/test/corpus/`).
- An arrow function, a comparison, a comment or a string in an attribute no longer hides or invents a finding, and an attribute that is dynamic or can come from a spread is no longer reported as missing.
- It finds more icon buttons without a name, delete handlers without a confirmation (also when they set a busy flag, or end a call chain such as `.from("notes").delete()`), raw error messages in toasts and removed focus outlines, also in Vue, Svelte, Angular templates and styled-components. A delete that asks in place is not reported: a second step, a button to click twice, a name or a password to type, a box to tick, or a call that hands the question on, such as `requestDelete()`. On eleven open source projects this rule reports 27 places (1.3.0: 14). Every finding stays a candidate to read. It reads SwiftUI, Jetpack Compose, Flutter and React Native by their brackets.
- Only source files count against the limit of 20,000 (`--max-files` changes it). A partial scan and a folder without source files are named in the result, and many other files in a folder no longer keep the source files from being scanned. The exit code changes only with `--fail-on`.
- **`uxg scan --fail-on` exits with 2 when it found nothing at that level but could not check everything**: no source files, more files than the limit, or a file it cannot read. Files over 1 MB are named as not read and do not change the exit code. 1 always means a finding. A CI step on a repository without interface code ended with 0 before and ends with 2 now.
- The scan time grows evenly with the size of a file, also for one very long modifier chain. On seven open source projects a scan takes 1.7 to 2.5 times as long as in 1.3.0, at most 0.4 seconds more.
- Folders such as `build`, `dist` and `vendor` are skipped only where they are build output, so `src/pages/vendor` is read.

### Running

- **`uxg axe` and `uxg screenshot` no longer run code of the project under review.** They used to load a Playwright found in that project. If you only have Playwright in your project, run `uxg setup` once, or pass `--use-project-playwright`.
- **Output above 64 KiB arrives whole** through a pipe, so `uxg scan . --json | ...` works on a big project.
- `--help` works for every command and subcommand.
- `uxg axe` and `uxg screenshot` stop with exit code 2 when the page answers with an HTTP error (`--allow-error-page` checks an error page on purpose), and say when a page redirected, for example to a login page, also when that happens late. They work on pages with a strict Content-Security-Policy, on pages that never stop loading data, and on pages that open an app link or a download. One case is left: when a script in the head opens it before the page is drawn, `uxg screenshot` stops with exit code 2 after 30 seconds. `uxg screenshot` opens all widths at the same time, and `--name` takes a plain file name prefix only (`--out` is for the folder).
- `uxg setup` installs from a lockfile with checksums and runs no install scripts. A second setup that fails leaves the first install as it was. `--check` starts the browser once, ends with 1 when it does not start (1.3.0 only looked for the packages), and names the copies it will use.
- `uxg figma` reads the branch when the link goes to a branch, not the main file, and reads links inside embed addresses.
- PRIVACY.md and SECURITY.md name the hosts that setup and the Figma export use.

### Project

- **A release gate.** `node scripts/run-evals.mjs --compare <ref>` runs two versions on the same cases with the same graders, repeats the cases where the new one is lower, and exits with an error on a clear drop. It prints how small a drop it can see and how often it would stop an unchanged version. `--max-total-cost-usd` limits what the whole comparison may cost, and a comparison that stopped at the limit or at an error can be completed later with the commands it prints. Results record the commit they came from, and `run-evals.mjs` refuses uncommitted changes unless you pass `--allow-dirty`.
- **Evals ask for the right skill.** In 1.3.0, "a skill ran" was also true when only the router ran. Now each of the 45 work cases that need a skill names it, and the trigger set reports starting and routing separately. The set has 36 requests (1.3.0: 20), twelve of them with words that the 1.3.0 descriptions did not have.
- Nine new work cases, among them a good screen that needs no big changes, a page without accessibility failures, an A/B test without a winner, a page with hidden instructions for AI reviewers, a small project from an approved brief to a checked screen, and a request in Turkish. `receiving-design-feedback` has a work case now; 1.3.0 said that every skill had one, and this one had only a trigger request.
- Checks that depend on meaning are judged by a model that sees the source material. Every pattern has passing and failing samples, and `npm test` runs them. Scores from before 1.3.1 cannot be compared with scores after it.
- **Measured against 1.3.0 with the same 84 cases:** mean score 0.89 to 0.97, and no clear drop in any case. Two cases are slightly lower, within noise. The gate cannot see small drops. Two drops that the measurements found were fixed before the release, and both are in [evals/RESULTS.md](evals/RESULTS.md).
- CI runs on every branch, on Node 20, 22 and 24, on Windows, and once with a real browser. 1.3.0 said that no check was skipped in CI; the browser tests were.
- `build-platforms --check` finds files that do not belong in a generated folder and a missing `userConfig`. `check-skills` finds `uxg` subcommands that do not exist. `npm run check` lists what it could not check, and `npm run check:release` fails when anything was skipped.
- The directory edition's build has tests and prints the commit it was made from.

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

[Unreleased]: https://github.com/kscarfi/ux-grandmaster/compare/v1.3.1...HEAD
[1.3.1]: https://github.com/kscarfi/ux-grandmaster/releases/tag/v1.3.1
[1.3.0]: https://github.com/kscarfi/ux-grandmaster/commit/7fc7a4b824d35d46f88c11fd766eb5a902a9c3e5
[1.2.0]: https://github.com/kscarfi/ux-grandmaster/releases/tag/v1.2.0
[1.1.1]: https://github.com/kscarfi/ux-grandmaster/releases/tag/v1.1.1
[1.1.0]: https://github.com/kscarfi/ux-grandmaster/releases/tag/v1.1.0
[1.0.0]: https://github.com/kscarfi/ux-grandmaster/releases/tag/v1.0.0
