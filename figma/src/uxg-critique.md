---
name: uxg-critique
description: Critiques the selected screens and ranks every issue by severity, with its layer, a named principle and a concrete fix. Use when the user asks for a critique, a review, feedback or a heuristic evaluation of a screen or flow, or after a screen is designed or changed, before it is called done.
---

# Critique a design

The user gets a verdict, the issues ranked by severity, each with its layer, a named principle and a concrete fix, and what works, as a report frame next to the target and a short summary in chat. This skill does not change the design.

## When to use

- The user selects screens and asks for a critique, a review, feedback or a heuristic evaluation.
- The user asks what is wrong with a screen, its layout, hierarchy, forms or copy.
- A screen was designed or changed, by the user or by you, and is about to be called done.
- Not for: the full WCAG 2.2 AA audit (`/uxg-accessibility` if you have it), one task walked step by step through a flow (`/uxg-walkthrough` if you have it), or the answer to "is it ready for handoff?" (`/uxg-ready` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **Every issue has a place, a principle and a fix.** The exact place: "the fee line under the amount", not "the text". The principle: a heuristic, a law, a WCAG criterion, a design system rule, a platform guideline or a named source. "I don't like it" is not a principle. The fix: what to change, to what.
2. **Describe only what is there.** Do not invent elements, data or measurements. Say how you know: each issue carries (measured), (seen) or (assumed), the marks of "Report frame".
3. **Separate standards from opinions.** A WCAG failure or a broken system rule is a fact. A layout preference is a recommendation: label it as one.
4. **Cite the strongest source that applies:** evidence from this product's users, then standards (WCAG 2.2, WAI-ARIA Authoring Practices), platform guidelines, research organizations (Nielsen Norman Group, Baymard, GOV.UK), peer-reviewed research, named books, articles. With no evidence, say it is an assumption.
5. **Four severity levels, no score.** Use them also when the request names other ones. Do not soften Critical issues and do not pad the list with trivia.
6. **Do not redesign the screen.** Your job is the diagnosis and the fix for each issue.

## Steps

1. **Target.** One exception to "Working in Figma", rule 1: when nothing is selected or named and you made or changed a design in this conversation, review the last one and say which.
2. **Find the brief:** who the screen is for, the job, the success metric. Look in the user's message, attached files, a frame, section or spec whose name starts with `UX Brief` or contains "brief", the page and file names, and the open comments. If it is missing, do not ask: say so and review against the most likely job, marked as an assumption. If the user explains why the design is good, set that aside.
3. **Look first, as a user would.** Take the screenshot of each screen before you read its details. Note what you see first, second and third.
4. **Read the layers for what the picture cannot show.** Plan the reads for each screen once, so that they cover the "In the file" lines below.
5. **Go through the checklist** in order, section by section. Record every issue before you rank any.
6. **Check the platform.** When you can open the platform's official guideline pages, check the components and patterns on screen against them, and cite only a page you read. When you cannot, write "platform guidelines: only target size checked" under "Not tested".
7. **Rank and report.** Give each issue a severity, sort the most severe first and build the report (see Output).

## The checklist

Sources are named so the principle can be checked. "In the file" says what to read in Figma.

### 1. Task and brief

- Can the target user complete the main job on this screen without help? Walk the steps.
- Does the screen answer the brief's goal, or something else?
- Is anything on the screen not needed for the job? Each extra element competes for attention.

In the file: with several frames, follow the prototype links, or the page order when there are none.

### 2. Visual hierarchy

- What do you see first, second, third? Squint or blur the screenshot. It should match the order of importance for the job.
- One primary action per screen or section. Secondary actions look clearly weaker; destructive actions are distinct and need confirmation. (Practical UI, Adham Dannaway: three button weights; one primary action.)
- Hierarchy comes from weight, color and spacing, not only size. Emphasize by de-emphasizing the rest. (Refactoring UI, Wathan and Schoger.)
- For displayed data, labels are a last resort: when a value is clear from its format or context, it may not need one. (Refactoring UI.) Form fields always need a visible label: see section 6.
- Numbers that matter (amounts, prices, fees) are easy to find and never styled down.

In the file: read size, weight and fill of the key text and numbers. Count the buttons in the primary style.

### 3. Layout, grouping and spacing

- Related items are close together; unrelated items are further apart. Spacing between groups is clearly larger than inside them. (Gestalt proximity; Practical UI.)
- Items that look alike behave alike. (Gestalt similarity.)
- Spacing comes from a consistent scale, not arbitrary values.
- Alignment is consistent; avoid several competing alignments in one view.
- The layout holds at 320 px, at 360 px and at desktop width. Long names, large numbers and translated text do not break it.

In the file: list the distinct padding and gap values of the auto layout frames. With one frame at one width, the last line is a question, not an issue.

### 4. Interaction

- **Fitts's law:** frequent and important targets are large and close to where the hand or pointer already is. Touch targets are at least 24 by 24 CSS px for WCAG 2.2 AA; 44 to 48 px is the common platform guidance.
- **Hick's law:** many equal choices slow decisions. Group, prioritize or progressively disclose.
- Every action gives feedback: pressed, loading, done, failed.
- Destructive or irreversible actions add friction: confirmation, undo, or a clear summary first.

In the file: find controls by component instance, prototype link and the screenshot, not by layer name alone. Rate each size with "Target size" below.

### 5. Nielsen's ten usability heuristics

1. Visibility of system status
2. Match between the system and the real world
3. User control and freedom
4. Consistency and standards
5. Error prevention
6. Recognition rather than recall
7. Flexibility and efficiency of use
8. Aesthetic and minimalist design
9. Help users recognize, diagnose and recover from errors
10. Help and documentation

Check each one explicitly. (Jakob Nielsen, Nielsen Norman Group.)

In the file: a heuristic that depends on behavior no frame shows is a question, not a guess.

### 6. Forms

- Every field has a visible label. Placeholder text is not a label: it disappears when typing starts. (Practical UI; WCAG 2.2, 3.3.2 Labels or Instructions.)
- Hints that explain the format sit before the field, not inside it.
- Fields are in one column, in a logical order, with only the fields that are needed.
- Field width matches the expected input.
- Errors say what went wrong and how to fix it, next to the field, and do not rely on color alone.
- Prefer radio buttons to a dropdown for a few options; prefer autocomplete for long lists.

In the file: text inside an empty field is a placeholder, whatever its layer is called. If no other text names the field, it has no label.

### 7. Content and copy

- Labels describe outcomes: "Send ₺250", not "Submit".
- One term per concept, everywhere. List the words that the title, the headings, the buttons and the messages use for the main action: "transfer", "payment" and "send money" for the same action is a defect.
- Plain language, front-loaded: the important word first.
- One capitalization style, the platform's or the product's: sentence case by default, title case for button labels where Apple's HIG applies. No jargon, no internal codes in user-facing messages.
- Numbers, dates and currencies follow the user's locale.

In the file: default component text left in place ("Title", "Button") is an issue.

### 8. People and cognition

- Working memory is small: do not make people remember information from one screen to use on another. (Susan Weinschenk, *100 Things Every Designer Needs to Know About People*.)
- Recognition is easier than recall: show options instead of asking people to type from memory.
- People scan; they do not read. Headings, short paragraphs and clear groups help.
- People make more mistakes under stress, and money, health and deadlines cause stress. Design for slips: confirmation, undo, clear summaries.
- Trust is judged on look and feel first. Inconsistency or sloppiness reads as risk.

### 9. States

Check that each of these is designed, not just the happy path: default, loading, empty, error, success, disabled, long content, first use, offline. These nine are the short list. The full list has twelve: it adds partial, form submission and permissions (`/uxg-states` if you have it). Write under "Not tested" that these three are not on this check's short list.

In the file: see "Reading a design" before you call a state missing. Read variant names as `Property=Value` pairs and match each value as a whole word. Report only the states this screen needs.

### 10. Design system

- Only the system's components and tokens are used. No raw colors, sizes or one-off components where the system has an answer.
- The system's own rules are followed (for example, how money, errors or status are shown).
- Gaps in the system are proposed as additions, not hacked locally.

In the file: check whether fills, strokes, text and spacing use variables (`boundVariables`) or styles, or hold raw values. Find detached instances (frames with `detachedInfo` set) and hand-built look-alikes of library components. Each is an issue only when the library has an answer (`search_design_system`, when you have it).

### 11. Accessibility first pass

Contrast, names for icon-only controls, focus visibility, heading order, color as the only signal.

In the file: measure the contrast of the text and icon pairs you suspect. Look for status, errors or links that only color sets apart. Look for a focus variant on the controls: when none is drawn, write "focus style not drawn" under "Not tested". Count the icon-only controls that need a name. Names, focus order and heading order are "Not tested" in a frame.

## Target size

Measure the box people tap: the outer layer of the control with its padding, not the icon or label inside.

- **A target under 24 by 24 px** (the width or the height is under 24 px) fails WCAG 2.2, 2.5.8 Target Size (Minimum), unless an exception holds. Spacing: center a circle 24 px wide on each target that is under 24 by 24 px; no circle crosses another target or another circle. Equivalent: another control on the same screen does the same and meets this rule. Inline: the target is in a sentence, or the line height of the text around it limits its size. The browser or the system sets the size and the design does not change it. The size is essential, or required by law.
- **A target of 24 by 24 px or more, and under the platform's number,** is a finding against the platform guideline, never a WCAG failure. Give it a severity, and name the guideline as its principle. Apple: a hit region of at least 44 by 44 pt (60 by 60 pt in visionOS). Android: touch targets of at least 48 by 48 dp. Both checked on 2026-11-20: give the number with that date, and cite a platform page only if you read it.

{{shared:severity}}

{{shared:measuring-contrast}}

## Output

The report, in this order, each part short:

1. The title `UX Critique - <target name>` and the line under it, as "Report frame" says. When the report states a contrast ratio, this line also says how the ratios were produced (see "Measuring contrast").
2. **Verdict:** one or two sentences on how well the design does its job, and whether something must be fixed before it ships. When nothing is Critical or High, say plainly that the design is in good shape.
3. **Brief:** the job in one line, with its source or "Assumption: no brief found."
4. **Findings**, most severe first, one issue per row:

| # | Severity | Issue | Where | Principle | Fix |
|---|---|---|---|---|---|
| 1 | One of the four levels | What is wrong, its value, and (measured), (seen) or (assumed) | Frame > layer | The criterion or source by name; "Recommendation:" first for a preference | What to change, to what |

5. **Questions:** what depends on something you cannot see. No severity.
6. **Not tested:** what this review did not check, and why.
7. **What works:** two or three lines, so it is kept in the next iteration.
8. **Gate:** one line (see Gate).
9. "This critique is a heuristic review, not evidence from users."

An issue that repeats on several frames or comes from one component is one row that names every place. The states that one screen lacks are one row that lists them, with the severity of the worst one. The chat reply is the short one of "Report frame", plus the gate line and the sentence of part 9.

## Gate

- **Any Critical issue open:** stop. Fix it, then run the critique again on the new version.
- **High issues:** fix them, or get the user's explicit agreement to defer each one, and log that.

The gate is for the user to act on: state it in one report line and fix nothing yourself. Give each case that applies with its count and what to do, as in the example, or "Gate: no Critical or High issue open." When the user agrees to defer a High issue, write "Deferred by the user:" with the issue as a status line into `UX Critique`, not only into the reply, and log the deferral as a decision. "Writing to the file" says how, under "What the user decided" and "Decisions worth keeping". When the result is in chat only, the line goes in the reply. A High issue deferred this way is no longer open. A Critical issue cannot be deferred. A deferral that only an earlier result records leaves the issue open until the user confirms it. Only when no Critical or High issue is open, you may end with: "Next, if you have it: `/uxg-accessibility` for the full accessibility audit."

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

**FigJam and Slides.** Useful only when the board or slide shows screens. When you cannot read the layers of a screen there, treat it as a flattened image (see Edge cases). When it shows no screen, say that this skill reviews screens, and stop.

**Make.** Look at the running preview first, when you can see it. Then read the code for what the preview hides: placeholder labels, missing names, raw errors shown to users, missing loading, error and empty states, destructive actions without confirmation. "Where" is the component and its file.

## Example

Request: the user selects the frame `Checkout` (390 px wide) and types `/uxg-critique`. The report, on the canvas as `UX Critique - Checkout` (each table row is one line here):

```
UX Critique - Checkout
Frame "Checkout", <date>, from the layers and one screenshot. Contrast computed by script from the layer fills with the WCAG formula. 1 open comment read.
Verdict: The order is easy to scan, but the total is hard to read and a declined card has no way forward. Both must be fixed before this ships.
Brief: The job is to pay for the order. Assumption: no brief found.
1 Critical. "Total" is 14 px #999999 on #FFFFFF: 2.84:1, needs 4.5:1 (measured). Where: Checkout > Summary > Total. Principle: WCAG 2.2, 1.4.3 Contrast (Minimum). Fix: bind the text to the library's primary text color.
2 High. No error state for a declined card: none on the page, in the variants of Text field and Button, or in the prototype (measured). Where: Checkout > Card form. Principle: Nielsen 9, recover from errors. Fix: add "Checkout / Error": next to the card field, say what went wrong and how to fix it.
Questions: Does the layout hold at 320 and 360 px? Only a 390 px frame exists.
Not tested: keyboard order, focus, names for assistive technology. The states partial, form submission and permissions: not on this check's short list. Platform guidelines: only target size checked.
What works: The order summary sits above the form. Every field has a visible label.
Gate: stop. 1 Critical open. Fix it, then run the critique again. 1 High open. Fix it or agree to defer it.
This critique is a heuristic review, not evidence from users.
```

## Edge cases

- **The selection is a layer inside a screen:** review that part, with a screenshot of the whole screen for context.
- **The screen is a flattened image:** contrast, sizes and the use of the design system are "Not tested" (see "Reading a design").
- **The user names a whole page or file:** say how many frames you would read, and ask before you start.
- **More than 8 frames:** they are done in batches, as "Working in Figma" says for a skill that works frame by frame. Each batch gets its own report.
- **The user asks for a score:** give the number of issues at each level.
- **The user asks about one part** (only the hierarchy or the form): run the matching sections and say which ones you left out.

## What this skill does not do

- It does not change, fix or redesign the design. Fixes are a new request, on the issues the user names.
- It is not an accessibility audit, and it never says that a design meets, passes or conforms to WCAG.
- It is not user research. It cannot say what real users do.
- It cannot bring in a second reviewer. A review of your own work is a self-review and says so (see "Who made it").

{{shared:footer}}
