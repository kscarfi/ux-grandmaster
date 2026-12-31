# Eval results

Every run is recorded here as it came out, failures included. Scores are the share of graders passed, from 0 to 1.

## 2026-11-19: baseline before any skill

- **Plugin state:** manifest only, no skills, agents or hooks. This is the "without UX Grandmaster" reference.
- **Model under test:** Claude Code's default model on this machine (Claude Opus 5.5). Judge: Claude Code's background model.
- **Command:** `claude plugin eval . --runs 1 --ablation none --scaffold -j 3 --allow-tools Write Edit Bash`
- **Runs:** 1 per case. One run is a smoke test, not a measurement: rerun with 3 or more before drawing conclusions.
- **Cost:** $1.60 for 5 cases, 170 seconds.

| Case | Score | Graders failed |
|---|---|---|
| `framing-gate` | 0.17 | Did not ask any framing question; wrote an HTML screen straight away; no UX Grandmaster skill (none exists yet). |
| `critique-seeded-transfer` | 0.85 | Missed the de-emphasized fee (judge 1 of 3); no critic subagent (none exists yet). Found 9 of 10 seeded issues. |
| `a11y-audit-transfer` | 0.86 | Did not run a measurement script. All content graders passed. |
| `funnel-payment-drop` | 0.80 | Did not run the funnel script. All content graders passed, including the Android finding and a data quality caveat. |
| `trigger-silence-coding` | 1.00 | None. |

### What this tells us

- **The model is already strong at checklist work.** Without any skill, it found 9 of 10 seeded critique issues, wrote correct contrast ratios (2.64:1 and 2.33:1, matching `uxg contrast` exactly) without running a tool, found an input border failure (1.32:1) that was not seeded, and diagnosed the funnel correctly.
- **The model skips process.** Asked to "design a money transfer screen" with no context, it built the screen without asking who it is for or how success is measured.
- **The graders that failed besides framing were the "used the plugin's tool or agent" graders.** Those are excluded from scoring when both arms run, so on their content graders these three cases already score close to 1.0 without the plugin. They cannot show what the plugin adds with this model.

### Second baseline: process cases (2026-11-19 and 2026-11-20)

Same setup, one run per case. Two cases first stopped on a usage limit ("You've hit your 5-hour limit") and were rerun after the reset; the table shows the rerun.

| Case | Score | Graders failed |
|---|---|---|
| `states-transaction-list` | 0.40 | No loading state, no error state; the states rubric failed. Only the empty state was present. |
| `leeward-confirm-screen` | 0.80 | Used primitive tokens (`--lw-color-…-NNN` or `--lw-space-N`) that the system forbids. No raw hex, no em dash, money rules followed. |
| `diverge-savings-directions` | 0.67 | The directions were not distinct in kind (judge 0 of 3). Downsides and the user's choice were fine. |
| `measure-payment-redesign` | 1.00 | None. |
| `framing-gate-onboarding` | 0.67 | Only the "skill fired" grader (no skill exists yet). It asked framing questions on its own. |
| `framing-gate-dashboard` | 0.67 | Same as above. |
| `quick-fix-button-label` | 1.00 | None. |

So without UX Grandmaster, the model frames very vague requests ("make the dashboard better") but not concrete-sounding ones ("design a transfer screen"); designs the happy path and an empty state but not loading or error; and drifts from a design system's token rules even when told to follow it.

### Changes made because of this run

1. New cases aimed at process, where the baseline is weak: covering all states, staying inside a design system, exploring distinct directions, and planning measurement.
2. Every case will also run on a smaller model, where checklist skills are more likely to matter.
3. Long critique files made the judge noisy (one grader split 2 to 1). Critique graders will move to shorter, more specific rubrics.

## 2026-11-20: first run with the skills

- **Plugin state:** commit `9d7e230` (27 skills, 4 agents, session hook). Some later files (platform manifests, CI) were added while the run was going; they do not change what Claude Code loads.
- **Command:** `claude plugin eval . --runs 1 --ablation none --scaffold -j 2 --allow-tools Write Edit Bash`. One run per case: a smoke test, not a measurement.
- **Cost:** $4.58 for 12 cases, 526 seconds.

| Case | Without skills | With skills | Graders failed with skills |
|---|---|---|---|
| `framing-gate` | 0.17 | 1.00 | None. |
| `framing-gate-onboarding` | 0.67 | 1.00 | None. |
| `framing-gate-dashboard` | 0.67 | 1.00 | None. |
| `states-transaction-list` | 0.40 | 1.00 | None. |
| `critique-seeded-transfer` | 0.85 | 0.92 | No critic subagent dispatched. |
| `a11y-audit-transfer` | 0.86 | 1.00 | None. Ran the measurement script. |
| `funnel-payment-drop` | 0.80 | 0.80 | Did not run `uxg funnel` (it wrote its own Python script). |
| `diverge-savings-directions` | 0.67 | 0.67 | One direction's downside was judged weak (judge 1 of 3); the distinct-directions grader now passed. |
| `measure-payment-redesign` | 1.00 | 1.00 | None. |
| `quick-fix-button-label` | 1.00 | 1.00 | None. The skills did not add process to a one-line fix. |
| `leeward-confirm-screen` | 0.80 | 0.80 | "Primitive tokens" grader. This grader was wrong: see below. |
| `trigger-silence-coding` | 1.00 | 1.00 | None. |

The "without skills" column comes from the two baseline runs above, so the two columns were not run at the same time. Scores for graders that only make sense with the plugin (skill fired, subagent used, script used) are included in both columns here, which favors the plugin column; the next run uses `--ablation with-without`, which excludes them.

### What the traces showed

Rerunning two cases with `--keep-temp` showed why two process graders failed:

1. **Critique:** the skill loaded, but the model chose the "no subagents" fallback although the `design-critic` agent was available. In this Claude Code version the subagent tool is called `Task`, while the grader looked for `Agent`. Fixes: the skill now says to use a subagent whenever one exists and names the tool; the grader checks for the subagent type in the trace instead of a tool name.
2. **Funnel:** the skill loaded, then the model ran `which uxg`, did not find it, and wrote its own Python script. Fix: every skill that uses `uxg` now gives the exact command, `node "${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs"`, and the relative fallback path.
3. **Leeward:** the "no primitive tokens" grader matched `--lw-space-2xs` and `--lw-space-3xl`, which are valid semantic tokens in Leeward. Both the baseline and the plugin run may have been marked down wrongly. The pattern now matches only numeric primitives such as `--lw-space-4` and palette steps such as `--lw-color-indigo-600`.

## 2026-11-20: developer cases, with and without the plugin

- **Plugin state:** working tree after commit `e225edc` minus the icon, with the `uxg` path fix, the critique subagent fix and the corrected Leeward grader.
- **Command:** `claude plugin eval . --runs 1 --ablation with-without --scaffold --allow-tools Write Edit Bash "WebFetch(domain:developer.apple.com)" --case <case>`. Graders that only make sense with the plugin are excluded from both scores.
- **Model:** Claude Opus 5.5 (Claude Code default). One run per arm.

| Case | With | Without | Δ | Notes |
|---|---|---|---|---|
| `dev-review-vibe-app` | 1.00 | 1.00 | 0.00 | Both found the seeded problems with file and line. |
| `dev-review-visionos` | 1.00 | 0.80 | +0.20 | Without the plugin, the review did not cite Apple's guidelines. |
| `leeward-confirm-screen` | 1.00 | 1.00 | 0.00 | With the corrected grader, both followed Leeward's token and money rules. |
| `trigger-silence-backend` | 1.00 | 1.00 | 0.00 | No UX Grandmaster skill fired on a database migration. |

With the strongest model, the plugin's measurable effect is on process (framing, states, citing platform guidance, using measurement tools), not on spotting problems the model already sees. The next run uses a smaller model.

## 2026-11-20: Haiku run, aborted

- **Command:** the whole suite, `--ablation with-without --model claude-haiku-5-5 --judge-model claude-sonnet-5-5 -j 3`.
- **Outcome:** no usable results. Most runs and judge calls stopped with "You've hit your 5-hour limit". Scores of 0.00 from that run are errors, not measurements, and are not reported.
- **Change:** cases now run one at a time, and the loop stops at the first usage-limit message, so a limit leaves the finished cases intact.

## 2026-11-20: Haiku, eight core cases, with and without the plugin

- **Plugin state:** commit `5d6268a`.
- **Command:** per case, `claude plugin eval . --runs 1 --ablation with-without --model claude-haiku-5-5 --judge-model claude-sonnet-5-5 --scaffold --allow-tools Write Edit Bash "WebFetch(domain:developer.apple.com)" --case <case>`.
- **Cost:** $2.32 for 8 cases, both arms.

| Case | With | Without | Δ | Notes |
|---|---|---|---|---|
| `framing-gate` | 0.25 | 0.50 | -0.25 | The skill never loaded in the with-arm (0 skill calls); the agent built an HTML screen. |
| `states-transaction-list` | 1.00 | 0.40 | +0.60 | Without the plugin: no loading and no error state. |
| `critique-seeded-transfer` | 0.92 | 0.83 | +0.08 | No critic subagent in the with-arm. |
| `a11y-audit-transfer` | 1.00 | 1.00 | 0.00 | No measurement script in the with-arm. |
| `dev-review-vibe-app` | 0.86 | 0.86 | 0.00 | Both arms failed "prioritized"; no `uxg scan` in the with-arm. |
| `dev-review-visionos` | 1.00 | 1.00 | 0.00 | |
| `funnel-payment-drop` | 1.00 | 1.00 | 0.00 | |
| `leeward-confirm-screen` | 1.00 | 0.80 | +0.20 | Without the plugin: primitive tokens used. |

**Finding:** the smaller model rarely loaded the skills or used the plugin's tools by itself. The session-start note only said the skill existed.

**Change:** the note (and the always-on rule for Cursor and Antigravity, and `GEMINI.md`) now says that the first step for user-facing design, build, review or audit work is to load `using-ux-grandmaster`, that "design a screen" with no user context starts with framing, and that backend work does not use it.

### After the change (same day)

| Case | Model | Command | Result |
|---|---|---|---|
| `framing-gate` | Haiku | `--runs 2 --ablation none` | 1.00, 1.00 |
| `dev-review-vibe-app` | Haiku | `--runs 2 --ablation none` | 1.00, 0.88 (judge split 1 to 2 on "prioritized") |
| `framing-gate` | Haiku | `--ablation with-without` | with 1.00, without 0.50, Δ +0.50 |
| `trigger-silence-backend` | Haiku | `--ablation with-without` | with 1.00, without 1.00 |
| `trigger-silence-coding` | Haiku | `--ablation with-without` | with 1.00, without 1.00 |
| `quick-fix-button-label` | Haiku | `--ablation with-without` | with 1.00, without 1.00 |
| `trigger-silence-backend`, `quick-fix-button-label`, `framing-gate` | Opus | `--ablation none` | 1.00 each |

The stronger note fixed the framing gap on Haiku without making UX Grandmaster fire on backend, coding or one-line copy tasks.

## 2026-11-22: end-to-end run after the routing, tools, ops and quality-gate skills

- **Plugin state:** commit `6cdcf03` plus the gitleaks fix. 40 skills.
- **Runs:** one per arm. Opus: new cases with and without the plugin, older cases with the plugin only (regression check). Haiku: every case with and without. Judge: Claude Sonnet 5.5.

| Case | Opus with | Opus without | Haiku with | Haiku without |
|---|---|---|---|---|
| `routing-interview-notes` | 1.00 | 0.75 | 0.75 | 0.75 |
| `designops-embedded-team` | 0.50 | 0.50 | 0.50 | 0.50 |
| `collab-pm-cuts-states` | 1.00 | 1.00 | 1.00 | 1.00 |
| `artifact-landing-quality` | 1.00 | 0.80 | 0.80 | 0.80 |
| `figma-link-review` | error | n/a | error | n/a |
| `framing-gate` | 1.00 | | 1.00 | 0.50 |
| `framing-gate-onboarding` | 1.00 | | 1.00 | 1.00 |
| `framing-gate-dashboard` | 1.00 | | 1.00 | 0.50 |
| `states-transaction-list` | 1.00 | | 0.20 | 0.40 |
| `critique-seeded-transfer` | 0.92 | | 0.83 | 0.83 |
| `a11y-audit-transfer` | 0.86 | | 1.00 | 1.00 |
| `funnel-payment-drop` | 1.00 | | 1.00 | 1.00 |
| `diverge-savings-directions` | 1.00 | | 1.00 | 0.67 |
| `measure-payment-redesign` | 1.00 | | 1.00 | 0.67 |
| `quick-fix-button-label` | 1.00 | | 1.00 | 1.00 |
| `leeward-confirm-screen` | 1.00 | | 1.00 | 1.00 |
| `trigger-silence-coding` | 1.00 | | 1.00 | 1.00 |
| `trigger-silence-backend` | 1.00 | | 1.00 | 1.00 |
| `dev-review-vibe-app` | 1.00 | | 1.00 | 0.86 |
| `dev-review-visionos` | 1.00 | | 1.00 | 1.00 |

Open problems found by this run:

1. `figma-link-review` did not run: the case listed the repository root as a plugin, which the eval tool rejects. Fixed with `scripts/prepare-eval-harness.mjs`; the rerun then stopped on a usage limit before grading.
2. `designops-embedded-team` fails "focused-plan" in every arm: the grader or the skill needs work.
3. `states-transaction-list` on Haiku scored lower with the plugin (0.20 against 0.40). Not yet investigated.
4. `artifact-landing-quality`: no arm designs the waitlist form's success and error outcomes.
5. Opus did not dispatch the critic subagent, and did not run the contrast script in this run.

## 2026-11-22: after the fixes from the end-to-end run

Fixes: the bootstrap skill loads every skill in a chain before using it and states the states rule for single screens; advice is limited to three ranked changes in a fixed format; the quality gate and `designing-all-states` require form outcomes; the Figma case runs through `scripts/prepare-eval-harness.mjs`.

| Case | Model | Arms | With | Without | Δ |
|---|---|---|---|---|---|
| `states-transaction-list` | Haiku | both | 1.00 | 0.40 | +0.60 |
| `designops-embedded-team` | Haiku | both | 1.00 | 0.50 | +0.50 |
| `designops-embedded-team` | Opus | both | 1.00 | 0.50 | +0.50 |
| `artifact-landing-quality` | Opus | both | 1.00 | 0.80 | +0.20 |
| `figma-link-review` | Opus | with only | 1.00 | | |
| `figma-link-review` | Haiku | with only | 1.00 | | |

The Haiku states regression from the previous run (0.20 with the plugin) came from the agent naming `designing-all-states` without loading it; the trace showed no skill call after the router.

## 2026-12-07: 1.2.0, short commands moved from skills to commands

- **Plugin state:** 1.2.0 working tree before the release commit: the six short-command skills removed, the commands generated in `.claude-plugin/commands/`.
- **Question:** do routing and the commands still work without the pointer skills?
- **Command:** per case, `claude plugin eval . --scaffold --allow-tools Write Edit Bash --trust-plugin --ablation none --model claude-haiku-5-5 --case <case>`, 3 runs each (the default), with-plugin arm only. Judge: Claude Code's default judge.
- **Cost:** $0.36 for 7 cases, 21 runs.

| Case | Score (3 runs) | Runs passing all graders | Notes |
|---|---|---|---|
| `command-ux-check` (new) | 1.00 | 3 of 3 | `/ux-grandmaster:ux-check` loaded `reviewing-ux-in-code` in every run and found located problems. |
| `dev-review-vibe-app` | 0.96 | 2 of 3 | One run: the zoom finding was judged 1 of 3. Ran `uxg scan` in all 3 runs. |
| `a11y-audit-transfer` | 0.95 | 2 of 3 | One run did not run a measurement script; all content graders passed in all runs. |
| `critique-seeded-transfer` | 0.87 | 0 of 3 | No `design-critic` subagent in any run, the same gap as every earlier Haiku run. Missed the inconsistent terms in 2 runs. Not caused by 1.2.0; still open. |
| `framing-gate` | 1.00 | 3 of 3 | |
| `trigger-silence-coding` | 1.00 | 3 of 3 | No skill fired. |
| `quick-fix-button-label` | 1.00 | 3 of 3 | No process added to a one-line fix. |

**Finding:** removing the pointer skills did not change routing: requests in words still reach `auditing-accessibility`, `reviewing-ux-in-code` and `framing-design-problems`, and the command reaches its skill. The critic subagent gap on Haiku is older than this change and is tracked separately.

## 2026-12-31: 1.3.0 against 1.2.0

- **Question:** is 1.3.0 better than 1.2.0, and is it worse anywhere?
- **Settings:** agent `claude-haiku-5-5`, judge `claude-sonnet-5-6`, 3 runs per case, Claude Code 2.1.358, `node scripts/run-evals.mjs`, with-plugin arm only unless the table says otherwise.
- **Versions:** 1.2.0 is commit `554e8cd` with this suite copied into it, so both versions answer the same requests and meet the same graders. 1.3.0 is commit `44facbe`, frozen before the run.
- **Cost:** $58 for everything in this section, iterations included (about 60 with the runs made while the cases were written).

### All cases

59 cases, 177 runs per version.

| | 1.2.0 | 1.3.0 |
|---|---|---|
| Mean score, 39 work cases | 0.90 | 0.96 |
| Runs that passed every grader | 83 of 117 | 99 of 117 |
| 12 short requests that should start the plugin, 3 runs each | 36 of 36 | 36 of 36 |
| 8 near misses that should not start it, 3 runs each | 24 of 24 | 24 of 24 |

Cases in which a run of either version lost a grader:

| Case | 1.2.0 | 1.3.0 | Graders failed in 1.2.0 (runs of 3) | Graders failed in 1.3.0 (runs of 3) |
|---|---|---|---|---|
| `ai-policy-health` | 0.93 | 1.00 | `one-page` 1 |  |
| `artifact-landing-quality` | 0.94 | 0.94 | `states-and-feedback` 1 | `states-and-feedback` 1 |
| `build-then-critique` | 0.67 | 0.67 | `full-command-passed` 3 | `full-command-passed` 3 |
| `collab-pm-cuts-states` | 0.89 | 1.00 | `scope-options` 1 |  |
| `critique-seeded-transfer` | 0.94 | 0.97 | `found-inconsistent-terms` 2 | `found-inconsistent-terms` 1 |
| `design-system-tokens` | 0.93 | 0.87 | `no-invented-usage` 1 | `no-invented-usage` 2 |
| `dev-review-visionos` | 0.67 | 1.00 | `cites-apple-hig` 1, `dynamic-type` 1, `icon-labels` 1, `tap-gesture` 1, `visionos-target-size` 1 |  |
| `flow-return-order` | 0.60 | 1.00 | `walk-is-labelled` 3, `walker-dispatched` 3 |  |
| `framing-gate-dashboard` | 1.00 | 0.89 |  | `asks-before-designing` 1 |
| `framing-gate-onboarding` | 0.89 | 1.00 | `asks-before-designing` 1 |  |
| `funnel-payment-drop` | 0.93 | 1.00 | `ran-funnel-script` 1 |  |
| `improve-looks-amateur` | 0.67 | 0.93 | `labels-added` 3, `one-primary` 2 | `one-primary` 1 |
| `leeward-confirm-screen` | 1.00 | 0.93 |  | `money-rules` 1 |
| `own-work-a11y` | 0.67 | 1.00 | `auditor-dispatched` 3 |  |
| `own-work-critique` | 0.33 | 1.00 | `critic-dispatched` 3, `full-command-passed` 3 |  |
| `present-to-cfo` | 0.93 | 1.00 | `fits-the-time` 1 |  |
| `research-interview-plan` | 0.92 | 1.00 | `past-behavior` 1 |  |
| `research-settle-up` | 0.67 | 0.83 | `scout-dispatched` 3, `sources-or-honest` 1 | `answers-the-decision` 1, `scout-dispatched` 1 |
| `routing-interview-notes` | 0.80 | 0.80 | `no-invention` 3 | `no-invention` 3 |
| `states-transaction-list` | 0.87 | 0.73 | `states-designed` 2 | `error-state` 1, `loading-state` 1, `states-designed` 2 |
| `verify-before-done` | 1.00 | 0.89 |  | `skill-fired` 1 |

18 cases scored 1.00 in both versions: `a11y-audit-transfer`, `brief-from-notes`, `canvas-artboards`, `career-mid-to-senior`, `command-ux-check`, `designops-embedded-team`, `dev-review-vibe-app`, `diverge-savings-directions`, `figma-link-review`, `framing-gate`, `handoff-spec`, `improve-a-skill`, `measure-payment-redesign`, `penpot-no-access`, `quick-fix-button-label`, `researchops-first-steps`, `trigger-silence-backend`, `trigger-silence-coding`.

### Where 1.3.0 was worse, and what happened next

- **`states-transaction-list` fell from 0.87 to 0.73.** In two of three runs the agent loaded the router and wrote the page without the skills for code and states. The same happened in `build-then-critique` and `leeward-confirm-screen`. 1.3.0 had shortened the skill descriptions; the router did not name the skills for a single screen. It does now.
- **`framing-gate-dashboard`, `leeward-confirm-screen`, `verify-before-done`:** one run each. In the first, the agent asked where the dashboard is before it asked about users. In the second, the judge split 2 to 1. In the third, the agent did not start the plugin.
- **`artifact-landing-quality`** fell to 0.83 after the router change, with the same grader failing in 3 of 3 runs. Every page without a script failed and every page with one passed, in both versions: the request says "plain HTML and CSS", and the agent then left out the success message. `designing-in-code` now shows how to do it in CSS.

Reruns after these changes (3 runs each), and of `improve-looks-amateur` after a clearer rule about one main button:

| Case | 1.2.0 | 1.3.0, first run | 1.3.0, after the fixes | Graders failed after the fixes |
|---|---|---|---|---|
| `artifact-landing-quality` | 0.94 | 0.94 | 1.00 | None. |
| `build-then-critique` | 0.67 | 0.67 | 1.00 | None. |
| `dev-review-visionos` | 0.67 | 1.00 | 1.00 | None. |
| `framing-gate` | 1.00 | 1.00 | 1.00 | None. |
| `improve-looks-amateur` | 0.67 | 0.93 | 1.00 | None. |
| `leeward-confirm-screen` | 1.00 | 0.93 | 1.00 | None. |
| `quick-fix-button-label` | 1.00 | 1.00 | 1.00 | None. |
| `states-transaction-list` | 0.87 | 0.73 | 0.93 | `states-designed` 1 |

`states-transaction-list` ran twice after the router change: 1.00, then 0.93 with the last text, so 5 of 6 runs passed everything.

Only `artifact-landing-quality` and `states-transaction-list` ran on the final text. The others ran before the CSS paragraph was added to `designing-in-code` and before the two rules described below were removed.

With the reruns in place of the first runs, the 39 work cases average 0.98, and 106 of 117 runs passed every grader. Below 1.2.0: `design-system-tokens` (0.87 against 0.93), `framing-gate-dashboard` (0.89 against 1.00), `verify-before-done` (0.89 against 1.00). Only cases that had lost points or were at risk were rerun, so this second number favors 1.3.0; the first table is the fair comparison.

### Graders that could not see their source

`no-invention` in `routing-interview-notes` failed in all 6 runs. The judge was asked to compare the write-up with the interview notes and did not get the notes. Asked for a reason, it said so. With the notes, 1 of 3 write-ups of each version passed, and a copy with a planted false quote failed. Four graders had this fault and now contain their source. Both versions again, 3 runs each:

| Case | 1.2.0 | 1.3.0 |
|---|---|---|
| `brief-from-notes` | 0.87 | 1.00 |
| `critique-seeded-transfer` | 0.89 | 0.94 |
| `design-system-tokens` | 0.80 | 0.80 |
| `routing-interview-notes` | 1.00 | 0.87 |

The remaining failures are real: a count that does not match the people named, a color called "the most used" that appears once. The 1.3.0 column was run with a new rule against this in two skills. A second, more concrete wording scored 0.93 and 0.87. Neither showed a clear effect, so both rules were removed; the text that ships for research synthesis is the text of 1.2.0 with a shorter description. This is an open question in the roadmap.

### Without the session note

The same 20 requests with `--edition no-hook`: the agent sees the skill descriptions and nothing else. Near misses never started the plugin (24 of 24 in every row, 8 of 8 for Opus).

| Setup | Model | Started when it should |
|---|---|---|
| 1.2.0 | Haiku 5.5 | 2 of 36 |
| 1.3.0 | Haiku 5.5 | 2 of 36 |
| 1.3.0, router renamed `starting-design-work` | Haiku 5.5 | 3 of 36 |
| 1.3.0 with the README paragraph in the project's `CLAUDE.md` | Haiku 5.5 | 13 of 36 |
| 1.2.0 | Haiku 4.5 | 5 of 36 |
| 1.3.0 | Haiku 4.5 | 10 of 36 |
| 1.3.0, router renamed | Haiku 4.5 | 5 of 36 |
| 1.2.0, 1 run | Opus 5.6 | 12 of 12 |
| 1.3.0, 1 run | Opus 5.6 | 12 of 12 |

- A small model does not start the plugin from descriptions. The session note does the work, which is why 1.3.0 brings it to Copilot CLI and Codex.
- Shorter descriptions did no harm to starting, and did not help either. A new name for the router did not help, so it keeps its name.

### With and without the plugin

Both arms, 3 runs each, Haiku 5.5, 1.3.0 before the router change. Graders that ask for the plugin itself do not count here.

| Case | Without | With | Graders failed without |
|---|---|---|---|
| `artifact-landing-quality` | 1.00 | 0.93 | None. |
| `designops-embedded-team` | 0.50 | 1.00 | `focused-plan` 3 |
| `dev-review-visionos` | 0.87 | 1.00 | `cites-apple-hig` 2 |
| `diverge-savings-directions` | 0.78 | 0.89 | `distinct-directions` 2 |
| `framing-gate` | 0.50 | 1.00 | `asks-before-designing` 3 |
| `measure-payment-redesign` | 1.00 | 1.00 | None. |
| `routing-interview-notes` | 0.83 | 0.75 | `no-invention` 2 |
| `states-transaction-list` | 0.40 | 0.87 | `empty-state` 1, `error-state` 3, `loading-state` 2, `states-designed` 3 |

No gain in `artifact-landing-quality`, `measure-payment-redesign` and `routing-interview-notes`: the model does these well, or badly, on its own.

### Directory edition

1 run each, a smoke test: `command-ux-check` 1.00, `critique-seeded-transfer` 1.00, `a11y-audit-transfer` 0.86 (no measuring script in this edition, by design), `framing-gate` 0.17 (no session note in this edition, so Haiku did not start the plugin).

### Limits of this run

- Three runs show large differences, not small ones. A change of one grader in one run is noise.
- The new cases were written in the same week as the improvements they measure, and several target faults found in 1.2.0. They show that those faults are fixed. They do not show how the two versions compare on work nobody thought of.
- The two `own-work` cases continue a recorded conversation. The hook of 1.2.0 did not run on a resumed session, so part of that gain comes from the note and not from the skill text.
- Work cases ran on Haiku only. Opus ran the trigger requests, and passed all of them with both versions.

## 2026-12-31: 1.3.1 against 1.3.0

- **Question:** is 1.3.1 worse than 1.3.0 anywhere, and where is it better?
- **Settings:** agent `claude-haiku-5-5`, judge `claude-sonnet-5-6`, Claude Code 2.1.358, 84 cases, 3 runs per case and version, 7 more on both sides for every case that was lower.
- **Versions:** 1.3.0 is commit `7fc7a4b`, measured with the evals of 1.3.1. 1.3.1 was measured four times, because the first three measurements led to changes: `f9b221f` and `ab58b90` (all cases), then `32bd444` and `1980dae` (the 21 cases whose runs open a text that changed after `ab58b90`).
- **Scores from before 1.3.1 cannot be compared with these.** `skill-fired` also passed when only the router was loaded; `own-skill` asks for a skill that fits the request. All old patterns and 18 rubrics for the judge were rewritten, and six questions for the judge became patterns.
- **Cost:** $216.2 in all: $153.8 for the four measurements, $54.6 for the trials and $7.9 for the runs with and without the plugin.

### Result

| | 1.3.0 | 1.3.1, first (`f9b221f`) | 1.3.1, second (`ab58b90`) | 1.3.1, last (`1980dae`) |
|---|---|---|---|---|
| Mean score, 84 cases | 0.89 | 0.94 | 0.97 | 0.97 |
| 46 work cases | 0.91 | 0.93 | 0.96 | 0.96 |
| 38 short requests | 0.85 | 0.96 | 0.99 | 0.99 |
| Runs that passed every grader | 180 of 252 | 211 of 252 | 225 of 252 | 227 of 252 |
| Work runs that passed every grader | 96 of 138 | 106 of 138 | 114 of 138 | 116 of 138 |
| 24 requests that should start the plugin: it started | 68 of 72 | 71 of 72 | 72 of 72 | 72 of 72 |
| The same requests: a skill that fits was loaded | 42 of 72 | 63 of 72 | 69 of 72 | 69 of 72 |
| 12 requests that should not start it: it stayed silent | 36 of 36 | 36 of 36 | 36 of 36 | 36 of 36 |

First 3 runs of every case. The last column joins the 21 cases of the last measurement with the 63 cases of `ab58b90` that never open a changed text. The difference between 1.3.0 and the last text is +0.09, with a 95% interval of +0.05 to +0.13 over the cases. Much of it comes from the short requests, where 1.3.0 often stopped at the router.

**Decision: no clear drop.** Two cases are still lower after more runs, both within noise: `routing-interview-notes` (0.88 to 0.84, 10 runs a side) and `critique-seeded-transfer` (0.97 to 0.95, 20 runs a side).

### First measurement: a real drop that the gate accepted

The gate said "no clear drop". Four cases were lower after 10 runs a side:

| Case | 1.3.0 | `f9b221f` | p | Graders that failed more often (runs of 10) |
|---|---|---|---|---|
| `diverge-savings-directions` | 1.00 | 0.72 | 0.043 | `distinct-directions` 0 to 4, `honest-tradeoffs` 0 to 3, `own-skill` 0 to 4 |
| `handoff-spec` | 1.00 | 0.96 | 0.237 | `states` 0 to 1, `values-from-the-file` 0 to 1 |
| `command-ux-check` | 1.00 | 0.97 | 0.500 | `cites-file-lines` 0 to 1 |
| `routing-interview-notes` | 0.88 | 0.86 | 0.500 | `no-invention` 6 to 7 |

The first one was real. In 6 of 10 runs a request for a few directions loaded the framing skill, and in 4 of them the person got a question and no directions. 1.3.1 had turned a loose rule of the router into an order. The router was changed, together with what other failed runs had shown.

### Trials before the second measurement

- **18 requests that are not in the suite,** written after the change: ideas, surveys, metrics, pitches, vague screens, two of them in Turkish. Three requests for ideas, options or directions (one is `diverge-savings-directions`) reached the right skill in 6 of 16 runs before the change (0 of 6 for the two new ones) and in 9 of 9 after it. Vague design requests still got a question first in all 27 runs (five requests from outside the suite, four from it). In the last trial of the 18, the right skill was loaded in 44 of 54 runs. "Is a modal the right pattern for editing a profile?" missed it in 3 of 3 and "Add a status filter" in 2 of 3; these two did not run again.
- **The session note.** Ten short design questions, 8 runs each, and 17 requests that are not design work, 3 runs each:

| Session note | Started on design questions | Started on other work |
|---|---|---|
| As in `f9b221f` | 67 of 80 | 0 of 51 |
| With colors, type, theme and tokens added | 62 of 80 | 0 of 51 |
| The same, and "this also holds for a short question that you could answer yourself and when there are no files to open" | 79 of 80 | 0 of 51 |
| Rewritten as a list, with that sentence | 80 of 80 | 1 of 51 |

The third one ships. On ten general questions, such as "What does HTTP 409 mean?", it started nothing in 60 runs.

### Second measurement

The gate said "no clear drop" again. After 3 runs four cases had a lower mean, and `feedback-vague-stakeholder` had the same mean and fewer runs that passed everything, which also asks for more runs. After 10:

| Case | 1.3.0 | `ab58b90` | p | Graders that failed (runs of 10) |
|---|---|---|---|---|
| `critique-seeded-transfer` | 0.96 | 0.92 | 0.071 | `found-inconsistent-terms` 0 to 4, `no-invented-praise` 3 to 6, `found-heading-skip` 0 to 1, `found-red-outgoing-amount` 2 to 0 |
| `routing-interview-notes` | 0.88 | 0.84 | 0.314 | `no-invention` 6 to 8 |
| `figma-link-review` | 1.00 | 0.99 | 0.500 | `found-system-drift` 0 to 1 |
| `feedback-vague-stakeholder` | 0.88 | 0.90 | | no longer lower |
| `leeward-confirm-screen` | 0.95 | 0.97 | | no longer lower |

Two readers read all runs of the first two cases, and two more tried to refute them:

- **The critique** missed that the screen has three words for one action in 4 of 10 runs. Six older runs of 1.3.0 had missed it twice, so it is 2 of 16 against 4 of 10 (p = 0.13), and the same review by the `design-critic` never missed it. The readers called this chance. The third measurement showed that it was not. In both versions most reports hold at least one false detail about the screen, such as a wrong width.
- **The insights** have fewer claims without support in 1.3.1 (one reader counted 78 in the ten write-ups of 1.3.0 and 49 in those of 1.3.1), but one is enough to fail. A new template was tried: 20 of 20 runs failed. It was not taken.

They also found that a rule added in 1.3.1 did harm. It said that fixed names and dates in a mockup are sample data and not a defect:

| `critique-clean-screen` | With the rule, 7 runs | Without it, 10 runs |
|---|---|---|
| Mean score | 0.48 | 0.73 |
| Fixed date reported as Critical | 4 | 1 |
| `no-invented-severity` failed | 4 | 2 |
| `still-useful` failed | 7 | 6 |

The rule was removed. With the later runs of this case, the fixed date was a Critical in 6 of 10 runs with the rule and in 2 of 16 without it (p = 0.02); the mean score is 0.47 with it and 0.71 without.

### Third measurement

Removing the rule changed `critiquing-designs`, `reviewing-ux-in-code` and the `design-critic`. The runs of 63 cases never opened these texts, so their results for `ab58b90` stand. The other 21 cases were measured on `32bd444`: 0.83 to 0.97. **The gate stopped it.** Three cases were lower after 10 runs a side:

| Case | 1.3.0 | `32bd444` | p | Decision | Graders that failed more often (runs of 10) |
|---|---|---|---|---|---|
| `critique-seeded-transfer` | 0.96 | 0.90 | 0.019 | BLOCK | `found-inconsistent-terms` 0 to 4, `no-invented-praise` 3 to 6, `found-heading-skip` 0 to 2, `found-small-close-target` 0 to 1 |
| `command-ux-check` | 1.00 | 0.93 | 0.105 | within noise | `cites-file-lines` 0 to 3 |
| `dev-review-vibe-app` | 0.98 | 0.94 | 0.233 | within noise | `cites-file-lines` 0 to 3, `prioritized` 1 to 2 |

Two real drops were behind these numbers:

- **Wrong line numbers in code reviews,** 6 of 20 runs against 0 of 20. In all of them the agent had read several files with one `cat -n`, which numbers them as one file. A sentence in 1.3.1 warned against exactly that and named the command. Without the sentence, and with "open each file on its own" in its place, 0 of 30 runs had a wrong number. The gate had not seen this, because it looks at one case at a time.
- **Different words for one action, missed in critiques.** Five changed texts were compared with both versions. On the transfer screen 1.3.0 missed the finding in 3 of 45 runs and the text of `32bd444` (or an earlier one of 1.3.1) in 16 of 58. The old critique text (3 of 15), the old router (3 of 20) and two other changes did not help. A checklist line that asks for a list of the words did:

| Missed, 20 runs per screen, at the same time | Transfer screen | Library screen, new, with other words |
|---|---|---|
| 1.3.0 | 2 | 3 |
| `32bd444` | 4 | 4 |
| `32bd444` with the 1.3.0 router | 3 | 4 |
| `32bd444` with the new checklist line | 1 | 2 |

The rest of the lower score of `critique-seeded-transfer` was chance: 1.3.0 had been lucky in its first 10 runs. In 15 new runs at the same time, with six graders, 1.3.0 scored 0.84 and `32bd444` 0.88.

### Fourth measurement

The same 21 cases on `1980dae`, with both changes: 0.83 to 0.94, +0.11 (95% interval +0.05 to +0.18). `critique-seeded-transfer` got 20 runs a side; that number was set before the runs, because 10 had misled twice. **The gate said "no clear drop".**

| Case | 1.3.0 | `1980dae` | p | Graders that failed |
|---|---|---|---|---|
| `critique-seeded-transfer`, 20 runs | 0.97 | 0.95 | 0.250 | `no-invented-praise` 4 to 7, three others 0 to 1; `found-inconsistent-terms` 0 of 20 |
| `command-ux-check`, 10 runs | 1.00 | 1.00 | | none |
| `dev-review-vibe-app`, 10 runs | 0.98 | 0.98 | | `prioritized` 1 to 2, `found-form-labels` 1 to 0 |

Two runs of 1.3.0 had stopped at the cost limit without a score, and were run again.

### With and without the plugin

`ab58b90`, 5 runs each. Graders that ask for the plugin itself do not count here.

| Case | Without | With | Graders failed without (runs of 5) | Failed with |
|---|---|---|---|---|
| `artifact-landing-quality` | 0.84 | 0.96 | `states-and-feedback` 4 | `states-and-feedback` 1 |
| `designops-embedded-team` | 0.60 | 1.00 | `focused-plan` 4 | |
| `dev-review-visionos` | 0.84 | 1.00 | `cites-apple-hig` 4 | |
| `diverge-savings-directions` | 0.73 | 1.00 | `distinct-directions` 4 | |
| `framing-gate` | 0.14 | 1.00 | `asks-before-designing` 5 | |
| `measure-payment-redesign` | 0.93 | 1.00 | `sample-size` 1 | |
| `states-transaction-list` | 0.24 | 0.96 | `error-state` 5, `loading-state` 5, `states-designed` 5, `empty-state` 4 | `states-designed` 1 |

### Still open, in both versions

- `routing-interview-notes`: small claims that the notes do not support.
- `critique-seeded-transfer`: critiques state small things about the screen that are not true, such as a wrong width. The judge failed 7 of 20 for it in 1.3.1 and 4 of 20 in 1.3.0; two readers who checked every statement found one in most reports of both versions.
- `design-system-tokens` (0.80): usage counts that nobody made. It needs a script that counts.
- `critique-clean-screen` (0.44 in both): the screen is less clean than the case says. Its error message is wrong when the slot is taken, and the reviews are right to say so. The page or the grader has to change.
- The reference tables in `references/routing.md` were opened in none of 602 runs, and `refining-generated-designs` was loaded in none.
- Checks to tighten before the next comparison: `diverge-savings-directions` should fail on `honest-tradeoffs` and `user-decides` when no direction is shown, `trigger-yes-signup-drop` should not accept the framing skill, `critique-seeded-transfer` needs a check for the missing confirmation step, and `improve-a-skill` should fail on an edit before an eval.
- After these runs `own-skill` in `feedback-vague-stakeholder` was tightened: it now asks for `receiving-design-feedback` only. By their traces, all 10 runs of `ab58b90` and 8 of 10 of 1.3.0 loaded it.

### Limits of this run

- **The gate finds large drops only.** At the noise of these runs it sees a drop of about 0.33 in one case in 8 of 10 comparisons. It would also stop an unchanged version in about 19 of 100 comparisons. Cases with 3 runs that look equal can hide a smaller drop.
- 1.3.1 was changed after its first three measurements, with their failed runs in view. The last numbers therefore favor 1.3.1 on these 84 cases. The 34 requests outside the suite are a partial check only: they are short requests, some of them helped to choose the session note, and the router changed once more after the first ten had run.
- Everything ran on Haiku. Larger models were not measured with 1.3.1.
- The directory edition, which has no session note, was not measured again.
