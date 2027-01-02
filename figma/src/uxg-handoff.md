---
name: uxg-handoff
description: "Writes a developer handoff spec for the selected screens: 12 parts read from the file, and Given, When, Then acceptance criteria. Stops on a blocker. Use when a design goes to engineering, or when someone asks for specs, redlines, acceptance criteria or a ticket for a design."
---

# Write the handoff spec

Turns the selected screen and its states into a spec a developer can build from: 12 parts read from the file, testable acceptance criteria and one list of open questions. A good handoff answers the developer's questions before they ask them. This skill does not invent behavior: what the file does not say is written as `To confirm`.

## When to use

- A design goes to engineering and each screen needs a spec.
- Someone asks for specs, redlines, acceptance criteria or a ticket for a design.
- Not for: deciding if a design is ready (`/uxg-ready` if you have it), a critique or an accessibility audit. This skill runs only a short readiness pass first.

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **Write it from the verified design, not from memory.** Every name, value and text in the spec is read from the layers in this run.
2. **Never invent.** Where the file does not say what a control does, how long a transition lasts, what the focus order is, where a breakpoint is or which events are tracked, write `To confirm:` and the question. Any other line that is not read from the layers carries a mark of "Report frame", (seen) or (assumed), or the word `Proposed` for your suggestion.
3. **The gate comes first.** Go through "Readiness pass" before you write. If a blocker is open, report what blocks the handoff and stop. Write a spec with open blockers only when the user says so, and mark it `Draft, open blockers`.
4. **Real names.** Write variable, style, component and property names exactly as the file has them. Add a code name only when the file gives one: a variable's code syntax or a component's code mapping.
5. **Accessibility lines are requirements for the build**, not results. Never write that the design meets, passes or conforms to WCAG.

## Steps

1. **Group the frames into screens** as "A screen and its states" in "Reading a design" says. Frames that show the same screen at another width belong to it too. Write one spec per screen. This skill works frame by frame: batches follow "Working in Figma", rule 1. When the target is clear, ask nothing before you write: what is missing becomes a `To confirm` line.
2. **Plan the reads** from the "Read" column of the 12 parts. Add the names, ids and sizes of the other top-level frames on the page, and the annotations on the target when you can read them. For prototype links use `get_interaction_context` when you have it. An annotation is the designer's own spec: quote it in its part. An open comment that asks for a change is an open question, not a fact.
3. **Use earlier results.** Read this suite's results for the screen, on the page and in this conversation, such as `UX Brief`, `UX Decisions`, `UX Measurement plan`, `UX States`, `UX Critique`, `UX Accessibility` and `UX Ready`. They feed parts 1, 6, 10 and 12, the decisions and the readiness pass.
4. **Settle readiness** as "Readiness pass" says.
5. **Write the 12 parts** and the acceptance criteria.
6. **Collect every `To confirm` line** in one numbered list, "Open questions", each with its part numbers. Lines that ask the same thing are one question.
7. **Write the spec and reply** as "Output" says.

## Readiness pass

A spec is written from a verified design. Look first for a `UX Ready` result for these frames, on the page or in this conversation, and take the latest.

- **It says "Ready".** One exception to "Reading a design", which says that an earlier review is not proof: do not run the whole pass again. Name it in the status as a record, and run the pass only on what you can see changed since: a frame that its verified line does not name or gives another size for, a review result that is dated after it or that it does not name, and what changed in this conversation. The spec names that result and does not repeat its answer as its own.
- **It says something else, or there is none.** You cannot know which checks ran before this chat: run the pass on every frame of every screen you took, before you write any spec. The status then says that readiness was not verified.

The pass is short:

| Check | Look at | It blocks the handoff when |
|---|---|---|
| **Task.** The main job can be done | The screen against the brief, or the purpose in part 1 | the task cannot be finished on the screen |
| **Rendering.** Nothing is cut off, overlapping, unstyled or running past the side of its frame | Each screenshot | any frame shows it |
| **Copy.** Real copy | Text layers | lorem ipsum, placeholder text or placeholder data is left |
| **States.** Every state that can happen exists and looks intended | Frames, component variants, prototype overlays, the page | a state that can happen on this screen is not designed. Go through them: default; loading; empty, first use; empty, no results; error; partial; success; form submission (validation per field, a submitting state, success, failure with retry); disabled and read-only; long content; permissions; offline. Default or placeholder text in a state does not count. A state that cannot happen here does not block: say why in one line |
| **System use.** Only design system components and variables are used | Instances, bound variables, styles | a control is a detached instance or built by hand, or a color, type, spacing or radius value is raw, where the file has components, variables or styles of that kind. Values inside a library component do not count |
| **Earlier reviews** | The results from step 3 for this screen | one lists a Critical issue, a High issue that is neither fixed nor deferred with the user's agreement, an AA failure, or an open blocker of a `UX Ready` report, and you cannot see on the design that it was fixed |

A blocker stops blocking only when it is fixed, or when the user deferred that one issue. Deferrals follow "What the user decided" in "Writing to the file". Until the user confirms a deferral that an earlier result records, such as a `UX Ready` result, its blocker is open. A Critical issue cannot be deferred.

Then give the result:

- **A blocker.** Answer first: "Not ready", with what blocks it. For each blocker: the check, the frame and layer, what you saw or read, what to change. A blocker on one screen stops the specs of all the screens. Change nothing. Stop, and end with: "Say `write it anyway` for a spec marked `Draft, open blockers`." If the user already said so in this conversation, do not stop: write the draft.
- **You could not see the frames or read the layers.** Answer "Cannot say yet", with what is missing. Treat it as a blocker.
- **No open blocker.** Go on. The status gets one readiness line:
  - A `UX Ready` result says "Ready": "Readiness: `<its name>` says Ready (a record). Changed since, and checked here with the short pass: <what, or nothing seen>." When frames changed, add: "Contrast and target sizes were not measured on them." For a screen with such a frame, readiness counts as not verified.
  - Otherwise: "Readiness was not verified: no `UX Ready` result says Ready for these frames. Short pass on <n> frames: no open blocker in task, rendering, copy, states and system use. Contrast and target sizes were not measured. Not run: a full critique, an accessibility audit."

  Name only the checks that ran, and any earlier report you used, with its date when it has one: the design may have changed since.

This pass is the review that "Who made it" speaks of.

## The 12 parts

Keep these names and this order. An empty part says why in one line, such as "none defined".

| Part | Read | Write |
|---|---|---|
| 1. Purpose | The user's message, attached files, a frame or section named `UX Brief` or with "brief" in its name, page and file names, comments | One line: who does what on this screen, and why, with the brief it comes from. No brief: write it from the screen, marked (assumed). A missing brief never blocks |
| 2. Screenshots | The frames of the screen | One row per frame: name, node id, width by height, state, variable mode. Then the widths that exist. If mobile or desktop has no frame: `To confirm` whether it is needed. Frames of the same screen that are not selected: list them as "not selected", do not spec them |
| 3. Layout | Auto layout of the screen and its main regions, max and min widths, layout grids | The regions from top to bottom as a short outline, with gaps and padding as variable names, the max widths and the grid. No auto layout: "positioned by hand, resize behavior not stated" |
| 4. Components | Each instance: component, set, library or local, property values | One row per component, not per instance: name, source, where used, properties as set. Read `Property=Value` as whole words and drop the `#id` suffix of property names. Mark a detached instance, or a hand-built layer that works as a control or repeats, as `Proposed addition`, with the closest existing component |
| 5. Tokens | Variables and styles bound on the layers | By color, type, space, radius and motion: real name, what uses it, value in the frame's mode. Then "Raw values": layer, property, value |
| 6. States | The frames, then component variants, prototype overlays and the page | One row each for default, loading, empty, error, success, disabled and long content: state, frame or variant, copy, note. No frame: `Not designed`, or one line on why it cannot happen. Only a component variant shows it: name the variant; when it applies is `To confirm`. A state frame outside these seven, such as `/ Validation` or `/ Submitting`, gets a row of its own |
| 7. Interactions | The prototype interactions. A control is an instance of an interactive component, a layer with a prototype link, or what the screenshot shows as one, never a layer name alone | One row per control: control, trigger, action, destination, transition (type, easing, duration). Then the order of states, the focus order and the keyboard shortcuts. See the notes below |
| 8. Responsive rules | Frames at other widths. Sizing of the main regions (fill, hug, fixed), constraints, min and max sizes | What changes between the widths that exist. One width only: say so, list what stretches, hugs and stays fixed, and write the breakpoints as `To confirm`. Give a reason only when the file or the brief gives one |
| 9. Edge cases | Text layers that hold data: resizing, truncation, line limit. Frames that show a case | One line each for long and short content, zero and huge numbers, slow network, permissions and offline: what the design shows, or `To confirm` |
| 10. Accessibility | Controls with no visible text, the text hierarchy, state changes, overlays, an earlier audit | All `Proposed`, or taken over from the list for developers of a `UX Accessibility` report: a name for each icon-only control, the heading levels, what must be announced at each state change, and where focus goes when a dialog opens and closes. Then the audit result, quoted with the report's name and its date when it has one, or "No audit result found. Contrast and target sizes were not measured here." |
| 11. Copy | Every visible text layer in every frame | The copy table: state, element (the layer), copy, notes. The same text in several states is one row. Amounts, dates and names are placeholders: write `Send {amount}`, with (assumed) and the text in the frame in the notes |
| 12. Analytics | A `UX Measurement plan` frame, the user's message, attached files, comments | One row per event: event, when it fires, properties. An event taken from a `UX Measurement plan` result is marked `Proposed`: that plan does not check that its events exist. Nothing found: "none defined". Never invent events |

Notes for part 7:

- **No prototype link on a control:** its behavior is `To confirm`. For an input that includes what it accepts and its validation rules, unless an error state or a comment shows them.
- **Transitions:** prototype durations are in seconds. With no duration variable in the data, write the number and "raw value".
- **Order of states:** the prototype is a demo path, not the logic. When it skips a state that exists as a frame (it links Default to Success, and Loading and Error frames exist), write the order you infer as (assumed), and ask what leads to each skipped state as `To confirm`.
- **Focus order and keyboard:** give a `Proposed` focus order in reading order. List only the shortcuts the file states, or "none stated".
- **An unsupported trigger or action** in the data: write "the tool cannot describe this interaction".

After part 12, add "Decisions a developer might question", from step 3 and the comments, each with what was decided and why. None found: leave it out.

## Acceptance criteria

Write testable criteria in Given, When, Then form, including at least one for an error state and one for accessibility:

> Given the IBAN is too short, when the user leaves the field, then the field shows "This IBAN is too short. Check it and try again." below it, and screen readers announce the message.

- Start the list with this line: "These criteria are requirements for the build. The design does not prove them."
- Number them AC1, AC2 and so on: one behavior each, with a result a tester can observe.
- Cover each designed state and each control in part 7.
- A criterion that rests on a `To confirm` line ends with "(to confirm, question <n>)".

## Output

One frame per screen, named `UX Handoff - <screen>`, built as "Report frame" says for a document, 960 px wide. The line under the title names the frames covered. One exception to "Report frame": inside the parts, also outside tables, a mark such as `To confirm` or `Not designed` is a bold word at the start of the line, not a box. Content, in this order:

1. The status of this screen, the first that applies: `Draft, open blockers`, followed by each blocker; "<n> open questions"; "Spec and acceptance criteria complete". Only a `UX Ready` result that says "Ready", with no frame of the screen changed since, allows "complete": otherwise write "Spec and acceptance criteria written".
2. The readiness line when no blocker is open, then what the user deferred.
3. Parts 1 to 12 under their numbers and names, with the rows and columns given above.
4. The decisions, the acceptance criteria and the open questions.

The chat reply is short: the frames you took, by name, and how you grouped them; the status with its readiness line; the counts (components, variables, raw values, states designed out of 7, criteria; a state counts when a frame, a variant or an overlay shows it); the three open questions that block a developer most; the name of the frame. When readiness was not verified, end with: "Next, if you have it: `/uxg-ready` to verify readiness, with contrast and target sizes measured." Otherwise, when no audit result was found, you may end with: "Next, if you have it: `/uxg-accessibility` for the audit result that part 10 needs."

Only on request:

- **Markdown for a ticket or a docs tool.** Give the whole spec in chat as Markdown with the same headings. "Writing to the file" decides whether the frame is written too.
- **Annotations or a Figma spec document,** as "Writing to the file" says. Annotations carry the proposed name on each icon-only control, the heading level on each heading, and the focus order number and the behavior on each control.

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

**FigJam and Slides.** A spec needs the layers, components, variables and prototype links of the design file. A screen pasted on a board or a slide may not give them. Ask for a link to the design file or for the frames, and write the spec from those when you can read them.

**Figma Make.** Components are the code components with their props, tokens are the theme values or CSS variables, and states are the ones you can reach in the preview or find in the code. Interactions and durations are read from the code, so fewer lines are `To confirm`.

## Example

Shape only. Request: the user selects `Add recipient / Default`, `/ Validation`, `/ Submitting`, `/ Success`, `/ Error` and `/ Long content`, and types `/uxg-handoff`. No `UX Ready` result is on the page.

A good answer finds no blocker, adds the frame and replies:

> Took 6 frames as one screen, Add recipient, grouped by the name before the last ` / `. Status: 4 open questions. [The readiness line "Readiness was not verified", with 6 frames.] Cannot happen on this form: loading, empty, partial, permissions. Offline ends in `Error`. 6 components, 14 variables, 0 raw values, 5 of 7 states designed, 9 criteria. The first three questions: 1. What leads from Submitting to Error? The prototype links Default to Success only. 2. When is Save disabled? Only the Button variant shows it. 3. Is this screen mobile only? Added `UX Handoff - Add recipient`. Next, if you have it: `/uxg-ready` to verify readiness, with contrast and target sizes measured.

With a blocker the reply is short instead:

> Not ready. 1. States: the form has no failure message. No frame, variant or overlay shows what happens when saving fails (looked in the selection, on the page, in the Button variants and in the prototype). Design that state first. Say `write it anyway` for a spec marked `Draft, open blockers`.

## Edge cases

- **One frame only.** If the other states that can happen are not in the component variants, the prototype overlays or on the page, the readiness pass blocks.
- **A screen that is a flattened image.** Answer "Cannot say yet". In a draft, what you take from the image is (seen), and parts 3, 4, 5 and 8 say "not readable from an image".
- **A whole page or file is asked for.** Say how many frames that is, and ask before you start.
- **A prototype link leaves the screen.** Name the destination frame. Spec it only when it is in the selection, as its own screen.
- **No library components, variables or styles.** The system use check cannot run: say so. Part 5 says "no variables in this file" and lists the values under "Raw values".
- **Frames in several modes** (light and dark). In part 5 give the value for each mode shown.

## What this skill does not do

- It does not say that a design is ready. The readiness pass is short: no full critique, no accessibility audit, no measured contrast or target sizes.
- It does not change the design, fix blockers or design missing states.
- It does not invent behavior, breakpoints, events or code names.
- It does not check an existing spec for completeness.
- It does not draw redlines on the frames: sizes and spacing are in parts 3 and 5.
- It does not write code, export assets, or read or set a "Ready for dev" status.

{{shared:footer}}
