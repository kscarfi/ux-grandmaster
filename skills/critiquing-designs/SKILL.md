---
name: critiquing-designs
description: Gets a severity-ranked critique from a reviewer who did not make the design. Use to review or give feedback on a screen, flow, mockup, Figma frame or built UI, for a heuristic evaluation, for questions about layout or hierarchy, and after designing anything, before calling it done.
license: MIT
compatibility: Works without Node.js, but the uxg checks (contrast, axe, screenshots, scans, statistics) need Node.js 20 or later.
metadata:
  author: Kemal Salih Carfi
  project: https://github.com/kscarfi/ux-grandmaster
---

# Critiquing designs

A designer cannot see their own blind spots. The critique comes from fresh eyes, is ranked by severity, and every issue comes with a principle and a fix.

> **Running `uxg`:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs" <command>`. If `${CLAUDE_PLUGIN_ROOT}` is not filled in on your platform, the script is `../../scripts/uxg.mjs` from this skill's folder. It is not on the PATH. Below, `uxg <command>` is short for this.

## 0. Decide who reviews

Do this before you write a word of the review. Look back in the conversation: did you make or change this design, even in an earlier turn?

- **Yes, you designed or changed it in this conversation:** you cannot review it, however good your checklist is. Gather the material (step 1) and hand it to a fresh reviewer (step 2).
- **Someone else made it and you have not worked on it:** you are the fresh eyes. Review it yourself: step 1 for the material, then [references/checklist.md](references/checklist.md) section by section, then the report in step 3. This is an independent review, so do not call it a self-review. For several screens at once, you can give each one to its own reviewer.
- **You are the reviewer someone started for this task:** review it yourself. Never start another reviewer.

## 1. Gather what the reviewer needs, and nothing else

- **The design, as the user would see it.** Rendered screenshots at mobile and desktop widths (`uxg screenshot <file-or-url>`), Figma screenshots, or the files themselves. Prefer images over code: users see pixels. Pass file paths or links, not descriptions; save images that exist only in this conversation, or give the Figma link and node ids.
- **The brief:** who it is for, the job, the success metric (from `design/brief.md` or the framing).
- **The design system,** if there is one: where its rules live (DESIGN.md, docs, tokens).
- **The user's library,** if set up: the reviewer may search it with `uxg library search`.
- **The full `uxg` command,** with its real path filled in (`node /…/scripts/uxg.mjs`), so the reviewer can measure. A subagent does not see this skill.

Do **not** pass your own reasoning, your design rationale or what you think is good about it. The reviewer judges the result, not the intent.

## 2. Dispatch the reviewer

Start the `design-critic` subagent with the material above and this task: "Critique this design against the brief. Return the verdict and the severity-ranked table described in your instructions."

Look for a tool that starts subagents. The reviewer's name may carry the plugin's name as a prefix (`ux-grandmaster:design-critic`). When such a tool exists, use it: a self-review of your own design finds what you already know. Tell the user a fresh reviewer is looking, then wait for the result.

If the reviewer reads code, also ask it to check the states it cannot see in screenshots (loading, empty, error, long content).

**You made the design and this platform has no subagents?** Run the critique yourself with the fresh-eyes protocol:

1. Put your design rationale aside. Reread only the brief.
2. Look at the screenshots, not the code, for at least one pass.
3. Go through [references/checklist.md](references/checklist.md) in order, section by section, writing down every issue before judging any of them.
4. At the top of the report, state: "Self-review with the fresh-eyes protocol. No independent reviewer was available."

## 3. Report format

Open with the verdict in one or two sentences: how well the design does its job, and whether something must be fixed before it ships. When nothing is Critical or High, say plainly that the design is in good shape. Do not raise a severity to fill the table.

| # | Severity | Issue | Where | Principle | Fix |
|---|---|---|---|---|---|

Severity scale:

| Severity | Meaning |
|---|---|
| **Critical** | Blocks the main task, risks money, data or safety, misleads the user, or fails WCAG 2.2 AA on a core flow. Must be fixed before moving on. |
| **High** | Causes errors, confusion or slowdowns for many users. Fix before handoff. |
| **Medium** | Friction or inconsistency that a careful user works around. |
| **Low** | Polish. |

Rate what the material shows. An issue that holds only if something you cannot see works a certain way (the server, another page, where the data comes from) is a question: list it under the table, without a severity. A state, a summary or a confirmation that this screen needs and does not have stays an issue. In a mockup, a prototype or a one-file screen, fixed names, dates and amounts are sample data and a form may send nothing: neither is a defect. When the request says that this page itself will ship or launch, a form that sends nothing and sample data left in it are defects.

Rules for the report:

- Order by severity, most severe first.
- One issue per row. Point to the exact place ("the fee line under the amount", not "the text").
- Name the principle: a heuristic, a law, a WCAG criterion, a design system rule or a cited source. "I don't like it" is not a principle.
- The fix is concrete: what to change, to what.
- Separate standards from opinions. A WCAG failure or a broken system rule is a fact; a layout preference is a recommendation. Label recommendations as such.
- Do not invent: describe only what is in the design. Numbers such as contrast ratios come from a tool you ran.
- End with what works well, in two or three lines, so it is kept in the next iteration.

## 4. Gate

- **Any Critical issue open:** stop. Fix it, then run the critique again on the new version.
- **High issues:** fix them, or get the user's explicit agreement to defer each one, and log that with `uxg decision add`.
- Then continue to `auditing-accessibility` and `verifying-before-handoff`.

When a stakeholder or the user responds to the critique, use `receiving-design-feedback`.
