---
name: uxg-metrics
description: Plans how to measure a design change with metrics and guardrails, events tied to the frames of the flow, a sample size and a decision rule, and reads the counts that come back. Use when the user asks how to measure a design, wants metrics, events or an A/B test, or brings test or funnel numbers.
---

# Plan how to measure a design

A design is a hypothesis until the numbers say otherwise. Decide how you will judge it before it ships, so the result cannot be argued into a success afterwards. The user gets a measurement plan beside the flow and, when the counts come back, a readout with caveats. This skill never invents a baseline, a traffic number, a result or a statistic.

## When to use

- The user selects a flow, or its before and after versions, and asks how to know whether a change works, or for metrics, tracking events or an A/B test plan.
- The user brings test or funnel counts back and asks what they show or whether the test won.
- Not for: planning interviews or usability tests (`/uxg-research-plan` if you have it), or judging the design itself (`/uxg-critique` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

## Rules

1. **Never state a number you did not measure.** A sample size, an interval or a test result comes from a calculation that ran in a tool (a short script you write counts), from this skill's table, or from one of its check values when the inputs are exactly the same. Never from your head. Plain arithmetic is fine when you show the working. Say how each number was produced: "from the user", "from <frame, file or comment>", "computed with <tool>", "from the table, nearest row", "check value" or "(assumed)".
2. **When none of these gives a number,** a readout shows counts and plain rates, writes "interval not computed" and "test not computed", and never says that a version is better or won.
3. **Metrics.** Define each one exactly: numerator, denominator, time window, and who is counted. "Conversion" is not a definition.
4. **Never call a version the winner** without the sample ratio check and an interval for the difference.
5. **You see a design, not the product.** Every plan says: "Not tested: whether these events exist. A design does not show tracking."

## Steps

1. **Choose the mode.** If the message or an attachment holds results (users and conversions per test group, or users per funnel step), **read results**: follow "Reading results" and the "Pitfall checklist". A readout can start from the request alone: the counts are the target, so ask for no selection. Otherwise **plan**: steps 2 to 4. Today's rate and daily traffic are inputs for a plan, not results.
2. **Gather what only the team knows:** the change under test, the baseline rate and what it counts, the daily traffic, the smallest change worth detecting. Look in the message, the attached files, a frame or section named `UX Brief …` or with "brief" in its name, and the open comments. The one exception to rule 6 of Working in Figma: never assume a number that the team must give, and do not stop to ask for it. Write "Not given", put the question under "To confirm" and go on.
3. **Read the flow,** then write the hypothesis in one sentence: the change, by frame and layer; the primary metric and the direction you expect; the reason, marked (assumed) unless the user or the brief gave it.
4. **Go through the sections** from Metrics to Rules for the test, then write the plan as "Output" says.

## Reading the flow

- **Funnel steps:** the target frames in flow order: from the user, else from the prototype links (`get_interaction_context`, when you have it), else from frame names and position. Say which.
- **The change under test:** the layers the user's words point to, and their frames. With before and after frames: the layers that differ. An original and its version, selected together, are the before and the after: one exception to Reading a design, do not ask which one to take. With several versions, ask which one is the after. If you cannot find the change, ask which layer it is.
- **Actions:** the controls that move people forward or back, found by component, prototype link and the screenshot, not by layer name alone.

## Metrics

| Kind | What it is | Example for a payment step |
|---|---|---|
| **Primary** | The one number the change is meant to move, tied to the brief's success metric. | Share of users who reach the payment step and complete payment. |
| **Guardrails** | Numbers that must not get worse. | Payment errors, refunds, support contacts, time to pay, average order value. |
| **Diagnostics** | Numbers that explain why the primary moved. | Field errors per field, back taps, retries. |

- **One primary:** the metric the user's baseline belongs to, or the brief's. Restate it as an exact definition and mark each assumed part (assumed).
- **Guardrails:** what the change could make worse. Look at the error states, the amounts of money and the help links on the frames.
- **Diagnostics:** the fields, the back and retry controls, the changed element.

## Events

List the events needed, with names and properties, as in this example row.

| Event | When it fires | Where | Properties | Counts for |
|---|---|---|---|---|
| `payment_step_viewed` | The payment step renders | `Payment` | `variant`, `device`, `method_count` | Primary, denominator |

- Candidates: each screen of the flow rendering (the funnel steps), each action that moves people forward or back or uses the changed element, each error state, and success. Keep the ones that a metric counts.
- "Where" is the frame, or the frame and the control: `Payment > Pay now`. For a state that no frame shows, write "no frame shows this state".
- Properties: `variant` on every event of an A/B test, and each pre-registered segment.
- Close with the sentence of rule 5, then: "Before launch, the team checks that each event exists and fires. Note any tracking change in the same period: it can fake a result."

## Method

| Method | When | What the plan says |
|---|---|---|
| **A/B test** | Traffic allows and the change can be split. A frame cannot show that: assume it and say so. | Compute the sample size, do not guess it. State the baseline, the minimum detectable effect (absolute or relative), alpha, power and the split. |
| **Before and after** | A test is impossible. | Compare equal periods, watch for seasonality and other launches, and say that the evidence is weaker. |
| **Qualitative** | Traffic is too low. | Task success and time in moderated usability tests, with the number of participants stated. |

## Sample size and duration

Users per group for a two-sided test, alpha 0.05, power 0.8, even split, by baseline rate and smallest change to detect in points (absolute).

| Baseline | 1 point | 2 points | 3 points | 5 points |
|---|---|---|---|---|
| 5% | 8,158 | 2,213 | 1,059 | 435 |
| 10% | 14,751 | 3,841 | 1,774 | 686 |
| 20% | 25,583 | 6,510 | 2,943 | 1,094 |
| 30% | 33,275 | 8,394 | 3,763 | 1,377 |
| 40% | 37,827 | 9,493 | 4,234 | 1,534 |
| 50% | 39,240 | 9,806 | 4,356 | 1,565 |
| 60% | 37,513 | 9,336 | 4,129 | 1,471 |

- **With a calculation tool:** with p1 the baseline, p2 the target and pm their mean, n per group = (1.96 × sqrt(2 × pm × (1 − pm)) + 0.8416 × sqrt(p1 × (1 − p1) + p2 × (1 − p2)))² ÷ (p2 − p1)², rounded up. Check the tool once: 59% to 62% must give 4,168. The table comes from the exact normal quantiles, so a calculation with 1.96 and 0.8416 can differ from it by one user: for 50% and 2 points it gives 9,807, the table 9,806.
- **Without one:** take the row nearest to the baseline, name it and write "from the table, nearest row". If two rows are equally near, give both. When the baseline is not on a row, the number is approximate: say so. For a change between two columns, give both columns and say that the number lies between them.
- **Not covered:** an uneven split. Without a tool, also a baseline outside 5% to 60%, a change outside 1 to 5 points and a rate that is meant to fall. Write "Sample size not computed" and why.
- **Points, not percent:** convert a relative change first. 5% of a 59% baseline is 2.95 points.
- **The smallest change worth detecting is the team's choice.** If the user gave none, show 1, 2, 3 and 5 points and put the choice first under "To confirm".
- **Duration:** users in both groups ÷ users who enter the test per day, rounded up to whole weeks. Assume that all traffic enters the test. Each person counts once: if the user's number may count visits, say that the real duration is longer. No baseline: no sample size. No traffic number: no duration.

## Rules for the test

Put these in the plan, word for word:

- Fix the duration or stop rule before starting. Do not stop when it first looks significant.
- Check the sample ratio first, against the split you planned (not always 50/50). On a mismatch, do not read the result until assignment, logging and bot filtering are checked.
- Run whole weeks. Watch for novelty effects in the first days.
- Pre-register segments you will look at (for example device). Treat other segment findings as new hypotheses.
- Report effect size with its interval, not only a p-value.

**Decision rule:** "Ship if the primary improves and no guardrail worsens beyond X." X and the review date (the start plus the duration) are the team's: "To confirm" until they set them.

## Reading results

Numbers are computed, not estimated, and every conclusion says how sure it is.

**Find the plan** in this conversation, or on the page as a frame whose name starts with `UX Measurement plan`: its primary metric, planned split, sample size, duration and decision rule. With more than one such frame, ask which plan the test ran on: the latest number is not always the plan that was fixed before the test. With no plan, say that nothing was fixed before the test, assume a 50/50 split and apply no decision rule.

**Compare with the plan.** A control rate far from the plan's baseline suggests that other people or another event were counted: say so in the Answer, ask what was counted, go on, and apply no decision rule until the user answers. An unfinished test (the user says so, or the review date lies ahead) is an interim look: give the counts and no verdict.

**Check the data.** Rates without counts cannot be read: ask for users and conversions. Look at an attached table first: columns, row count, date range, one row per what (event, user, session), missing values, duplicates. Write this down in two or three lines, ask what an unclear column means, and count only with a tool that ran over all of it.

**A test,** in this order:

1. **Sample ratio check:** a chi-square test with one degree of freedom on the two group sizes against the planned split. It is plain arithmetic, so do it without a tool too: add (users − expected users)² ÷ expected users for the two groups, and show the working. With p below 0.001 (chi-square above about 10.83), write "Sample ratio mismatch. Do not read the result until assignment, logging and bot filtering are checked." and stop: compare no rates, name no winner.
2. **Each rate** with its count and 95% Wilson score interval.
3. **The difference** in points with its 95% interval, and the relative lift. The test is the pooled two-proportion z-test. The interval is the score interval that inverts it (Mee 1984), so it excludes 0 exactly when the test is significant.
4. With an expected count below 5, the verdict comes from Fisher's exact test and the interval is only approximate.

Check the tool once: control 10,000 users and 520 conversions, variant 10,050 and 580 must give a passing sample ratio check (p = 0.724), 5.20% (4.78% to 5.65%) and 5.77% (5.33% to 6.24%), a difference of +0.57 points (−0.06 to +1.20), a relative lift of +11.0%, z = 1.78 and p = 0.0758. A tool that fails this counts as no tool.

The verdict is "Significant at 95% confidence." or "Not significant at 95% confidence: the interval includes no change." Not significant means that the test does not show the variant is better, and does not prove that there is no effect: never give "trending" or "directionally better" as a reason to ship. Significant: apply the plan's decision rule. It needs each guardrail's own counts: without them, say that it cannot be applied yet. Close with: "Check before acting: was the stop date fixed in advance, did the test run whole weeks, and is a novelty effect possible?"

**Counts per step.** One row per step, with its frame: users, the rate from the step before and from the start, each with its count and 95% interval, as in "62%, 31 of 50, 48% to 74%". Totals cannot show that people reached the steps in order, or when: say so. A survey share is written the same way, after the number of answers, the response rate and how people were invited. Show a rating question as a distribution, not only as an average.

## Pitfall checklist

Before concluding, check each one and say what you found. Totals alone cannot answer most of them: say so, and ask for the dates and for counts by segment (device, platform, country, new versus returning, traffic source, app version).

- **Tracking changes:** did an event start, stop or change during the period? A step with more users than the step before it is a tracking gap, unless that earlier step is optional.
- **Simpson's paradox:** does the effect reverse or vanish when split by another column? With counts by segment, report the segment that differs, with intervals, and its size. Small segments swing a lot. A segment that was not pre-registered is a new hypothesis.
- **Survivorship:** are you only seeing users who got far enough to be logged?
- **Sample ratio mismatch:** in a test, is the split what was planned?
- **Novelty and seasonality:** does the effect fade over time, or match a calendar pattern?
- **Multiple comparisons:** many segments or metrics tested at once will produce some false winners.
- **Correlation is not cause:** the data shows where and for whom, rarely why.

## Output

**The plan** is a document as "Report frame" says, `UX Measurement plan - <flow>`, 960 px wide. Sections: Hypothesis. Metrics, with a column for each part of the definition. Events, labeled "Proposed". Method and assumptions. Sample size and duration, with how each number was produced. Rules for the test. Decision rule and review date. To confirm, the most important question first.

**The readout** is a second such frame, `UX Measurement results - <flow>`, with the plan's flow as its target. The one exception to Writing to the file: with no plan on the page and no frames named, the readout has no target, so give it in chat and add nothing. Its five parts:

- **Answer first:** one or two sentences that answer the question.
- **Evidence:** the key numbers with intervals and counts, from the calculation you ran, with the tool that ran it and the method of each interval.
- **Caveats:** what the pitfall checklist found.
- **What it does not show:** usually the why.
- **Next step:** how to learn the why (usability test, session replays, error logs, a survey), or the experiment to run.

In the chat reply to a readout the Answer comes first, word for word. Only the line from rule 2 of Working in Figma, when there is one, stands before it. Mark interpretation as interpretation. A conclusion the team acts on is a decision: log it as "Decisions worth keeping" in Writing to the file says, with the evidence type data.

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

**FigJam.** Take the funnel steps from the flow diagram or the screens on the board, or from the user's words, and say which. "Where" is then the name of the step.

**Slides.** A deck holds no flow to read: work from what the user describes or attaches.

**Make.** Tie each event to the component or handler in the code. Add tracking calls only when the user asks, and never say that an event fires unless you saw it fire in the preview.

## Example

Request: the user selects `Cart`, `Payment` and `Order placed` in the section `Checkout` and types `/uxg-metrics does the one-page payment step work? Today 59% of people who reach payment complete it, about 900 a day reach it`. The chat reply:

```
No calculation tool here: sample sizes are from this skill's table. Added "UX Measurement plan - Checkout" beside the flow.
Events: 5 proposed on 3 frames. Not tested: whether these events exist. A design does not show tracking.
A/B test, even split, assuming the product can split users at random. Users per group (from the table, nearest row 60%, so approximate) and duration at 900 users a day:
- 1 point: 37,513. 75,026 ÷ 900 = 83.4 days: 12 weeks.
- 2 points: 9,336. 18,672 ÷ 900 = 20.7 days: 3 weeks.
- 3 points: 4,168 (check value for 59% to 62%). 8,336 ÷ 900 = 9.3 days: 2 weeks.
- 5 points: 1,471. 2,942 ÷ 900 = 3.3 days: 1 week.
To confirm (4 open): 1. Which smallest change is worth detecting? 2. How much may each guardrail worsen? 3. When does the test start? The review date follows from it. 4. Does "900 a day" count people or visits?
Check first: the definition of the primary metric.
```

## Edge cases

- **A plan is already on the page:** read it first. Keep its metric definitions and event names unless the request changes them, and say what differs.
- **A screen is one flattened image:** take the steps and controls from the screenshot, mark them (seen) and name no layer.
- **Many frames:** frames that show states of one screen are one funnel step. Say how many frames you read and which you took as steps. When the selection holds more than one flow, ask which one to measure.
- **One screen, not a flow:** the funnel has two steps: the screen renders, its main action succeeds.
- **The metric is not a share of users** (time to pay, order value): define it, and write "Not computed: not a rate" in place of a sample size, an interval or a verdict.
- **Events on the layers, when the user asks:** start each annotation with "Proposed event:".

## What this skill does not do

- It does not see the product, its code or its analytics.
- It does not supply a baseline, traffic or results, or choose the smallest change or the guardrail limits for the team.
- It does not analyze retention cohorts, count a file without a tool, test metrics that are not rates, or size a test with an uneven split.

{{shared:footer}}
