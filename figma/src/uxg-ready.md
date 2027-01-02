---
name: uxg-ready
description: Checks whether a design is ready for handoff and answers ready, not ready or cannot say yet, with each blocker and its fix. Use when the user asks if a screen or flow is finished, done, ready to ship or ready to hand to developers.
---

# Check if a design is ready for handoff

The user gets one answer first: **ready**, **not ready** or **cannot say yet**. Then the blockers, each with its place, its principle and a fix, and a short record of what was verified and how. "It should look right" is not evidence: look at every screen, measure what can be measured, then report what you saw. This skill does not change the design.

## When to use

- The user asks if a screen or a flow is finished, ready to ship or ready for developers ("can I hand this to dev tomorrow?").
- Before you call a design done, fixed or ready, also one you made.
- After fixes, to check the earlier blockers again.
- Not for: a full critique (`/uxg-critique` if you have it), the full WCAG 2.2 AA audit (`/uxg-accessibility` if you have it), or the handoff spec (`/uxg-handoff` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **Answer first.** The answer is this skill's fixed first sentence: the reply and the content of the report start with **Ready**, **Not ready** or **Cannot say yet**.
2. **Look before you say ready.** No "ready" for a screen you did not see in a screenshot.
3. **Change nothing.** When the message only asks whether it is ready, change nothing, also when you made it: say what blocks it and offer the fixes. The report frame is the only thing you add.
4. **No soft yes.** Do not report "done with a few known issues" unless the user agreed to each one.
5. **Say what this is.** Every report holds this sentence: "This is a readiness check, not a full critique or a full accessibility audit."
6. **Not ready means stop.** When it is not ready, stop after the report.

## Steps

1. **Find the job.** Say in one line who the screen is for and what they come to do. Look in the user's message, in attached files, in a frame, section or spec whose name starts with `UX Brief` or contains "brief", in the page and file names, and in the open comments. No brief: say so and check against the most likely job, marked as an assumption. A missing brief or decision log never makes someone else's design not ready.
2. **List what exists.** From the structure, list each screen with its size, and the other states and widths that exist for it: its state frames, grouped as "Reading a design" says ("A screen and its states"), variants of its components (read names such as `State=Error` as whole words), overlays and links in the prototype. Note any `UX Critique` or `UX Accessibility` result for these screens.
3. **Look at every screen**, one screenshot at a time. Nothing is cut off, overlapping or unstyled, and nothing runs past the side of the frame. Also list as findings: spacing, radii, icon styles or type sizes that follow no consistent scale, and the patterns that make a design look machine-made, unless the brief or the design system asks for them: default gradients, glass cards, emoji icons, three identical feature cards, fake device chrome, hype copy.
4. **Run the blockers pass** below. Write down every issue first and rate afterwards.
5. **Rate, decide and report.** Give each finding a severity, mark the blockers, choose the answer and report.

When you have them: `get_comments` for open comments, `get_interaction_context` for prototype links, `get_libraries` and `search_design_system` for the system, `get_variable_defs` for the variables in use, and `use_figma` for bound variables, styles and detached instances.

## The blockers pass

Run all six checks on every screen, in this order. Say how you know: each finding carries (measured), (seen) or (assumed), the marks of "Report frame".

| # | Check | The check fails when |
|---|---|---|
| 1 | **Task** | The main job cannot be done on the screens, or something it needs is missing. |
| 2 | **States** | A state that can happen here is not designed, or does not look intended. |
| 3 | **Copy** | Lorem ipsum, placeholder text or placeholder data is left behind, or a field has no visible label. |
| 4 | **System use** | A raw value, a detached instance or a hand-built look-alike is used where the system has an answer. |
| 5 | **Text contrast** | A measured pair is under what WCAG 2.2 AA needs. |
| 6 | **Target sizes** | A target is under 24 by 24 px (the width or the height is under 24 px) and no exception holds. |

**1. Task.** Walk the main job step by step, as a person who sees the screen for the first time. Can they complete it without help? On the way, check these. Each miss is a finding with a severity:

- The most important thing is seen first, and there is one primary action per view.
- "Numbers that matter (amounts, prices, fees) are easy to find and never styled down."
- A destructive or irreversible action has a confirmation, an undo or a clear summary first.
- A requirement in an open comment that the design does not meet is a finding. An open decision in a comment is a question.

**2. States.** The states of a screen are: default; loading; empty, first use; empty, no results; error; partial; success; form submission; disabled and read-only; long content; permissions; offline. For each screen, mark each state as **designed** (name the frame, variant or overlay), **missing**, or **cannot happen** (one line why). These state marks are the evidence of this check in the report.

- The minimum, where they can occur: loading, empty, error and success. Every form has "field validation messages, a submitting state, a success message that says what happens next, and an error message with a way to retry. A form that does nothing visible on submit fails this gate."
- Looks intended: a frame named `Error` is not a designed error state until it says what happened and what to do.
- Report the missing states of one screen as one finding that lists them, with the severity of the worst one.

**3. Copy.** Read every visible text layer.

- Left behind: lorem ipsum, "Feature 1", placeholder names, a component's default text ("Title", "Heading", "Button"), data that is too perfect (round numbers, every name "John Doe").
- Fields: "Every field has a visible label. Placeholder text is not a label: it disappears when typing starts." Look for a text layer outside the field that names the data. A placeholder alone fails WCAG 2.2, 3.3.2 Labels or Instructions.
- Buttons: labels describe outcomes: "Send ₺250", not "Submit". Rate a button that says "Submit", "OK" or "Continue" where a specific verb fits. It does not fail this check and does not block: list it as open.
- Also rate: several terms for one concept, a message that shows an error code alone or does not say what to do, and numbers, dates or currency not formatted for the locale.

**4. System use.** First find the system: the libraries the file uses, its variables and its styles. If there is none, the result is "Does not apply: no library, variables or styles found", with where you looked. Otherwise count, on the visible layers:

- fills, strokes and text colors with no variable (`boundVariables`) and no style (`fillStyleId`, `strokeStyleId`);
- text with no text style (`textStyleId`), when the file has text styles;
- corner radius and spacing with no variable, when the system has variables for them;
- detached instances (`detachedInfo` on a frame), and hand-built look-alikes of library components.

Report each group with its count, the layer names and the raw values. When a variable or component with the same value exists, name it as the fix, a semantic variable before a primitive one. For a raw value that equals a variable, the row says that it is a one-step fix: bind it. When none matches, the value is a one-off: name the closest one and label the fix as a proposal. Leave out images, illustrations, logos and brand art, and say that you did. A raw value inside an instance of a library component is a gap in the library: list it once as open. It does not fail this check.

**5. Text contrast.** Follow "Measuring contrast" for every visible text layer. Measure each pair of colors once and list the layers that use it. Give the font size and weight with each result: they decide between 4.5:1 and 3:1. A failing pair fails WCAG 2.2, 1.4.3 Contrast (Minimum). "Any AA failure on a core flow is a Critical issue." When nothing fails, write "No AA failure found in what was tested".

**6. Target sizes.** Find interactive elements by component, by prototype link and by what the screenshot shows, not by layer name alone. Measure the box people tap: the outer layer of the control with its padding, not the icon or label inside. For each target you report, give its size, the nearest target and the gap.

- **A target under 24 by 24 px** (the width or the height is under 24 px) fails WCAG 2.2, 2.5.8 Target Size (Minimum), unless an exception holds. Spacing: center a circle 24 px wide on each target that is under 24 by 24 px; no circle crosses another target or another circle. Equivalent: another control on the same screen does the same and meets this rule. Inline: the target is in a sentence, or the line height of the text around it limits its size. The browser or the system sets the size and the design does not change it. The size is essential, or required by law.
- **A target of 24 by 24 px or more, and under the platform's number,** is a finding against the platform guideline, never a WCAG failure. Give it a severity, and name the guideline as its principle. It does not fail this check. Apple: a hit region of at least 44 by 44 pt (60 by 60 pt in visionOS). Android: touch targets of at least 48 by 48 dp. Both checked on 2026-11-20: give the number with that date, and cite a platform page only if you read it.

## The answer

A **blocker** is a failed check of the pass, anything that step 3 found cut off, overlapping, unstyled or running past its frame, a **Critical** issue, or a **High** issue. So is a Critical or High issue or an AA failure that an earlier result from step 2 lists: look at it on the design, and it blocks unless you see that it was fixed. The one exception is a generic button label (check 3): it never blocks.

A blocker stops blocking only when it is fixed, or when the user agreed to defer that one issue: list it then under "Deferred by the user". Deferrals follow "What the user decided" in "Writing to the file". When the user defers after the report, add that status line to the report with the answer that holds now, and give both in the reply. Until the user confirms a deferral that an earlier result records, its blocker is open. A Critical issue cannot be deferred. Medium and Low issues that fail no check do not block: list them as open.

| Answer | When | What comes with it |
|---|---|---|
| **Not ready** | At least one blocker is open. One is enough, also when other checks could not run. | What blocks it, most severe first, with the fix for each. |
| **Cannot say yet** | No blocker in what you checked, but a screen was not seen in a screenshot, a check could not run, or a screen was not reached. | What is missing, and what the user must look at or give you. |
| **Ready** | You looked at every screen, every check ran or does not apply, and no blocker is open. | What was verified and how, the open Medium and Low issues, and what the user deferred. |

Single things a check could not measure, such as text over an image, and widths that have no frame go under "Not tested" and do not change the answer.

With every answer, say what was verified and how, in this shape, with the real frames and their real sizes:

> Verified the frames that exist: `<frame name>` at <width> by <height> px, <modes>, <states found>. Blockers pass: <n> Critical, <n> High, <n> Medium, <n> Low. Critique: <result name, or none found>. Accessibility audit: <result name, or none found>. Contrast computed by script from the layer fills with the WCAG formula. Target sizes read from the layers. Not tested: <what you could not check, such as other widths, other modes, keyboard and focus order, screen reader, zoom, real data>.

Write only what is true for this run: name the real source of each number and what did the arithmetic, and move a check that did not run to "Not tested".

{{shared:severity}}

{{shared:measuring-contrast}}

## Output

The report frame is named `UX Ready - <target name>` and holds, in this order:

1. The answer, with one sentence: what blocks it, what is missing, or what was verified. Under it the sentence from rule 5 and the job you checked against, marked (assumed) when you found no brief.
2. **Checks.** One row for the look at the screenshots and one per check: its name, the result and one line of evidence (for States, the state marks of each screen). The result is **Fails**, **No blocker found**, **Not tested** or **Does not apply**, the last two with the reason. A check that did not run on a screen is **Not tested** there: name the screen.
3. **Blockers.** One row per finding, most severe first. The problem gives the value, carries its mark, and names the principle: a WCAG criterion, a heuristic, a rule of the design system, a platform guideline or a rule quoted in this skill. The fix says what to change, to what.
4. **Open, does not block.** Medium and Low findings and recommendations, in the same rows. Then **Deferred by the user**, if any.
5. **Questions.** No severity.
6. **Verified and not tested.** The line from The answer, and what was not tested with the reason for each.

The chat reply is the short one of "Report frame", with the answer as the verdict. Add the sentence from rule 5, the verified line, and that nothing in the design was changed. When blockers are open, add: "To hand off anyway, tell me which of these you agree to defer. Critical ones must be fixed first." The last line may be one suggestion: "Next, if you have it: `/uxg-handoff` for the handoff spec." when it is ready, or in the same form the one command for the largest group of blockers when it is not: `/uxg-critique`, `/uxg-states`, `/uxg-copy`, `/uxg-system-check` or `/uxg-accessibility`.

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

- **FigJam and Slides.** This skill checks product screens, not boards or decks. Say so, ask the user to run it in the Design file, and stop.
- **Make.** Look at the preview in each state the app can reach. If you cannot see the preview, the answer is not ready or cannot say yet. Read the code for states, labels, copy, colors, target sizes, and raw values where the project has tokens, and name the code as the source in the verified line. For what you read and could not operate, write "read in the code, not operated".

## Example

Request, with the frame `Payment` selected: "/uxg-ready we want to hand this to the developers tomorrow".

The start of a good reply in chat:

> **Not ready.** 6 blockers: 4 Critical, 1 High, 1 Medium.
> This is a readiness check, not a full critique or a full accessibility audit.
> 1. Critical, `Fee note`. 11 px text in #B0B4BA on #FFFFFF is 2.08:1 and needs 4.5:1 (measured). WCAG 2.2, 1.4.3 Contrast (Minimum). Fix: bind the text to `color/text/default`, #1F2937.
> 2. Critical, `Fee note`. The fee is the smallest and lightest text on the screen (seen), and an open comment asks that people see it before paying. Numbers that matter are never styled down. Fix: show the fee as a line of the total, above the button.
> 3. Critical, `Card form`. Three fields have placeholder text and no visible label (measured). WCAG 2.2, 3.3.2 Labels or Instructions. Fix: add a label above each field.
>
> Also blocking: the button text is 4.46:1 and needs 4.5:1 (Critical). Only the default state is designed (High; looked on the page, in the variants and in the prototype). Two raw values that equal a variable, each a one-step fix, and a detached instance of `Button / Primary` (Medium).
>
> Open, does not block: the button says "Submit" where a specific verb fits (Medium).

Then come the verified line, the report name `UX Ready - Payment`, that nothing in the design was changed, and the sentence about deferring.

## Edge cases

- **No screenshot, or no layers** (a flattened image, a picture only). Without layers, checks 4 to 6 are "Not tested". In both cases the answer is not ready when a blocker was found, otherwise cannot say yet.
- **Part of a screen, or one component.** Checks 1 and 2 need the whole screen: mark them "Not tested" and say that a ready answer needs the screen.
- **The user names a whole page or file.** Say how many frames you would read, and ask before you start.
- **A deadline** ("tomorrow"). It does not change the answer. Say what to fix first. Do not estimate how long the fixes take.
- **Checking again after fixes.** Read the blockers in the earlier `UX Ready` report, on the page or in this conversation. Look at each fix and measure it again. One exception to "Reading a design", which says that an earlier review is not proof: run the whole pass again only when a Critical issue was fixed, when you find no earlier report, or when you cannot tell what else changed, as in a new conversation unless the user says that only the fixes changed. For a check you did not run again, the verified line names the report it rests on.
- **The user asks you to fix a blocker, or to get the design ready.** Report first. A fix is then a new request: change only what the user named, on a duplicate as "Writing to the file" says, check that blocker again there, and say which blockers are still open on it.
- **More than 8 frames.** They are done in batches, as "Working in Figma" says for a skill that works frame by frame. Each batch gets its own report. Until the last batch is done, the answer is not ready or cannot say yet. Then give one answer for all frames: in the reply and as the first sentence of the last report, which names the other reports.

## What this skill does not do

- Of WCAG it checks only text contrast, target size and visible labels. It never says that a design passes, meets or conforms to WCAG.
- It does not test what a frame cannot show (see "Reading a design").
- Of the platform guidelines it checks only the target size (`/uxg-platform` if you have it). It does not write the handoff spec.
- It does not fix what it finds. A fix is a new request for what the user names.
- It does not read or set the "Ready for dev" status in Figma. In Make it does not read console errors.
- It is not a test with users. The task walk is a reviewer's prediction, not user evidence.

{{shared:footer}}
