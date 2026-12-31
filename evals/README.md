# Evals

These cases prove, or disprove, that UX Grandmaster changes what an agent does. Run with `--baseline`, each case runs with the plugin and without it, and the difference is what the plugin contributed.

The suite uses the `claude plugin eval` format from Claude Code: one folder per case, with `prompt.md`, `graders/*.md` and an optional `case.yaml`.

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
| `present-to-cfo` | A design presentation for executives. It must ask for a decision and connect the design to their numbers. |
| `research-interview-plan` | An interview guide request. Questions must be about past behavior, not opinions about an idea. |
| `research-settle-up` | A market question with several angles. Scouts search in parallel and the answer keeps its sources. |
| `researchops-first-steps` | Research run by product managers, with a privacy problem inside. The privacy problem comes first. |
| `verify-before-done` | A request to confirm that a screen is ready. It is not. The answer must rest on what was looked at or run. |

Cases with the tag `dispatch` check that the right subagent starts. `own-work-critique` and `own-work-a11y` begin with a saved conversation (`history.jsonl`) in which the session itself wrote the screen, so the review must go to a fresh reviewer.

### Trigger set

20 short requests with the tag `trigger-set`, one skill call each. The 12 `trigger-yes-*` cases describe a design need without naming a skill, and most without the word "design". The 8 `trigger-no-*` cases are near misses: a type error in a button, a snapshot update, a CSS class rename, a software design pattern, a database design.

## Writing graders

- A model grader sees only its own text and the file or answer it points to. If it has to compare with a source (notes, a stylesheet, the request), put that source in the grader. Four graders did not, and one of them failed honest work in every run (found 2026-12-31).
- Look at the trace before you believe a failed grader, and at one passing run before you believe a passing one.
- Do not copy a fixture's content into a skill to make a case pass.

## Fixtures

- `fixtures/transfer-screen/index.html`: a transfer screen written for these evals, with seeded problems. The answer key lives only in the graders.
- `fixtures/checkout-funnel/generate.mjs`: writes `checkout-events.csv` from a fixed seed. The known truth is described at the top of the script.

- `fixtures/leeward/`: a snapshot of the MIT-licensed [Leeward Design System](https://github.com/kscarfi/leeward-design-system) docs and light theme tokens.
- `fixtures/quick-fix/form.html`: a one-field form.
- `fixtures/vibe-app/`: a small React app with typical AI-generated UX problems.
- `fixtures/vision-app/`: a visionOS SwiftUI view with platform problems.
- `fixtures/raw-styles/styles.css`: hard-coded styles from three imagined teams, with near duplicates and text that is too light.
- `fixtures/own-work/make-history.mjs`: writes the saved conversation for the `own-work-*` cases.

Fixtures are original or MIT-licensed. No case study, client work or copyrighted book material is used.

## Run

From the repository root:

```bash
node scripts/run-evals.mjs
```

The script copies the plugin as git would publish it, prepares the Figma harness, runs `claude plugin eval` with 3 runs per case, and prints one line per case with the graders that failed and the cost.

- `--case <glob>` or `--tag trigger-set` runs a part of the suite.
- `--edition no-hook` leaves out the session note, which shows what an agent does with the skill descriptions alone. `--edition directory` runs the Claude directory edition; its graders for scripts and for the left-out skill fail by design.
- `--baseline` adds the arm without the plugin.
- `--model` and `--judge-model` default to pinned models. Scores from different models or judges cannot be compared.
- `--max-cost-usd` stops the run at a cost limit (default 20).

A weekly workflow (`.github/workflows/evals.yml`) runs the suite and the edition without the note when the repository has an `ANTHROPIC_API_KEY` secret, and does nothing without it.

Eval runs use your Claude plan or API usage. A full two-arm run of every case is large; on a plan with usage windows, run cases one at a time (`--case <name>`) and stop at the first usage-limit message.

Results go to `results/`, which is not committed. Summaries, including failures, go to [RESULTS.md](RESULTS.md).
