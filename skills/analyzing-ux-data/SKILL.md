---
name: analyzing-ux-data
description: Analyzes product and UX data with computed numbers and caveats. Use for analytics, event logs, CSV exports, survey numbers or A/B results, and for questions about drop-off, where a funnel leaks, retention, cohorts, segments or whether a test won.
license: MIT
compatibility: Works without Node.js, but the uxg checks (contrast, axe, screenshots, scans, statistics) need Node.js 20 or later.
metadata:
  author: Kemal Salih Carfi
  project: https://github.com/kscarfi/ux-grandmaster
---

# Analyzing UX data

Numbers are computed, not estimated, and every conclusion says how sure it is.

> **Running `uxg`:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs" <command>`. If `${CLAUDE_PLUGIN_ROOT}` is not filled in on your platform, the script is `../../scripts/uxg.mjs` from this skill's folder. It is not on the PATH. Below, `uxg <command>` is short for this.

## 1. Understand the data first

Look at the file before analyzing: columns, row count, date range, one row per what (event, user, session), missing values, duplicates. Write this down in two or three lines. Ask what each column means if it is not clear.

## 2. Compute with scripts

| Question | Command |
|---|---|
| Where do people drop off? | `uxg funnel events.csv --steps a,b,c --time timestamp --segment device --focus <step in question>` |
| Do people come back? | `uxg cohort activity.csv --period week` |
| Did the test win? | `uxg ab-test --control <users>,<conversions> --variant <users>,<conversions>` |
| How many users does a test need? | `uxg ab-test --plan --baseline <rate> --mde <change>` |

Answer these four questions with the command, not with a script of your own. A script may prepare the input or check something more. In the first command, `--focus` picks the step that gets intervals by segment. They are for the move into that step: when people leave after step b, name the step after b. Leave it out when the question names no step: then it is the step with the lowest rate.

For a test that was planned with an uneven split, add `--split <control share>` to the third command. If a file has dates such as 05/01/2026, ask which part is the day and pass `--date-format`. Do not report a cohort cell marked "so far" as a retention rate.

For anything else, write a small script and keep it with the analysis so it can be rerun. Do not compute in your head.

**Survey numbers.** Before the results, give the number of answers, the response rate and how people were invited: a link in the app only reaches people who still use it. Give a share with its count and a 95% interval ("62%, 31 of 50, 48% to 74%"). Show a rating question as a distribution, not only as an average. Open answers are research notes: use `synthesizing-research`.

## 3. Look for the segment

An average hides the story. Split the key step by device, platform, country, new versus returning, traffic source and app version. Report the segment that differs, with intervals, and its size. Small segments swing a lot.

## 4. Pitfall checklist

Before concluding, check each one and say what you found:

- [ ] **Tracking changes:** did an event start, stop or change during the period? For every step, not only the one in the question, count the users who have it but not the step before it (`uxg funnel` notes them). Report them: how many, which segment, from which date, and which rates they make wrong. Call it a tracking gap unless that earlier step is optional or lies before the first date in the file. When only one segment has them, or they start on one date, it is a gap. Look for sudden jumps on one date too.
- [ ] **Simpson's paradox:** does the effect reverse or vanish when split by another column?
- [ ] **Survivorship:** are you only seeing users who got far enough to be logged?
- [ ] **Sample ratio mismatch:** in a test, is the split what was planned? (`uxg ab-test` checks it.)
- [ ] **Novelty and seasonality:** does the effect fade over time, or match a calendar pattern?
- [ ] **Multiple comparisons:** many segments or metrics tested at once will produce some false winners.
- [ ] **Correlation is not cause:** the data shows where and for whom, rarely why.

## 5. Report

- **Answer first:** one or two sentences that answer the question.
- **Evidence:** the key numbers with intervals and counts, from the script output.
- **Caveats:** what the pitfall checklist found.
- **What it does not show:** usually the why.
- **Next step:** how to learn the why (usability test, session replays, error logs, a survey), or the experiment to run.

Mark interpretation as interpretation. Log important conclusions with `uxg decision add --evidence-type data`.
