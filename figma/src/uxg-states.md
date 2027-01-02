---
name: uxg-states
description: "Checks each selected screen against 12 states such as loading, empty, error and offline, shows which are designed, need work, are missing or cannot happen, and builds the missing ones as frames on request. Use when a screen, list, form or flow needs its states checked or designed."
---

# Find and design missing states

The user gets a coverage table per selected screen: 12 states, each one designed, in need of work, missing, or ruled out with a reason. On request you build the missing states as frames beside the screen, from the library, with real copy. You never change the original screen or claim behavior that a frame cannot show.

## When to use

- The user selected one or more screens and wants to know which states are not designed yet.
- The user asks for the loading, empty, error or other states of a screen.
- Not for: the hover, focus and pressed states of a single component, which is a library check (`/uxg-system-audit` if you have it), or a critique of the default screen (`/uxg-critique` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **Every state gets an answer.** "A screen is not designed until each state that can happen is designed." Go through all 12 states for every screen. For each one, design it or write one line on why it cannot happen. Without a reason you can name, the state can happen.
2. **Look first.** Answer Missing only after you looked in every place of step 3 that you can read. A frame named "Error" is not a designed error state until you looked at it and it answers the design question.
3. **Report first, build on request.** Without a request to build, add only the report. Build only the screens and states the user named.
4. **Real copy that is true.** Each state says what happened, then what to do. "Promise only what you know the product does."
5. **The system first.** "Use the design system's own loading, empty and error components when it has them."

## Steps

Coverage:

1. **Group the target into screens** as Reading a design says for a screen and its states. Frames that share a name but show different screens are separate screens: say how you grouped them. A version of the screen, such as `Invoices / Polished`, is not a state: it covers none of the 12. A version of a state frame, such as `Invoices / Error / New text`, shows that state: it is a candidate in step 4. A component that shows data or holds a form is a valid target. More than 8 frames are done in batches, as Working in Figma says for a skill that works frame by frame.
2. **Read each screen.** Note what decides which states apply: see the last column of the state table. Find controls by component, prototype link and the screenshot, not by layer name alone. For what the screen cannot tell you, use the request, a brief in the file and the comments.
3. **Find what exists**, in this order.
   - The page: frames named after the screen or after a state (`Transactions / Error`, `Empty`, `No connection`), and frames of the same flow that show a result of its action, such as a confirmation after a form.
   - The prototype: frames and overlays that the screen's controls link to.
   - Pieces: for the instances that carry a state (list row, field, submit button, banner), the variant names of their component set, and hidden layers of the screen named after a state. Read `Property=Value` as whole words: `Disabled=False` is not a disabled state.
   - Other pages, when you can read them: frame names only, with the same filter. A page or section that the file marks as archive, old, deprecated or an earlier version does not hold current work.
   - The file's libraries and its own components: one search per need (a loading placeholder, an empty state, an error message). This is material for a build, not coverage.

   When you have them: `get_metadata` for pages and frame names, `get_interaction_context` for prototype links, `search_design_system` for library components.
4. **Look at every candidate.** Take a screenshot and hold it against its row of the state table. Compare it with the default screen: size, header, navigation, components. One built on an older layout is not current work.
5. **Answer all 12 states for each screen** with one of the four answers. When Long content is missing, read how the main text layers resize (fixed, growing, truncating) and say what a long value would do.
6. **Write the result** as Output says.

Build, only when the user asks:

7. **Scope.** "The missing ones" means every state with the answer Missing, the minimum first. Leave a frame that needs work as it is and list what it lacks, unless the user names it: then fix a duplicate of it, named as Writing to the file says. Build a new frame for that state only when what exists is a piece or not current work, or when one of the two Error failures has no frame, and say so. With several screens and none named, ask which screen comes first. With no coverage result in this conversation, run steps 1 to 5 first and give the counts in chat, without a report frame.
8. **Duplicate the default screen** once per state. Name each duplicate as the file names its state frames, or `<Screen> / <State>` with the state's name from the table. Form submission is two frames: `/ Validation` and `/ Submitting`. A screen that can fail on load and on submit gets two Error frames: `/ Error, load failed` and `/ Error, submit failed`.
9. **Place** the duplicates in table order, as Writing to the file says for several new frames.
10. **Change only what the state changes.** Where an instance has a variant for the state, switch to it. Otherwise put the library's component in the content region as an instance. A skeleton follows the layout of the default: shapes where the rows, titles and numbers will be. With no library component for the state, build the piece from the variables and styles the screen uses, and write a proposed addition.
11. **Write the copy**:
    - What happened, then what to do: "We couldn't load your transactions. Check your connection and try again." Not "Error 500".
    - Use the language, the voice and the terms of the screen. One term per concept.
    - "When a text needs a fact nobody gave you (where to start, what is saved, whether money moved), leave it out, or write 'to confirm' in the note next to it." Here the note is a line under "To confirm" in your reply, not text in the frame.
    - Names, amounts and dates are realistic sample data.
12. **Check each new frame** as Writing to the file says, then against its design question. The Long content frame is a test of the layout: report overlap, text that leaves its container and cut values. Do not rebuild the user's components to hide them.

## The 12 states

The last column says when the state applies and what the file must show before you answer "Designed".

| State | Design question | In the file |
|---|---|---|
| **Default** | The normal case with realistic data. | The screen itself. Needs work with placeholder text ("Lorem ipsum", "Title") or one row repeated. |
| **Loading** | What shows while data loads? Skeletons that match the final layout beat spinners for content; mark the region busy for assistive technology. Past about 10 seconds, show progress or a way out (Nielsen's response-time limits). | Applies when the screen loads data. Skeleton shapes where the content will be, or a spinner or progress. |
| **Empty, first use** | Nothing here yet. Explain what will appear and offer the first action. | Applies to a data view. No items, a line on what will appear, and a first action. |
| **Empty, no results** | A search or filter found nothing. Say so, show what was searched, offer to clear filters. | Applies with a search or a filter. The term or the active filters, a line that nothing was found, a control that clears them. |
| **Error** | Loading failed, saving failed, the network dropped. Say what happened in plain words, keep the user's input, offer a retry. Never show a raw error code alone. | Applies when the screen loads or sends data. Plain words, a retry control and, in a form, the fields still filled. A screen that does both shows both failures. |
| **Partial** | Some data loaded, some failed. Show what is there and mark what is missing. | Applies when the screen has more than one data region, or loads a list in parts. The loaded part, and a mark on the failed one. |
| **Success** | The action worked. Confirm what happened and what comes next. | Applies when an action changes something (send, save, delete). What happened and what comes next, in a frame, toast or overlay. |
| **Form submission** | Every form: validation per field, a submitting state that prevents double submits, success, and failure with retry. | Applies to every form. A message at each field that can be wrong, and the submit control busy or disabled while it sends. Judge success and failure in the Success and Error rows, once. |
| **Disabled and read-only** | Why can't the user act, and what would let them? Prefer explaining over a silently disabled button. | Applies when a control can be disabled or a field can be read-only. Text that says why and what would change it. |
| **Long content** | Long names, big numbers, many items, translated text, which often runs much longer than English. Truncate with care and keep the full value reachable. | The longest realistic name, a big number and more items than fit. Nothing overlaps or leaves its container. |
| **Permissions** | The user lacks access, or a system permission (camera, location, notifications) was refused. | Applies when the screen needs a role or a system permission. What the user sees without it, and what to do. |
| **Offline** | What still works, what is queued, what is blocked. | Applies when the screen loads or sends data. A frame or banner that shows the three. |

**The minimum.** "Every data view gets a loading, an empty (first use, and no results when it can be searched or filtered) and an error state, and every form gets validation, success and failure messages". Mark these rows "minimum" after the state's name in the report. Their gaps come first in the chat reply and in a build.

## The four answers

| Answer | Give it when | Write |
|---|---|---|
| **Designed** | A frame, a variant in use or a prototype overlay shows the state for this screen in its current layout and answers the design question. | The frame name and the page. |
| **Needs work** | Something shows the state, but it does not answer the design question, holds placeholder copy, is not current work, or is only a piece (an unused variant, a hidden layer). | What is there, where, and what it lacks. |
| **Missing** | Nothing shows the state in the places you looked. | What to design, and the library component to build it with. |
| **Cannot happen** | The screen itself rules the state out, or the user says so. | One line on why. If the reason rests on something the file does not show (roles, what the server does), mark it "(assumed)" and repeat it under To confirm. |

## Output

Coverage goes on the canvas as the report frame `UX States - <target>`, 960 px wide. Its content, in this order:

1. One verdict for the screens in this report, one of: "Open gate: every state designed, real copy written. <n> states missing, <m> need work." or "Gate met: every state is designed or has a reason why it cannot happen." With assumed reasons, add: "<k> reasons are assumed."
2. Where you looked and where you could not, in one line, with page and library names. This is the line on what you could not read that Report frame asks for: write it once.
3. Per screen a heading with its name and kind (data view, form, both, neither), then all 12 states in table order. A row is a state, not a finding: `State | Answer | What is there, or why not | What it needs`. The answer is the bold word of its row.
4. To specify for developers: what no frame shows, for the states that apply, as "To confirm" items, never as done. Loading: the region is marked busy for assistive technology, and past about 10 seconds there is progress or a way out. Error: the input is kept. Form submission: no second press while submitting. Long content: how a cut value is reached in full. Offline: what still works, what is queued, what is blocked.
5. To confirm: every reason marked "(assumed)", as a question to the user.

Chat after coverage: the verdict, the count of each answer per screen, the three most important gaps (missing states of the minimum first), where you looked, the name of the report frame, and one line: "Name a screen and I build its missing states as frames."

Chat after a build:

1. **Built:** the frames you created, by name, and the library components you used.
2. **Check:** the self-review sentence from Who made it, then what step 12 found, marked (measured) or (seen), and what you fixed.
3. **To confirm:** every line of copy that rests on a fact nobody gave you.
4. **Proposed additions:** one per piece the library did not have: its name, the need, where it is used, the closest existing component, and the tokens your piece reuses.
5. **Not built:** the gaps you left, and why. While a gap is left, say that the gate stays open. Then what stays to specify for developers.

If this conversation made a report frame, add a status line to it: the frames built since, and how many texts are to confirm. You may end with: "Next, if you have it: `/uxg-ready` for the readiness check, which looks at every state and not only the default."

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

**FigJam.** Plan the states before screens exist: take the screens of the flow from the board or the user, then add a section `UX States - <flow>` with a table, one row per state and one column per screen. A cell says "To design" or "Cannot happen" with the reason. Reply with the section name, the states to design per screen, the minimum first, and each assumed reason as a question.

**Slides.** This skill has no job in a deck: say so.

**Make.** Read what each screen renders while data loads, with no data, after a failed request, after a rejected or a sent form, and offline. Give the same result in chat, with component names for frame names. On request, add the missing states in code with the kit's own components. Make has no duplicate: the states go into the screen's own code. "Make the states reachable so they can be seen and tested, for example a small state switcher in a prototype". Look at each state in the preview, or say that you read the code only.

## Example

`Invoices` is selected, a table with a status filter. The user types "/uxg-states". The chat reply:

> Open gate: every state designed, real copy written. 5 states missing, 1 needs work. 1 reason is assumed.
> Invoices (data view): 1 designed, 1 needs work, 5 missing, 5 cannot happen.
> Most important: no Loading state, no Empty state for first use, and none for no results.
> Looked on page "Billing", in the variants of Table row, in the prototype links, on page "Old" (frame names) and in the library "Core".
> Report: `UX States - Invoices`. Name a screen and I build its missing states as frames.

On "build the missing ones" you add five duplicates of `Invoices` in a row to the right of the report, add the status line to the report, and reply:

> Built: `Invoices / Loading` with Skeleton, `Invoices / Empty, first use`, `Invoices / Empty, no results`, `Invoices / Long content`, `Invoices / Offline`.
> Check: [the self-review sentence] Long content: the customer name leaves its cell in Table row (seen). Not fixed: it is your component.
> To confirm: "Create invoice" as the first action, and what still works offline.
> Not built: Error. `Invoices / Error` is your frame. It needs plain words and a retry. The gate stays open.

## Edge cases

- **Only a state is selected**, such as `Checkout / Error`: find its default screen by name and treat both as one screen. With no default anywhere, say so and work from that frame.
- **A whole page or file is asked for**: say how many frames and screens that is and ask before you start.
- **A state exists only on an archive page**: in a build, make a current one from what still fits, and say that the old one is untouched.
- **You cannot write to the file, the user says "chat only", or the default screen is a flat image**: for a build, describe each missing state in chat: what the frame holds, which library component, and the copy. For a flat image, say that coverage rests on the screenshot alone.
- **The content to change cannot be reached without detaching an instance**, and no variant shows the state: do not detach. Describe that state in chat and write a proposed addition for the variant.
- **One frame serves many screens**, such as a general offline or error screen: count it for each screen it fits, and say that it is shared.

## What this skill does not do

- It does not check the hover, focus and pressed states of a component, or critique the default screen.
- It does not confirm behavior: loading time, kept input, double-submit protection and offline queues are listed, not tested.
- It does not edit, move or delete the user's frames, old state frames included.
- It does not link the new frames into the prototype or add components to the library.

{{shared:footer}}
