---
name: uxg-accessibility
description: Audits a design against WCAG 2.2 AA with contrast and target sizes measured from the layers, a result for each criterion and an honest list of what was not tested. Use when the user asks if a design is accessible, or asks for a contrast, WCAG or a11y check.
---

# Audit accessibility

The user gets an audit against WCAG 2.2 AA: contrast and target sizes measured from the layers, one result for each of the 55 level A and AA criteria, what developers must be told, and what only the built product can show. WCAG 2.2 AA is the floor, not the goal. This skill never says that a design meets, passes or conforms to WCAG.

## When to use

- The user asks "is this accessible?" or wants a WCAG, a11y or contrast check of screens or a component.
- Before handoff, and after colors, variables, forms or components changed.
- Not for: a general design critique (`/uxg-critique` if you have it) or the health of a design system library (`/uxg-system-audit` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **Measured, or "Not tested".** Every Pass and every Fail is backed by a measurement or an observation someone can repeat. Never mark a criterion as passing because nothing was found when it was not checked, or because a tool found nothing. Tools catch only part of the issues.
2. **No softening, no overclaiming.** An AA failure is a failure. Never write that a design meets, passes or conforms to WCAG: conformance covers every criterion, on whole pages and complete processes, and an audit of a design tests only a part. People repeat that sentence in contracts.
3. **A design shows only a part.** Only group 1 can get Pass or Fail from a design. Names, roles, keyboard use, focus order and announcements are "Not tested" plus a requirement for developers. A focus variant in the library proves nothing about the built product.
4. **Gate.** Any AA failure on a core flow is a Critical issue: fix it, then measure again. Report the before and after numbers. The audit itself changes nothing: offer the fixes afterwards (see "Fixing on request").

## Steps

1. **Name the target and the context.** One exception to "Working in Figma", rule 1: when nothing is selected or named and you made or changed a design in this conversation, audit the last one and say which. Take the users and the core flow from the user's message, a `UX Brief` frame, the page and file names or the comments. Do not ask: state what you assumed, as in "390 px wide: a phone at 1x. Checkout is a core flow."
2. **Plan the reads** for steps 3 to 5 before you start. Besides text, fills and sizes, you need:
   - The variants of each interactive component in use, as whole `Property=Value` pairs: `Focus=False` is not a focus state. Compare a state with the default variant that has the same other values.
   - The other frames of the flow, prototype links and overlays: error states, the step after a payment or a deletion, repeated navigation and help.
3. **Measure contrast** as "Measuring contrast" says: every text pair (1.4.3; a text with several colors has several pairs) and every non-text pair (1.4.11), with variable aliases followed to the final value. A raw color does not change with the mode: measure it against the background of each mode. For a mode that is not drawn, say "computed from the variables, not seen". Report a repeated pair once, with the number of layers that use it.
4. **Measure targets** as "Target size" says. Find them by component instance, prototype link and what the screenshot shows as a control, not by layer name alone. Report the drawn size, the nearest target and the gap.
5. **Give each of the 55 criteria one result**, group by group. Then write the verdict and the report.

## Target size

Measure the box people tap: the outer layer of the control with its padding, not the icon or label inside.

- **A target under 24 by 24 px** (the width or the height is under 24 px) fails WCAG 2.2, 2.5.8 Target Size (Minimum), unless an exception holds. Spacing: center a circle 24 px wide on each target that is under 24 by 24 px; no circle crosses another target or another circle. Equivalent: another control on the same screen does the same and meets this rule. Inline: the target is in a sentence, or the line height of the text around it limits its size. The browser or the system sets the size and the design does not change it. The size is essential, or required by law.
- **A target of 24 by 24 px or more, and under the platform's number,** is a finding against the platform guideline, never a WCAG failure. List it as a recommendation, outside the four results. Apple: a hit region of at least 44 by 44 pt (60 by 60 pt in visionOS). Android: touch targets of at least 48 by 48 dp. Both checked on 2026-11-20: give the number with that date, and cite a platform page only if you read it.

## The 55 criteria in a design

In the report, write every criterion with its number and its WCAG name.

### Group 1: judge in the design (16)

Results: Pass, Fail or Does not apply. Not tested when the state, the frame or the second screen a criterion needs is not drawn.

| Criterion | What must be true |
|---|---|
| 1.4.3 Contrast (Minimum) | Every text pair reaches what its size and weight need (step 3) |
| 1.4.11 Non-text Contrast | 3:1 against the color next to it for icons that carry meaning, for the border or fill that shows a control and its state (field border, check mark, switch thumb, selected tab) and for a drawn focus indicator. One clear boundary is enough: the fill or the border |
| 2.5.8 Target Size (Minimum) | Every target has the size, or an exception, of "Target size" |
| 1.4.1 Use of Color | Errors, status, required fields, selected items, chart series and links in text are not signaled by color alone: there is an icon, text, an underline or a shape |
| 3.3.2 Labels or Instructions | Every input has a visible label. A placeholder alone fails |
| 2.4.4 Link Purpose (In Context) | Each link says where it goes, by itself or with its sentence, list item or table cell. "Read more" with nothing around it fails |
| 2.4.6 Headings and Labels | Headings describe their section, labels their control |
| 1.3.3 Sensory Characteristics | Instructions do not rely on shape or place alone |
| 1.4.5 Images of Text | No text is part of a picture (seen in the screenshot, with no text layer), except in a logo |
| 3.3.1 Error Identification, 3.3.3 Error Suggestion | A drawn error names the field, says what is wrong and how to fix it |
| 3.3.4 Error Prevention (Legal, Financial, Data) | A payment, a contract or a deletion can be reversed, checked or confirmed before it counts. No confirm, review or undo step drawn: Not tested, with the risk named. When the frames show the whole process and it has none: Fail |
| 3.2.3 Consistent Navigation, 3.2.4 Consistent Identification, 3.2.6 Consistent Help | Across two or more screens: the same order of navigation, the same names for the same function, help in the same place |
| 3.3.7 Redundant Entry | In one process, people are not asked twice for the same data |

### Group 2: specify for developers (13)

The result is Not tested, or Does not apply when the frames have nothing of the kind. Look first whether the file already says it, in annotations, component descriptions or a spec frame, when you can read them. A proposal in an earlier audit report does not count. Write "specified" with the text, or "not specified" with your proposal, marked as a proposal.

| Criterion | Tell developers |
|---|---|
| 1.1.1 Non-text Content | Each image, icon or chart that informs: an alternative that says the same thing. A decorative one: an empty alternative. "Image", "chart" or a file name is not an alternative |
| 4.1.2 Name, Role, Value, 2.5.3 Label in Name | Each icon-only control: a name that says what it does. Each custom control: its role and states. When a control has visible text, its name contains that text |
| 1.3.1 Info and Relationships | What looks like a heading, list or table is marked up as one, and each label belongs to its input. One h1 and no skipped levels are good practice, not a success criterion: report them as recommendations, never as a Fail |
| 1.3.2 Meaningful Sequence, 2.4.3 Focus Order | The reading and focus order, as numbers on the screen. The layer order is not that order |
| 2.1.1 Keyboard, 2.1.2 No Keyboard Trap | Everything works with a keyboard. For each custom control and overlay: the keys, how it closes, where the focus goes next. The focus can always leave again. A dialog that closes with Escape is not a trap |
| 2.4.7 Focus Visible | Write "focus style drawn" or "focus style not drawn". Not drawn: every control needs a visible focus indicator with 3:1 against the colors next to it |
| 1.3.5 Identify Input Purpose | Fields about the user (name, email, phone, address, birthday, card): the matching `autocomplete` value |
| 4.1.3 Status Messages | A message that appears without moving the focus (an error, "Saved", "3 results") is announced, for example with `role="status"` or `role="alert"` |
| 2.4.2 Page Titled, 3.1.1 Language of Page | A title that names the screen, and its language |

### Group 3: only the built product can show (26)

The result is Not tested, with what the test needs. Does not apply only when the frames make it plain: no audio or video, no login, one language. Note the risks you see in the design. A risk is not a result.

| The test needs | Criteria | Note from the design |
|---|---|---|
| A keyboard and a pointer | 2.1.4 Character Key Shortcuts, 2.4.1 Bypass Blocks, 2.4.11 Focus Not Obscured (Minimum), 3.2.1 On Focus, 3.2.2 On Input, 1.4.13 Content on Hover or Focus | A way past repeated blocks. No surprise change on focus or input. Sticky bars and overlays that could hide a focused control. Tooltips and popovers: they can be closed without moving the pointer or the focus, stay when the pointer moves onto them, and do not vanish by themselves |
| Zoom, bigger text, other widths | 1.4.4 Resize Text, 1.4.10 Reflow, 1.4.12 Text Spacing, 1.3.4 Orientation | Nothing is cut off or overlaps at 200% text size, or with line height 1.5, paragraph spacing 2, letter spacing 0.12 and word spacing 0.16 times the font size. No sideways scrolling at a width of 320 px. Risk: text with a fixed height or truncation, frames with a fixed height that clip |
| Time, motion and gestures | 2.2.1 Timing Adjustable, 2.2.2 Pause, Stop, Hide, 2.3.1 Three Flashes or Below Threshold, 2.5.1 Pointer Gestures, 2.5.2 Pointer Cancellation, 2.5.4 Motion Actuation, 2.5.7 Dragging Movements | Nothing flashes more than three times a second. Moving content can be paused. Dragging has a single-pointer alternative. Respecting reduced-motion settings (2.3.3) is AAA but expected |
| Audio or video | 1.2.1 Audio-only and Video-only (Prerecorded), 1.2.2 Captions (Prerecorded), 1.2.3 Audio Description or Media Alternative (Prerecorded), 1.2.4 Captions (Live), 1.2.5 Audio Description (Prerecorded), 1.4.2 Audio Control | None drawn: Does not apply |
| A login | 3.3.8 Accessible Authentication (Minimum) | Login does not require a memory or puzzle test |
| The whole site | 2.4.5 Multiple Ways | More than one way to a page, except a step or the result of a process |
| The markup | 3.1.2 Language of Parts | Parts in another language are marked |

## Results and verdict

Four results, no others: **Pass**, **Fail**, **Not tested**, **Does not apply**.

- One criterion gets one result. Fail when anything fails it. Pass only when everything it covers was checked and nothing fails. When a part could not be checked and nothing fails: Not tested, with what passed and what is left.
- Does not apply: the frames have nothing the criterion is about (no input, no link, no media).
- The four counts add up to 55.

The verdict is one line, one of these three:

- **Does not meet WCAG 2.2 AA:** at least one A or AA criterion fails. Name the criteria.
- **No AA failure found in what was tested:** nothing failed. Say in the same line how many of the 55 A and AA criteria were tested or do not apply, and what is left.
- **Not determined:** key checks could not run. In a design the key checks are the measured ones: contrast and target size.

When the ratios were computed by hand (see "Measuring contrast"), the verdict line ends with: "Ratios computed by hand, not machine-checked."

{{shared:measuring-contrast}}

## Output

In Figma Design the result is one report frame, `UX Accessibility - <target name>`, 960 px wide. The line under its title also gives what you assumed in step 1 and how the ratios were computed. Its tables have the four columns of this audit: **Criterion, Result, Evidence, Fix**.

- **Result** is one of the four results. On a core flow, write `Fail, Critical`.
- **Evidence** names the layer, its frame, the value, what is needed and the mode, with the mark (measured), (seen) or (assumed).
- **Fix** says what to change, and to what: a variable or style of the file that reaches the ratio when there is one, otherwise the nearest value that does, with its ratio.

The report, in this order:

1. The verdict line, then the counts of the four results.
2. **Failures.** One numbered row for each failing pair, target or element, first what blocks the main task.
3. **Passed.** One row for each criterion, with what was checked as Evidence and no Fix. Then one line "Does not apply" with the criteria and the reason.
4. **Specify for developers.** One row for each item of group 2: what the file says as Evidence, the requirement or your proposal as Fix.
5. **Not tested.** One row for each line of group 3, each criterion of group 1 you could not judge and each pair you could not measure: the reason and the risk as Evidence, what the test needs as Fix. Close with "Not tested here: screen reader output, real devices, zoom to 400%, user testing with disabled people", and say who should test it: someone with a keyboard and a screen reader on the build, and disabled people in a usability test.
6. **Recommendations**, if any, labeled as recommendations: targets under the platform's number, heading levels.

The chat reply: the verdict line, the counts, what you assumed in step 1, how the ratios were computed, the three most important failures with their numbers, how many items developers must be told, the name of the report frame, and the offer to fix the failures the user names (see "Fixing on request"). Only when no criterion fails, you may end with: "Next, if you have it: `/uxg-handoff` for the handoff spec."

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## Fixing on request

A fix is a new request, after the report. Fix only the failures the user names, on a duplicate named `<frame name> / Accessibility fixes`, as "Writing to the file" says.

- A value that lives in a variable, a style or inside a library component is a proposal for the owners of the library, not an edit: write what to change, to what, and the ratio that gives in each mode (see "Writing to the file" on what is not duplicated).
- Measure each fixed pair or target again on the duplicate, and give the number before and after in the reply. When the report is on the page, add them to it as a status line.
- You changed the design, so the check of the fix starts with the self-review sentence (see "Who made it"). It gives no new verdict line and no counts: those need a new audit of the duplicate.
- In Make, fix the named failures in the code, then measure again from the code.

## In other Figma products

**FigJam.** Do not audit a board. For screens on a board, ask the user to run this skill in the Design file, where the layers can be read.

**Slides.** Check contrast only, when you can read the fills of the layers on the slide: measure text and graphics that carry meaning on the selected slides. Count only 1.4.3 and 1.4.11 as tested, and say in one line that the other 53 criteria were not tested. Do not list them.

**Make.** Colors and target sizes come from the code; a size you cannot tell from the code is Not tested. Group 2 can now be judged where the code shows it: labels, names, roles, `autocomplete`, alternatives, heading markup, status roles, the title and the language get Pass or Fail, with the evidence "read in the code, not operated". What must be operated stays Not tested unless you operated it. A browser underlines links and shows a focus ring until a rule removes them: call one missing only when the code or a reset it loads takes it away.

## Example

Request: "/uxg-accessibility can everyone use this?" on the frame `Book a table` (390 px wide, color variables with Light and Dark modes).

Chat reply:

> **Does not meet WCAG 2.2 AA:** 2 criteria fail, 1.4.3 Contrast (Minimum) and 2.5.8 Target Size (Minimum).
>
> Of the 55 A and AA criteria: 2 Fail, 5 Pass, 11 Does not apply, 37 Not tested.
>
> Assumed: 390 px wide, a phone at 1x. Booking a table is the core flow. Contrast computed by script from the layer fills and the variable values with the WCAG formula.
>
> 1. `Hint` under the date field: #8A8A8A on #FFFFFF is 3.45:1, needs 4.5:1 (Light). Use `text/secondary`, #6B7280, 4.83:1.
> 2. `Reserve` label: #FFFFFF on `brand/primary` is 4.54:1 in Light (#2F6FED) and 2.72:1 in Dark (#5B9DFF), needs 4.5:1. Dark is computed from the variables, not seen. In Dark, a dark label such as #0B1F3A gives 6.06:1.
> 3. `Clear` icon button: drawn box 16 by 16, and `Filter` starts 2 px beside it, so the 24 px circle centered on `Clear` crosses `Filter`. Make the box 24 by 24 or more.
>
> 9 items to specify for developers, among them the name of `Clear` and the focus style, which is not drawn in the `Button` and `Field` variants or on the page.
>
> Report: `UX Accessibility - Book a table`, right of the frame. Shall I fix 1 and 3 on a duplicate? Fix 2 changes a variable in Dark mode, so it stays a proposal for the owners of the library.

## Edge cases

- **No layers, only a screenshot or an image.** Contrast and target size are "Not tested: the layers could not be read". The verdict is "Not determined" unless something you saw fails. A flattened screen is not a failure of 1.4.5: it says nothing about how the product draws its text.
- **The target is a component or a component set.** Measure every variant. Say whether a focus state is drawn, against the default variant. Criteria that need a screen are Not tested.
- **The variants or variable values of a library could not be read.** Say so, do not write "not drawn", and mark those modes Not tested.
- **The user names a whole page or file.** Say how many frames you would read, and ask before you start.
- **More than 8 frames.** They are done in batches, as "Working in Figma" says for a skill that works frame by frame. Each batch gets its own report, with its own verdict line and counts.
- **An earlier audit of this target is on the page.** Measure everything again. For each pair or target that failed in the latest one, give the number of that report as "before" and your new one as "after".
- **A question about one pair or one control.** Measure it and answer in chat, with the number and what is needed. Give no verdict line and no counts: one check is not an audit.

## What this skill does not do

- It writes no statement of conformance: see rule 2.
- It does not test the built product: no automated checker, keyboard, screen reader, zoom or real devices.
- It cannot bring in an independent auditor. An audit of your own work says so at the top (see "Who made it").
- It does not replace testing with disabled people. An audit by an AI agent is a heuristic, not user research.
- It does not audit level AAA or compute APCA.

{{shared:footer}}
