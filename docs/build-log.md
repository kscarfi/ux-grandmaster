# Build log

A public record of how UX Grandmaster is built: the decisions, and every mistake the AI builder made with how it was caught. Newest entries at the top.

## 2027-01-01

### AI mistakes

| # | Mistake | How it was caught | Fix |
|---|---|---|---|
| 51 | Called 1.3.1 released when `main`, the tag and the GitHub release were done. The `claude-directory` branch, which the Claude directory reads, still held 1.2.0. | Kemal pressed "Submit latest version" and the portal found nothing new. | The branch now has 1.3.1, and the submission checklist names it as a step of every release. |
| 52 | Took for granted that text of a kind that was published once stays accepted. The portal refused 1.3.1 for two code blocks that 1.2.0 has too. The build looked only for what earlier refusals had named. | The portal's automatic policy check. | The build covers every kind the portal's message names and fails on them. Two independent readers went through the edition before it was pushed again. |

## 2026-12-31

### Decisions (1.3.1)

- **A release is compared with the one before it, case by case.** 1.3.0 was judged by its mean, and lower cases were explained away. Now both versions run on the same cases with the same graders, lower cases run ten times a side, and a clear drop stops the release. The gate states what it can miss: a small drop in one case.
- **The gate's rule was set before the measurement.** A case blocks when its mean is more than 0.05 lower and a one-sided permutation test gives p under 0.02. On saved runs this stops an unchanged version in about 1 of 10 comparisons.
- **No verdict of conformance.** An audit by an agent tests part of WCAG, so the best result is "No AA failure found in what was tested".
- **The helper does not run code of the project it reviews**, unless `--use-project-playwright` says so.
- **Text that an agent and a skill both need is kept once** and copied by the build.

### AI mistakes and how they were caught (1.3.1)

| # | Mistake | How it was caught | Fix |
|---|---|---|---|
| 28 | While shortening the skill descriptions for 1.3.0, removed words that people ask with ("contrast", "iOS", "more modern"). The trigger set held none of them, so it could not show the loss. | The review of 1.3.0 against 1.2.0, which compared the descriptions word by word. | The words are back, and twelve trigger requests use words that the 1.3.0 descriptions did not have. |
| 29 | Wrote "a case for every skill" in the 1.3.0 changelog. `receiving-design-feedback` had only a trigger request. | The same review. | It has a work case. A test checks that every skill is named by a grader. |
| 30 | The graders for "the skill ran" also passed when only the router ran. In past runs `critiquing-designs` had loaded in 1 of 16 runs of a case that was scored as if it had. | Counting the loaded skills in the traces. | `own-skill` names the specialist. |
| 31 | Wrote in the 1.3.0 changelog that CI skips no check. The browser tests were skipped there. | The review of 1.3.0. | A CI job with a real browser, where a skipped test is a failure. |
| 32 | The first rule of the release gate (p under 0.10 after three runs plus seven) would have stopped an unchanged version in 29 to 40 of 100 comparisons. The rule was written without simulating it. | An independent reviewer simulated it on saved runs. | p under 0.02, and the gate prints its own rate of false stops. |
| 33 | Turned judged checks into word patterns to save money. An audit that marked all eight seeded faults as "Pass" got full marks. The samples were written by the author of the patterns, so the tests were green. | A reviewer wrote audits in other styles. | Checks that depend on meaning are judged by a model again, and the reviewer's texts are samples. |
| 34 | The new token reader dropped a declaration that follows a `//` comment in Sass, so a failing dark theme was reported as a pass. 1.3.0 read it correctly. | The same kind of review, before any commit. | Such files are read, and what cannot be read is listed and never passes. |
| 35 | The new page loader waited for the browser's load event, which pages that open an app link never send. Then a fix for that let a page whose body never arrived pass as clean. | Two rounds of review. | Pages like both are in the tests. |
| 36 | An agent deleted `/tmp/uxg-evals-*/` with a wildcard, against its brief. These were prepared plugin copies from earlier eval runs. | It reported this itself. | No results were lost: result files and traces are kept elsewhere. Later briefs forbid wildcard deletes. |
| 37 | A test for late redirects failed in 1 of 24 runs. It looked like a fault of the test. Chromium also reports a page that leaves while its picture is taken with an error that the code did not know. | Repeating only that test under load and reading the message, not running it again until green. | The error is handled. 206 of 206 repeated runs pass. |
| 38 | Tested the eval patterns with Node only. `claude plugin eval` runs on Bun, and one pattern that took 0.1 s in Node took 1.3 s there. The eval reported "not found" for a form that has all three labels. | A trial run of the nine new cases and one changed case before the paid comparison, and reading the file behind each failed grader. | That check is a model grader now, a second slow pattern was rewritten (0.8 s to under 1 ms), and all patterns were run in both engines on past outputs: same result, no other above 0.1 s. |
| 39 | The gate read `runsPerCase` in the result file as the number of runs that was ordered. It is the case's own default. After one API error the comparison would have asked for more runs for ever. | A reviewer ran the gate on real result files; the tests had used invented ones. | The number comes from our record, and the tests check the stand-in's keys against real files. |
| 40 | A test for file paths passed on Linux and failed on Windows, and the secret scan in CI ran an older gitleaks that ignored our allow list. Both had been checked on one machine only. | The first CI run of the branch. | The test shortens paths on both systems, and CI pins the gitleaks version we tested with. |
| 41 | Wrote the new check for tooltips (WCAG 1.4.13) stricter than the criterion: "stays until the person dismisses it". Every ordinary tooltip would have been a failure. | Two independent readers of the finished text, before the comparison. | The line says what the criterion says: it may close when the pointer or the focus leaves. |
| 42 | Sent "is it ready?" to `verifying-before-handoff`, whose text told the agent to fix what fails. A question would have ended in edits nobody asked for. | One of these readers. | It answers first and changes nothing when the message only asks. A second reader found that my first wording still gave two opposite orders for a design made in the same conversation. |
| 43 | Each round of fixes to the scan rule for deletes without a confirmation fixed the reported cases and broke others. After the third round 44 of a reviewer's 211 new cases (deletes, raw errors, focus rings) were false alarms, twice as many as with 1.3.0. | A new reviewer for each round, who decided the right answers before running the rule and read the code behind the findings on real projects. | The rule reads what a state does, not what it is called. The same 211 cases now give 7 false alarms and 9 misses (1.3.0: 22 and 48). The fixes were written with these cases in view, so other code can score lower. |
| 44 | Made a loose rule of the router into an order for 1.3.1: whenever the user, the problem or success is unclear, load `framing-design-problems`. "Show me a few directions" then loaded the framing skill in 6 of 10 runs, against none in 1.3.0, and in 4 of them the person got a question and no directions. The case fell from 1.00 to 0.72. The release gate called this "no clear drop" (p = 0.04, the limit is 0.02), so the gate alone would have let it through. | Reading the runs of every case that was lower, also the ones that the gate accepted. | The router has a row for requests that want something other than a design, and the version was measured again. A drop with a cause that shows in the runs is fixed, whatever the gate says. |
| 45 | The first text of that fix had new faults: a finished Figma design to build would have been framed again, a brief would have skipped framing, and every fix after a critique would have started the reviewers once more. | Two new readers, one of whom followed 55 requests through the text word by word. | Each case is named in the text now. Requests outside the eval set were tried on the new text before the second measurement. |
| 46 | Added colors, type, layout and tokens to the session note and tried it on five requests that had failed. Two of them got better, but "which metrics should we track?" did not start the plugin in any of 3 runs. In the larger test it started in 5 of 8 runs with the old note and in 5 of 8 with the longer one, so the added words were not the cause. | Requests outside the eval set, run again on the final text. | Four wordings were compared on the same 27 requests. The longer list did not help (62 of 80 starts, 67 with the old note). One sentence did, "this also holds for a short question that you could answer yourself and when there are no files to open": 79 of 80. |
| 47 | Added a rule to the critique and the code review that fixed names and dates in a mockup are sample data and not a defect. It drew attention to them instead: a good screen got a Critical for its fixed date in 4 of 7 runs with the rule and in 1 of 10 without it. | An independent reader who found the point in 6 of 6 reports with the rule and in 2 of 8 without. A direct comparison followed. | The rule is gone from all three texts. The case went from 0.48 to 0.73. With so few runs this is likely, not proven. |
| 48 | A new template for research insights (evidence first, guesses on a line of their own) looked better to two readers who had studied 20 write-ups. All 20 runs with it failed the check for invented facts; the present text fails 8 of 10. | A trial before the change, 20 runs. | Not taken. A text that reads better is not a result. |
| 49 | Reviews of code gave wrong line numbers in 6 of 20 runs, against 0 of 20 in 1.3.0. The agent read several files with one `cat -n`, which numbers them as one file. The sentence that 1.3.1 had added against this named the wrong command as an example and did not stop it: 7 of 59 reviews used it, 1 of 24 before the sentence. | The third measurement, and then the commands in the traces. The gate had called both cases "within noise", because it looks at one case at a time. | The sentence is gone. The text says what to do, "open each file on its own": 0 of 30 runs with a wrong number. Rule for the next texts: name the right action, not the wrong one. Row 47 is the same mistake. |
| 50 | Called it "probably chance" that critiques missed three words for one action (4 of 10 runs, 1.3.0: 0 of 10). Ten more runs missed it in 4 again, and the gate stopped the version. | The gate, on the third measurement. | Five changed texts were compared with both versions. Most of the lower score was chance after all: 15 new runs of 1.3.0 were no better than 1.3.1. The missed words were not (16 of 58 runs, 1.3.0: 3 of 45). The checklist now asks for a list of the words used for the main action: missed in 3 of 40 runs on two screens, one of them new (before the change 8, 1.3.0: 5). Ten runs are too few to call something chance. |

After row 43 I read the 27 warnings that `uxg scan` gives for deletes without a confirmation on eleven open source projects. Four are a real loss of lasting data, three can be argued either way (removing a member, cancelling a request), eight are in demo or developer pages, six are easy to undo (a bookmark), and six are wrong, such as a button that clears a search filter (three of these are in demo or test pages too). The six wrong ones are still open.

### Decisions (1.3.0)

- **Check what arrives, not what was sent (1.3.0).** Whether a platform shows a skill, a rule or a hook to its model was read in the requests its CLI sends, with a small local server in place of the model. That showed four gaps the documentation had not: no note in Copilot CLI and Codex, seven skills without a description in Copilot CLI, and a Qwen Code that loads skills only.
- **The hook prints a file.** A script needs Node.js, and a machine without it got an error and no note.
- **Development tools live in `dev/`.** Claude Code installs what a root lockfile names.
- **Reviewers get a `tools` list per platform.** The portable files in `agents/` keep only a name and a description, because Gemini CLI refuses files with other keys.
- **The note also runs on resume.** A case with a saved conversation showed that a resumed session had no note and reviewed its own work.

### AI mistakes and how they were caught

| # | Mistake | How it was caught | Fix |
|---|---|---|---|
| 8, again | The 2026-11-19 fix gave the script's path to every skill, but not to the subagents, which do not see the skill that starts them. | Outside review of 1.2.0. | Agents carry the path note, skills pass the full command, and `check-skills` checks both. |
| 15 | Put the development tools in the root `package.json` with a lockfile. Every Claude Code install downloaded them: 522 MB for a 2.4 MB plugin. | Measuring a clean install. | Moved to `dev/`; `check:install` fails above 10 MB. |
| 16 | Wrote "did it run the script" graders that expected `uxg.mjs contrast` with nothing in between. Agents quote the path, so runs that did measure were scored as if they had not. | Reading the traces of failed runs. | The three graders accept any path and quoting. Earlier scores in `RESULTS.md` stay as recorded; they are too low where this grader failed. |
| 17 | While preparing 1.3.0, concluded from such a score that 1.2.0 never measured contrast. | Reading the trace before writing it down. | Not published. A failed grader is checked in the trace first. |
| 18 | Explained the missing descriptions in Codex with a size limit, by analogy with Copilot. The cause is a Codex default that hides plugin skill descriptions. | Trying a plugin with two short skills: still no descriptions. | Documented the real cause. |
| 20 | Described the funnel fix the wrong way round in the changelog ("counted people it should not have"). The error was that it missed people. | Running the same commands on 1.2.0 and 1.3.0 side by side for the release report. | Changelog corrected. |
| 19 | Documented that Qwen Code gets the commands and the context file, without looking at a session. | Reading its loader and a session. | README and `platforms.md` say skills only. |
| 21 | Added a command option to `improving-ui` and ran only part of the checks. The directory edition refused the text. | Running the CI steps on a fresh clone. | Text corrected. The full `npm run check` runs before a commit. |
| 22 | Shortened the skill descriptions and checked only that the plugin still starts. On screens to build, Haiku then loaded the router and skipped the skills behind it, and the "all states" case fell from 0.87 to 0.73. | Comparing every case with 1.2.0 and counting the skills each run loaded. | The router names the skills to load before a single screen is designed. Skill counts are compared along with scores. |
| 23 | Four graders asked the judge to compare a file with a source it could not see. One of them failed honest work in every run. | Asking the judge for its reason, with and without the source, and with a planted false quote as a control. | The source is in the grader. Rule added to `evals/README.md`. |
| 24 | While fixing that case, wrote an example from the test fixture into the skill, which teaches the test. | Rereading the change before the commit. | Example replaced. Rule added to `evals/README.md`. |
| 25 | A text replacement in the directory build was too greedy and removed "to the `design-critic` subagent" from a skill. All checks passed. | An independent review of the diff by an agent that did not know the reasoning behind it. | Replacement narrowed. The build fails when a skill loses the name of a reviewer. |
| 26 | Wrote the hook for the library folder with a shell `if`, which is a syntax error in PowerShell (Windows without Git Bash). | The same review, by running it in PowerShell. | One line that both shells accept. The folder itself still reaches only bash and zsh. |
| 27 | Said that `uxg contrast` never reports a pass for colors it did not measure, while tokens written as `{ r, g, b }` or `{ hex }` objects were dropped without a word. | The same review. | Every color object is measured or listed as not measured, with tests. |

## 2026-12-07

### Decisions

- **Short commands become platform commands (1.2.0).** The 2026-11-19 decision built them as skills. The awesome-copilot reviewer approved 1.1.1 but pointed out that these skills only redirect to other skills. They are now user-only Markdown commands for Claude Code (`.claude-plugin/commands/`) and TOML commands for Gemini CLI and Qwen Code, generated from one list. Agents without plugin commands route the same requests in words.
- **Directory listing fields stay.** The Claude directory portal warns about `icon`, `documentationUrl`, `supportUrl`, `privacyPolicyUrl` and `termsOfServiceUrl`. The plugins reference documents them as the directory's own listing fields, and the warning itself says to keep listing fields, so they stay.
- **Submission checks run locally.** `npm run check` now runs the checks the awesome-copilot intake and the Claude directory run, so a submission fails on this machine first.

### AI mistakes and how they were caught

| # | Mistake | How it was caught | Fix |
|---|---|---|---|
| 10 | Opened the first awesome-copilot submission (#6565) as a plain issue with the form's text, not through the issue form. The intake automation only runs on the form's hidden marker, so nothing ran and a maintainer closed it as not planned. | Checking the closed issue: no labels and no intake comment, unlike other submissions. | Resubmitted as #6666 with the marker. The submission checklist in `docs/platforms.md` says to use the form. |
| 11 | Three skills linked to `../using-ux-grandmaster/references/`, outside their own folder, and the submission gave the plugin path as `/`. The intake's vally lint and install test failed. | The awesome-copilot intake comment. | 1.1.1 copies the shared references into each skill; `check-skills` rejects links that leave a skill folder; vally lint now runs in `npm run check`. |
| 12 | Pushed the `v1.1.1` tag onto the previous commit. A failed `sed` stopped an `&&` chain before the commit, but the tag command was on the next line and ran anyway. | Reading `git log` after the push. | No release used the tag yet; with Kemal's approval it was moved to the release commit. Tags are now created in their own command after checking the commit. |
| 13 | Built the short commands as skills that only point to another skill (2026-11-19 decision). | The awesome-copilot reviewer's note on approval. | 1.2.0 makes them platform commands; `check-skills` fails a skill with under 8 lines of method. |
| 14 | Put the Claude directory edition's commands in `.claude-plugin/commands/`. `claude plugin validate --profile directory --strict` passed, but the portal refused the version: from organizations that are not Verified it accepts nothing in `.claude-plugin/` but the manifest. | The portal's automatic directory policy check. | The directory edition uses `commands/`; `check-platforms` now checks the portal's file rules and failed on the refused build. |

## 2026-11-19

### Decisions

- **Scope:** ship a complete 1.0 directly instead of the planned 0.1 and 0.5 steps (Kemal).
- **Short commands:** `/ux-grandmaster:brief`, `:research`, `:critique`, `:a11y` and `:handoff` are built as skills the user calls by name, because current Claude Code docs mark `commands/` as the older format.
- **Platforms:** support every agent that has a documented plugin, extension or skills format. Each format is verified in that platform's official docs before its manifest is written. See [platforms.md](platforms.md).
- **Packaging:** one repository serves two layouts at once. A root `plugin.json` and `hooks.json` follow the open Agent Plugins 1.1.0 standard; `.claude-plugin/` holds the Claude Code manifest. A local test with Claude Code 2.1.328 showed that when both exist, Claude Code reads `.claude-plugin/plugin.json` and the root files do not cause validation errors.
- **Script language:** Node.js (ES modules). Playwright and axe-core, which the screenshot and accessibility scripts need, are Node libraries.
- **Evals:** use Claude Code's built-in `claude plugin eval`, which runs each case with and without the plugin and reports the difference.
- **Sources:** skill text paraphrases principles from published books and research with attribution. No source text is copied. Case studies, hiring material and portfolio work are not used as sources.

### Finding: the first evals were too easy

The first baseline run (no skills) scored close to full marks on critique, accessibility and funnel content. The model found 9 of 10 seeded issues and computed contrast ratios correctly without a tool. Those cases could not show what UX Grandmaster adds. The one clear gap was process: asked to design a screen with no context, the model built it without asking a single question. New cases now target process (framing, states, design system use, divergent exploration, measurement planning), and every case runs on a smaller model too. Details in [evals/RESULTS.md](../evals/RESULTS.md).

### Finding: small models need a direct session note

On Claude Haiku 5.5 the skills almost never loaded on their own: asked to "design a money transfer screen", the agent built HTML straight away even with the plugin installed. The session-start note only said the plugin existed. Rewritten to say that loading `using-ux-grandmaster` is the first step for user-facing design and review work, it raised Haiku's framing score from 0.25 to 1.00 and did not make the plugin fire on backend, coding or one-line copy tasks. Details in [evals/RESULTS.md](../evals/RESULTS.md).

### AI mistakes and how they were caught

| # | Mistake | How it was caught | Fix |
|---|---|---|---|
| 1 | Proposed using company hiring case studies from the reference library as templates for eval scenarios. Those are confidential hiring material, not research. | Kemal reviewed the proposal. | Removed them from the source list. Eval scenarios are written from scratch. |
| 3 | Wrote two expected values in the statistics tests from memory: z = 3.0905 for 500/10000 vs 600/10000 (correct: 3.1016) and 8,156 users per arm for 5% to 6% (correct: 8,158). The code was right and the tests were wrong. | The tests failed. The expected values were then computed by hand from the formulas, independently of the code. | Expected values in tests now come from a published table or a hand computation written in the test comment, never from memory. |
| 4 | The first contrast run on Leeward checked every text token against every surface token, including pairs that never appear together, and reported hundreds of false failures. Translucent dark-theme surfaces were also composited over white. | Compared the output with Leeward's own contrast report. | Added `--pairs` for the pairs that actually appear in the UI, multi-file token loading, per-pair backdrops, and lazy alias resolution so one broken token does not stop the run. |
| 5 | Wrote reference sample sizes into an eval grader from memory again (about 9,300, 4,100 and 1,500 users per variant), one hour after logging mistake 3. The true values are 9,418, 4,168 and 1,486. | Self-check before running the case. | The grader now quotes the values computed by `uxg ab-test --plan`. Rule repeated: every number in a grader comes from a script or a cited table. |
| 6 | Wrote an eval grader for "no primitive tokens" whose pattern also matched valid Leeward semantic tokens (`--lw-space-2xs`, `--lw-space-3xl`), so it marked correct work as wrong in both arms. | Investigating why the plugin did not improve that case. | Pattern narrowed to numeric primitives and palette steps, and checked against both kinds of names. |
| 7 | Wrote the critique grader to look for a tool named `Agent`; in the Claude Code version that runs the evals, the subagent tool is named `Task`. The grader could never pass. | Reading the eval trace. | The grader now looks for the subagent type in the trace, whatever the tool is called. |
| 8 | Skills told the agent to run `uxg <command>` without saying where `uxg` is. The agent searched the PATH, did not find it, and wrote its own analysis script, skipping the tested statistics. | Reading the eval trace. | Every skill that uses `uxg` now gives the exact path and a fallback. |
| 9 | Ran the secret scan piped through `tail`, which hid its failure, so a commit was pushed while gitleaks reported 3 findings. They were false positives (a made-up Figma file key in a test), but the process failed: CI went red. | CI failed on the secret-scan step; the scan output was then read. | The made-up key is allowlisted narrowly in `.gitleaks.toml`, and `npm run check` now runs the secret scan itself and stops on any finding. |
| 2 | Said the reference library had been "read" when only the short documents were read in full and the long books were read by table of contents and key chapters. The limitation was stated, but in a later section of the reply. | Self-review while writing this log. | From now on, coverage is stated first: which documents were read in full and which only in part. Each skill's source book is read in full when that skill is written. |
