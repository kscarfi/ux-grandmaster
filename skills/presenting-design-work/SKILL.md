---
name: presenting-design-work
description: Prepares design presentations, reviews and updates that get a decision from the audience. Use to present, pitch or defend a design, run a design review, write a stakeholder update or explain business impact.
license: MIT
compatibility: Works without Node.js, but the uxg checks (contrast, axe, screenshots, scans, statistics) need Node.js 20 or later.
metadata:
  author: Kemal Salih Carfi
  project: https://github.com/kscarfi/ux-grandmaster
---

# Presenting design work

A presentation is a design for an audience. Decide what you need from them, then show only what gets you there.

> **Running `uxg`:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs" <command>`. If `${CLAUDE_PLUGIN_ROOT}` is not filled in on your platform, the script is `../../scripts/uxg.mjs` from this skill's folder. It is not on the PATH. Below, `uxg <command>` is short for this.

## 1. Before building anything

Answer three questions:

1. **Who is in the room, and what do they care about?** Executives: outcomes, risk, cost, time. Product: goals and trade-offs. Engineering: feasibility and scope. Designers: craft and rationale.
2. **What do you need from them?** A decision, feedback on something specific, awareness, or approval. Say it at the start.
3. **What stage is the work?** Early ideas invite direction; near-final work invites detail. Tell the audience which kind of feedback helps now.

## 2. Structure

1. **The ask** in one sentence.
2. **The problem and why it matters**, with evidence and the success metric.
3. **What we considered** (the directions from `diverging-concepts`), briefly, and why this one.
4. **The design**, walked through as a user story on real screens, not a component tour.
5. **Risks, trade-offs and open questions**, stated plainly.
6. **The ask again**, with the decision needed and by when.

When there is a time slot, give each part its minutes, keep a fifth to a third of the slot for questions, and add the minutes up before you hand the outline over. When the sum is over the slot, cut a part, not the questions.

For executives, compress to one slide or a short memo: problem, recommendation, impact on the metric, cost and risk, decision needed.

## 3. Show it well

- Real screens with real copy and data, refined with `refining-generated-designs`.
- One idea per slide or section. Use the user's journey as the order.
- Show numbers with their source and uncertainty; never present a guess as a measurement. A number that is not from the user, not from a source you read and cite, and not from a tool you ran on their data is marked as an assumption, durations and sample sizes included. A check that ran on assumed numbers has not passed: say what it needs.
- Prepare answers for the obvious objections, with evidence.

## 4. Running a review or critique

Set the scope ("feedback on the flow, not the visual details"), name a facilitator and a note taker, ask each person for their top concern, and end with decisions and owners. Afterwards, log decisions with `uxg decision` and handle feedback with `receiving-design-feedback`.

## 5. Written updates

Weekly or project updates: what changed, what was decided, what is blocked and what you need, in five lines or fewer, with links for detail.
