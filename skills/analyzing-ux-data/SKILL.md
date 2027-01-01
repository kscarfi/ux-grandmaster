---
name: analyzing-ux-data
description: Analyzes product and UX data with computed numbers and caveats. Use for analytics, event logs, CSV exports, survey numbers or A/B results, and for questions about drop-off, where a funnel leaks, retention, cohorts, segments or whether a test won.
license: MIT
metadata:
  author: Kemal Salih Carfi
---

# Analyzing UX data

Numbers are computed, not estimated, and every conclusion says how sure it is.

> **Measuring:** this edition has no helper scripts. Measure with a tool you have (a short script you write, a browser or design tool check) and say how each number was produced. Never state a number you did not measure.

## 1. Understand the data first

Look at the file before analyzing: columns, row count, date range, one row per what (event, user, session), missing values, duplicates. Write this down in two or three lines. Ask what each column means if it is not clear.

## 2. Compute, do not estimate

| Question | What to compute |
|---|---|
| Where do people drop off? | A funnel by step, over time, split by segment |
| Do people come back? | A weekly retention cohort |
| Did the test win? | A two-proportion test on users and conversions per group, after a sample ratio check |
| How many users does a test need? | A sample size calculation from the baseline rate and the smallest change worth detecting |

Give the rates and intervals by segment for the move the question is about: when people leave after step b, that is the move from b to the next step. When no step is named, use the move with the lowest rate.

If a file has dates such as 05/01/2026, first ask whether the day or the month comes first. Do not report a period that is not over yet as a retention rate.

For anything else, write a small script and keep it with the analysis so it can be rerun. Do not compute in your head.

**Survey numbers.** Before the results, give the number of answers, the response rate and how people were invited: a link in the app only reaches people who still use it. Give a share with its count and a 95% interval ("62%, 31 of 50, 48% to 74%"). Show a rating question as a distribution, not only as an average. Open answers are research notes: use `synthesizing-research`.

## 3. Look for the segment

An average hides the story. Split the key step by device, platform, country, new versus returning, traffic source and app version. Report the segment that differs, with intervals, and its size. Small segments swing a lot.

## 4. Pitfall checklist

Before concluding, check each one and say what you found:

- [ ] **Tracking changes:** did an event start, stop or change during the period? For every step, not only the one in the question, count the users who have it but not the step before it. Report them: how many, which segment, from which date, and which rates they make wrong. Call it a tracking gap unless that earlier step is optional or lies before the first date in the file. When only one segment has them, or they start on one date, it is a gap. Look for sudden jumps on one date too.
- [ ] **Simpson's paradox:** does the effect reverse or vanish when split by another column?
- [ ] **Survivorship:** are you only seeing users who got far enough to be logged?
- [ ] **Sample ratio mismatch:** in a test, is the split what was planned?
- [ ] **Novelty and seasonality:** does the effect fade over time, or match a calendar pattern?
- [ ] **Multiple comparisons:** many segments or metrics tested at once will produce some false winners.
- [ ] **Correlation is not cause:** the data shows where and for whom, rarely why.

## 5. Report

- **Answer first:** one or two sentences that answer the question.
- **Evidence:** the key numbers with intervals and counts, from the calculation you ran.
- **Caveats:** what the pitfall checklist found.
- **What it does not show:** usually the why.
- **Next step:** how to learn the why (usability test, session replays, error logs, a survey), or the experiment to run.

Mark interpretation as interpretation. Log important conclusions in the decision log.
