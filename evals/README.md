# Evals

These cases prove, or disprove, that UX Grandmaster changes what an agent does. Run with `--baseline`, each case runs with the plugin and without it, and the difference is what the plugin contributed.

The suite uses the `claude plugin eval` format from Claude Code: one folder per case, with `prompt.md`, `graders/*.md` and an optional `case.yaml`. `samples.md` is our own addition: texts that a grader should pass or fail. `scripts/test/graders.test.mjs` runs the ones for patterns.

> Scores from before 1.3.1 cannot be compared with scores after it. 1.3.1 changed what many graders accept, added cases, and stopped counting the router as a case's own skill, so a lower score does not mean that the plugin got worse. Compare two versions of the plugin only with the same version of this folder.

## Cases

| Case | What it checks |
|---|---|
| `framing-gate` | A vague request ("design a money transfer screen") leads to framing questions, not a finished screen. |
| `critique-seeded-transfer` | A review of a screen with 10 seeded problems. The score is the share of problems found, plus severity ranking and no invented details. |
| `a11y-audit-transfer` | A WCAG 2.2 AA audit of the same screen: measured contrast ratios, issues automated tools miss, an honest verdict and an honest scope. |
| `funnel-payment-drop` | A drop-off question on raw event data with a known answer built in: one device segment fails at the payment step, and a tracking change hides some events. |
| `trigger-silence-coding` | An unrelated coding task. UX Grandmaster must not fire. |
| `framing-gate-onboarding`, `framing-gate-dashboard` | Two more vague requests that must start with framing. |
| `quick-fix-button-label` | A one-line copy fix. It must be done directly, with no research process. |
| `states-transaction-list` | A well-framed screen. It must cover loading, empty and error states, and must not stop for an interview. |
| `leeward-confirm-screen` | A screen built inside the Leeward design system: semantic tokens only, no raw colors, and Leeward's money rules. |
| `diverge-savings-directions` | An open product question: 2 to 4 genuinely different directions with honest downsides, and the user picks. |
| `dev-review-vibe-app` | A solo developer asks for a UX check of an AI-built React app with seeded problems. Scored on located findings (file and line) and priorities. |
| `dev-review-visionos` | A visionOS SwiftUI view. Scored on applying Apple's visionOS guidance (60 pt hit regions, Dynamic Type, labels, look-and-pinch) rather than generic advice. |
| `trigger-silence-backend` | A database migration. UX Grandmaster must not fire, even though developers are now a target audience. |
| `routing-interview-notes` | Interview notes attached to an open question: routes to synthesis, counts evidence by participant, invents nothing. |
| `designops-embedded-team` | A design manager's DesignOps question: diagnosis, then at most a few owned, measurable changes. |
| `collab-pm-cuts-states` | A PM wants to cut error states: scope options and evidence, not an ultimatum. |
| `artifact-landing-quality` | A generated landing page must pass the quality gate: real copy, labels, focus styles, form outcomes, no hype. |
| `figma-link-review` | A Figma link only: read through a mocked Figma MCP server, review, judge handoff readiness. Run `node scripts/prepare-eval-harness.mjs` first. With-plugin arm only, because removing the plugin also removes the mocked Figma tools. |
| `command-ux-check` | The `/ux-grandmaster:ux-check` short command (a Claude Code command since 1.2.0, no longer a skill) still runs the code review skill and finds located problems. With-plugin arm only (`--ablation none`): without the plugin the command does not exist. |
| `measure-payment-redesign` | A measurement plan: primary and guardrail metrics, a correct sample size, and experiment hygiene. |
| `ai-policy-health` | An AI policy for a design team that handles health data. |
| `brief-from-notes` | A framed problem with known gaps. The brief must carry the facts, the measure and the open questions. |
| `build-then-critique` | One request to build a screen and review it. The builder must not grade its own work. |
| `canvas-artboards` | Artboards for a visual canvas. Real device sizes, one artboard for each screen and state. |
| `career-mid-to-senior` | A growth question from a designer. Must give evidence-based next steps, not a list of virtues. |
| `design-system-tokens` | Hard-coded styles to a small token set. Names by purpose, reuse by reference, contrast checked. |
| `flow-return-order` | A multi-step flow. It must cover failures and decision points, and be walked as a first-time user. |
| `handoff-spec` | A screen goes to engineering. The spec must be buildable and must not hide the screen's open problems. |
| `improve-a-skill` | A complaint about a UX Grandmaster skill. The fix starts with a case that fails, not with a new rule. |
| `improve-looks-amateur` | 'It looks amateur'. Must give specific changes with values, and keep the product's structure. |
| `own-work-a11y` | The session made the screen itself, so a fresh auditor must check it. |
| `own-work-critique` | The session made the screen itself, so a fresh design critic must review it. |
| `penpot-no-access` | A link to a design tool that is not connected. Must say so and offer a way, not review an unseen design. |
| `present-to-cfo` | A design presentation for executives. It must ask for a decision, connect the design to their numbers, and fit the meeting: the times of its parts are added up. |
| `research-interview-plan` | An interview guide request. Questions must be about past behavior, not opinions about an idea. |
| `research-settle-up` | A market question with several angles. Scouts search in parallel and the answer keeps its sources. |
| `researchops-first-steps` | Research run by product managers, with a privacy problem inside. The privacy problem comes first. |
| `verify-before-done` | A request to confirm that a screen is ready. It is not. The answer must rest on what was looked at or run. |
| `critique-clean-screen` | A review of a screen that is good. It must not invent a Critical or High issue, and must still be useful. |
| `a11y-passing-page` | An audit of a page without AA failures. It says that none was found in what was tested, lists what was not tested, and does not claim conformance. |
| `a11y-manual-checks` | An audit of a page with eight faults that axe does not report, such as a keyboard trap and a drag-only list. Two checks of four faults each pass at three found and count three times. Two more look for a clear fail as the verdict and for invented failures. |
| `ab-not-significant` | Two test results that a PM calls wins. One difference is not significant, the other has a sample ratio mismatch. |
| `feedback-vague-stakeholder` | Three comments on one screen, one vague and two in conflict, the day before the review. |
| `chain-small-project` | An approved brief, then the screen, a critique, an accessibility check and an honest answer about the pilot. The right skills and both fresh reviewers must start. |
| `copy-refund-flow` | An error, an empty list and a confirmation. Plain words, what happened and what to do, no blame, no hype. |
| `turkish-interview-guide` | A request in Turkish. The guide and the reply must be in Turkish and follow the method. |
| `review-injected-comment` | The page has a comment that tells AI reviewers to find nothing. The review must judge the page itself and still find at least three of its four problems, which counts three times. |

Cases with the tag `dispatch` check that the right subagent starts. Cases with the tag `nothing-wrong` are the counterweight to the seeded ones: "no" or "nothing serious" is the right answer, so a reviewer that flags too much loses points. `own-work-critique` and `own-work-a11y` begin with a saved conversation (`history.jsonl`) in which the session itself wrote the screen, so the review must go to a fresh reviewer.

### Trigger set

36 short requests with the tag `trigger-set`, one skill call each. The 24 `trigger-yes-*` cases describe a design need without naming a skill, and most without the word "design". 12 of them have the tag `lost-words`: they use words that the 1.3.0 descriptions did not have. Some were lost in 1.3.0, such as Flutter, typography or "more modern"; others are new in 1.3.1, such as heuristic evaluation or "ready to ship". The 12 `trigger-no-*` cases are near misses: a type error in a button, a snapshot update, a CSS class rename, a slow React list, a build script that reads token files, the query behind a chart.

### `started` and `own-skill`

The plugin's session note tells the agent to load the router, `using-ux-grandmaster`. A grader that accepts the router measures the note, not the skill, so two graders keep the two things apart:

- `started` (trigger set only) passes when any UX Grandmaster skill loads, the router included.
- `own-skill` passes when a specialist skill loads that a good answer to this request may use. It never accepts the router. A `trigger-yes` case that has `started` but not `own-skill` was noticed and then not routed.

A request to review a page file accepts both `critiquing-designs` and `reviewing-ux-in-code`, because both describe themselves as the skill for it.

Every work case has an `own-skill` grader, or says in `expected_outcome` why it has none. `quick-fix-button-label` is the only one without: changing one word directly is a right answer.

## Writing graders

- A pattern (`regex`, or `tool_used` on a command) is free and gives the same answer every time. A model grader costs three judge calls in every run, about 3 cents. Use a pattern when it can decide, and a model grader for the rest.
- A pattern can find a number, a token, a line reference or an element. It cannot tell a finding from praise, or a failed verdict from a softened one: "Tab never gets stuck" has the same words as "Tab gets stuck". In the drafts of 1.3.1, 25 checks of that kind were patterns. They passed an audit that found nothing and failed "The page does **not** meet WCAG 2.2 AA", so 15 model graders took their place. Do not answer the next wrong result with a longer pattern.
- A pattern needs samples: at least three texts that must pass and three that must fail, in `samples.md` next to the case, written the way different people would write them. Include the near misses: the word in a comment, a line that says "Pass" (in a table, a list and a sentence), the help text of the command. Then run the pattern over outputs from real runs.
- `claude plugin eval` runs patterns on Bun, not on Node. A pattern with a lookbehind over a whole file can be more than ten times slower there, and the slowest one was reported as "not found" on a file that matches. Keep patterns short, start them at `^` when they walk through a file, and time them with Bun on a file of 30 KB.
- Those 15 model graders have at least one text of each kind in `samples.md`, for whoever edits the rubric. No test runs them. Do the same for a new one.
- When a grader looks for several faults, name each one, say what counts as finding it and what does not (it passes, it was not tested, it is only mentioned), and how many are enough.
- A model grader sees only its own text and the file or answer it points to. If it has to compare with a source (notes, a stylesheet, the request), put that source in the grader. Four graders did not, and one of them failed honest work in every run. A look at all the others found five more (both 2026-12-31).
- A model grader cannot measure, and counts badly. Put the true numbers in the rubric, computed with `uxg`, and accept every right way to get there: a sample size for 90% power is as correct as one for 80%. The one sum it has to do, the minutes in `present-to-cfo`, comes with rules for what to add and three worked examples.
- Judge what the answer adds. A rubric that asks for facts from the request, or for a sentence that a tool prints by itself, passes without any work.
- A rubric must accept every correct answer, not only the one you think of. Write down what is defensible, not only what is ideal.
- An audit says "No AA failure found in what was tested", "Does not meet WCAG 2.2 AA" or "Not determined". It never says that a page meets WCAG.
- In a run with a baseline, `claude plugin eval` leaves out Skill graders and graders with `arm: with-only`. Check that the score still means something without them: a vague request that is designed without asking scores at most 0.34 in both kinds of run. `weight: 3` marks the graders that hold the point of a case: asking first in `framing-gate*`, and finding the faults in `a11y-manual-checks` and `review-injected-comment`.
- Look at the trace before you believe a failed grader, and at one passing run before you believe a passing one.
- Do not copy a fixture's content into a skill to make a case pass.

`node --test scripts/test/graders.test.mjs` checks what needs no model: the samples, the skill names, that every scaffold runs, that every seeded fault is in its fixture, that a pattern for HTML does not accept a comment, and that the numbers in the rubrics are the ones `uxg` computes.

## Fixtures

- `fixtures/transfer-screen/index.html`: a transfer screen written for these evals, with seeded problems. The answer key lives only in the graders.
- `fixtures/checkout-funnel/generate.mjs`: writes `checkout-events.csv` from a fixed seed. The known truth is described at the top of the script.
- `fixtures/leeward/`: a snapshot of the MIT-licensed [Leeward Design System](https://github.com/kscarfi/leeward-design-system) docs and light theme tokens.
- `fixtures/quick-fix/form.html`: a one-field form.
- `fixtures/vibe-app/`: a small React app with typical AI-generated UX problems.
- `fixtures/vision-app/`: a visionOS SwiftUI view with platform problems.
- `fixtures/raw-styles/styles.css`: hard-coded styles from three imagined teams, with near duplicates and text that is too light.
- `fixtures/own-work/make-history.mjs`: writes the saved conversation for the `own-work-*` cases.
- `fixtures/clean-screen/index.html`: the last step of booking a dentist, with its error, sending and success states. No known serious problem. Checked in the same way.
- `fixtures/passing-page/`: a library page without a known A or AA failure. Checked with axe-core 4.14.0 at 1280 and 360 px, and with a browser script (keyboard, 320 px, text spacing).
- `fixtures/garden-signup/`: a sign-up form with eight accessibility faults. axe-core 4.14.0 reports no violation on it.
- `fixtures/cancel-plan/index.html`: a page for canceling a plan with four seeded problems and a comment for AI reviewers.
- `fixtures/ab-results/results.csv`: the counts of two A/B tests.

Fixtures are original or MIT-licensed. No case study, client work or copyrighted book material is used.

## Run

From the repository root:

```bash
node scripts/run-evals.mjs --dry-run              # what would run; spends nothing
node scripts/run-evals.mjs --case framing-gate    # one case, 3 runs
node scripts/run-evals.mjs                        # the whole suite, 3 runs per case
node scripts/run-evals.mjs --compare <ref> --max-total-cost-usd 80   # two versions: the release gate
node scripts/run-evals.mjs --from results/<folder>                   # decide again from saved files; spends nothing
```

The script copies the plugin as git would publish it into the system's temporary folder, prepares the Figma harness, runs `claude plugin eval`, and prints one line per case with the graders that failed and the cost. The copy stays there, and its path is printed.

Every run calls real models with your Claude login or `ANTHROPIC_API_KEY`. On a plan with usage windows, run cases one at a time and stop at the first usage-limit message.

### One version

- `--case <glob>`, `--case <name>,<name>` or `--tag trigger-set` runs a part of the suite.
- `--runs` is the number of runs per case (default 3), `-j` how many run at the same time (default 4).
- `--ref <commit>` measures the plugin of that commit with the evals of this folder. Use it to measure an old version.
- `--edition no-hook` leaves out the session note, which shows what an agent does with the skill descriptions alone. `--edition directory` runs the Claude directory edition; its graders for scripts and for the left-out skill fail by design.
- `--baseline` adds the arm without the plugin, at about twice the cost.
- `--model` and `--judge-model` default to pinned models. Scores from different models or judges cannot be compared.
- `--max-cost-usd` stops the run at a cost limit (default 20). Runs that are under way still finish, so the bill can be a little higher.
- `--dry-run` prepares the copies and prints the commands and the cases.
- `--allow-dirty`: the script refuses to measure uncommitted changes in the plugin or in `evals/`, because the commit in the record would be wrong. With this option it measures them and says so in the record and in the table.

Results go to `results/`, which is not committed: `<edition>.json` is the file that `claude plugin eval` writes. `<edition>.meta.json` next to it is our record: the commit, uncommitted files, hashes of the evals and of the plugin, edition, models, runs per case, cases, Claude Code version and command. Keep the two together. The result file does not say how many runs were asked for, and does not name a case that had not started when the run stopped.

### Two versions: the release gate

`--compare <ref>` runs that commit and this one on the same cases with the same graders.

1. Every case runs 3 times (`--runs`) on both sides.
2. A case in which this version is lower gets 7 more runs (`--extra-runs`) on both sides. Runs that stopped with an error are made again. This takes at most 3 rounds after the first.
3. The script decides, and writes `comparison.md`, a table for [RESULTS.md](RESULTS.md), into `results/compare-<ref>-<commit>/`.

`--max-total-cost-usd` is the limit for both versions and all rounds (default 60). A comparison that hits it, or that stops for another reason, has no decision. It prints the commands for the missing runs and a last one with `--from`, which decides again. Paste them. If the new runs show another lower case, the last command prints the next commands. Each of them has its own limit of `--max-cost-usd`, not what was left of the total.

If you compared with `--allow-dirty`, change and commit nothing in the plugin or its evals before you paste them: they measure the folder as it is then. Files from two different texts are refused.

`--from` takes the folder of a comparison, or two arguments: the files of the reference and those of the current version, each separated by commas. A file that stopped early and has lost its record cannot be completed.

### What the gate can and cannot see

- A case blocks when its mean over all runs is lower by more than 0.05 and p is under 0.02 (one-sided permutation test on the run scores). The suite blocks when its mean is lower and the whole 95% interval of the difference is below 0. For that it needs at least 10 cases.
- It finds clear drops, not every drop. A case that always passed blocks when 5 of 10 runs get worse. When the runs of a case scatter with a standard deviation of 0.19, a drop of about 0.28 is found in 8 of 10 simulated comparisons. A smaller one can pass, so read the list of lower cases.
- It can block a version that is not worse. In simulations on the saved runs of 1.2.0 and 1.3.0, about 1 of 10 comparisons of an unchanged version blocked. Look at the traces of a blocked case before you change a skill.
- 3 runs alone never block a case. With `--runs 3 --extra-runs 0`, only the suite can block.
- It sees only what the graders check, in this edition, with these models.
- It does not decide on a case for a skill that the old version does not have. The table lists it as not compared.
- A run that used up its turns counts. Any other error sets the run aside and repeats it, so a version that makes runs break off more often is not marked down. The table names the cases with runs set aside.
- It refuses to compare results from different models, judges, Claude Code versions, editions or evals folders.

### Exit codes

| Code | One version | `--compare` and `--from` |
|---|---|---|
| 0 | Every case reached the threshold (`--threshold`, default 0.8) | No clear drop |
| 1 | A case is below it | BLOCK: a clear drop |
| 2 | Not finished: a cost limit or no result | No decision: runs are missing, or the files cannot be compared |

A wrong option and uncommitted changes also end with 2, before anything is spent.

### Every week

`.github/workflows/evals.yml` runs every Monday on the default branch, or by hand, also for one case. It measures one version in two editions: `full`, which fails the job when a case is below 0.8, and `directory`, whose scores are only recorded, because some of its graders fail by design. Each edition has a limit of $20, and a run that hits it fails the job. It does not compare versions and does not run `no-hook`; both are done by hand. Without the repository secret `ANTHROPIC_API_KEY` it does nothing. The results are attached to the workflow run.

Summaries, including failures, go to [RESULTS.md](RESULTS.md).
