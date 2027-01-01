---
name: measuring-design-impact
description: Plans how to measure whether a design change worked. Use to define success metrics, KPIs, guardrails, tracking events or an A/B test with a computed sample size, to validate a redesign, and at the end of a full design project.
license: MIT
metadata:
  author: Kemal Salih Carfi
---

# Measuring design impact

A design is a hypothesis until the numbers say otherwise. Decide how you will judge it before it ships, so the result cannot be argued into a success afterwards.

> **Measuring:** this edition has no helper scripts. Measure with a tool you have (a short script you write, a browser or design tool check) and say how each number was produced. Never state a number you did not measure.

## 1. Metrics

| Kind | What it is | Example for a payment step |
|---|---|---|
| **Primary** | The one number the change is meant to move, tied to the brief's success metric. | Share of users who reach the payment step and complete payment. |
| **Guardrails** | Numbers that must not get worse. | Payment errors, refunds, support contacts, time to pay, average order value. |
| **Diagnostics** | Numbers that explain why the primary moved. | Field errors per field, back taps, retries. |

Define each one exactly: numerator, denominator, time window, and who is counted. "Conversion" is not a definition.

## 2. Instrumentation

List the events needed, with names and properties, and check they exist before launch:

| Event | When it fires | Properties |
|---|---|---|
| `payment_step_viewed` | The payment step renders | `variant`, `device`, `method_count` |

Note any tracking change in the same period: it can fake a result.

## 3. Choose the method

- **A/B test** when traffic allows and the change can be split. Compute the sample size, do not guess it. For example, to detect a rise from 59% to 62% (3 points, absolute) with a two-sided test at alpha 0.05 and power 0.8, you need about 4,170 users per group.

  State the baseline, the minimum detectable effect (absolute or relative), alpha and power. For an uneven split, add the control group's share. Translate the result into duration from real daily traffic, rounded up to whole weeks.
- **Before and after** when a test is impossible. Compare equal periods, watch for seasonality and other launches, and say that the evidence is weaker.
- **Qualitative** when traffic is too low: task success and time in moderated usability tests, with the number of participants stated.

## 4. Rules for the test

- Fix the duration or stop rule before starting. Do not stop when it first looks significant.
- Check the sample ratio first, against the split you planned (not always 50/50). On a mismatch, do not read the result until assignment, logging and bot filtering are checked.
- Run whole weeks. Watch for novelty effects in the first days.
- Pre-register segments you will look at (for example device). Treat other segment findings as new hypotheses.
- Report effect size with its interval, not only a p-value.

## 5. Output

A short plan: hypothesis, metrics with definitions, events, method, sample size and duration, decision rule ("ship if the primary improves and no guardrail worsens beyond X"), and a review date. Save it in the project, for example `design/measurement-plan.md`.

To read the results later, use `analyzing-ux-data`.
