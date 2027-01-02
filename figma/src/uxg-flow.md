---
name: uxg-flow
description: "Maps a task flow, an information architecture or a journey as a diagram or outline, and lists where a first-time user may get stuck in a flow with no screens yet. Use when a multi-step task, a menu or a sitemap must be mapped before screens are drawn, or the user asks how selected frames connect."
---

# Map a flow or the information architecture

"Screens are the last step. First decide what happens, in what order, and where things live." The user gets a task flow, a structure or a journey map they can read: a diagram on a FigJam board, an outline beside the frames in a Design file. A flow mapped before its screens exist comes with a short list of where a first-time user may get stuck. Frames, a prototype or a diagram that exist are read and checked, not walked. This skill draws no screens, and it never presents its walk as evidence from users.

## When to use

- A task with several steps (sign-up, checkout, a password reset) needs its flow before screens are drawn.
- The user selected frames, a prototype or a diagram and asks how they connect and where the dead ends are.
- A product, a section or a menu needs its information architecture, a navigation model or a journey map.
- Not for: walking designed screens as a first-time user, to find where people get stuck (`/uxg-walkthrough` if you have it), or drawing the screens (`/uxg-design` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **Paths before pictures.** The value is in entry points, errors and exits, and in counting steps. A tidy diagram of the happy path is not a flow.
2. **Walk before you show.** For every flow you write that has more than two steps: write the flow, walk it, correct the flow and add the list of places where people may get stuck. "Only then show it or call it done."
3. **A prediction, not evidence.** The walk is a cognitive walkthrough (Wharton, Rieman, Lewis and Polson, 1994). Its results, on the canvas and in chat, always start with this exact sentence: "Cognitive walkthrough (heuristic method). Predictions to confirm with real users, not user evidence."
4. **Show what is there, mark what is not.** Never invent a link or a product fact to round out a map. In a flow you read, mark every connection as linked, seen or assumed. A flow read from a prototype is only what was linked: a frame with no link is not proof that a path is missing. Ask.
5. **The gate**, in Map a flow, where no screens exist yet. "The flow has a short list of where a first-time user may get stuck, taken from the walk. No list means the walk did not happen: go back and do it. Then the user agrees on the flow before screens are designed." When the user agrees, the gate line of the result becomes the status line "Gate met: the user agreed on the flow" (see What the user decided in Writing to the file).

## Steps

Map a flow, Structure and Journey map can start from the request alone, when it names a task, a product or a scenario. With frames or a diagram selected and no other words, read the flow.

For every flow, first name the task in one line: the task as a user goal ("Send ₺250 to a friend"), the user, the platform. Look in the message, attached files, a frame or section with "brief" in its name, and the page and file names. "If the task or the user is missing, state the most likely one as an assumption."

**Map a flow**, when the user names a task that has no screens yet. Several tasks get one flow each, the main task first.

1. **Write the flow** with the five parts below. A product fact nobody gave you (how a code is sent, how long a link lives) goes in marked (assumed), without a number, and again under "To confirm".
2. **Count the steps** on the path to success "and question each one: can it be removed, merged or defaulted?"
3. **Walk it** (see The walk) and correct the flow.
4. **Put it on the canvas** (see Output) and ask the user to agree on the flow.

**Read a flow**, when the user asks how selected frames, a prototype or a diagram connect. You read and check the flow. You do not walk it.

1. **Read the structure** of every frame in the target, with its position.
2. **Read the prototype links** inside each frame: the source layer, the trigger, the action, the destination. When you have `get_interaction_context`, start with its overview. A trigger or action reported as unsupported is a link you cannot describe: say so, and do not call it missing.
3. **Look at each frame.** Find the controls that lead somewhere by component, prototype link and screenshot, not by layer name alone. A screen and its states are one step: group the frames as Reading a design says.
4. **Build the connection list** and mark each line: **Linked** (a prototype link), **Seen** (no link, but a visible control names where it leads), **Assumed** (from frame names or the order on the page). With no links, or none you can read, write: "No prototype links were read. The order is assumed from the frame names and their position on the page." If names and positions give no clear order either, show your best guess in chat, ask the user to confirm or correct it, and wait for the answer: never run steps 5 and 6 on a guessed order.
5. **Run the checks** in Checks on an existing flow.
6. **Count the steps** on the main path and question each one, as in Map a flow. Write the result (see Output) and stop there. End the reply with: "Next, if you have it: `/uxg-walkthrough` to walk this flow as a first-time user and find where people may get stuck."

A diagram selected on a FigJam board is read the same way: shapes are steps, connectors are links. Do not redraw it: the path in the result is the outline.

**Structure**, when the user asks for an information architecture, a sitemap, a menu or navigation.

1. **List the content and features** from the message and attached files. When the user points at a file or a page, also read its page, section and top-level frame names, and the items of the navigation component.
2. **Group** them "the way users think about them, not the way the company is organized". "Name groups in the users' words." "Keep the structure shallow where people navigate often." "When unsure, plan a card sort or a tree test": mark each group you are unsure of "To test" and name the method.
3. **Navigation model.** "Choose and justify: tab bar, side navigation, hub and spoke, or a single linear flow. Say where each main task starts and how users return to where they were." Name the evidence behind the reason, or call it an assumption and say when to look at it again.
4. **Menus.** "Before you add an item to the menu, count what is there. When a menu has grown too long, group by task, move what is rarely used into settings or search, and check the new groups with a tree test." Write the count.

**Journey map**, only when the user asks for one. "One person, one scenario, a clear start and end." One row per stage:

| Stage | What they do | Where (touchpoint) | What they think or feel | Problem | Evidence |
|---|---|---|---|---|---|

"Fill 'Evidence' with a source, or write 'assumed'." Cite a research session by its participant code (P1, P2), never by a name. "A map without research behind it is a list of assumptions: say so in its title": the title then ends with "(assumptions, not research)". "End with the two or three moments that matter most and what to do about each."

## The five parts of a flow

| Part | What to write | In a design, read it from |
|---|---|---|
| **Entry points** | "Every way a user arrives (home, notification, deep link, search, a shared link)." | Frames that no link points to, and the prototype's starting points when you can read them. |
| **Steps** | "One action per step, in the user's words." | One screen with its states per step, and the control that moves on. |
| **Decisions** | "Where the path branches, and on what condition." | A frame with two or more ways forward, or a conditional link. |
| **Errors and recovery** | "What can fail at each step and how the user gets back on track." | Error states, overlays and frames, and the link that leads back. |
| **Exits** | "Success, cancel, and 'come back later' with what is saved." | End frames, and the close, cancel and back controls. |

## The walk

Only Map a flow has a walk: of the flow you wrote, or of a flow the user gave in words in the request (see Edge cases). Walk the flow as a first-time user whose goal is the task. At every step answer four questions with yes or no and the reason, "based only on what is on the screen and what this user would know":

1. Will the user try to do the right thing here? (Do they know this step is needed?)
2. Will they notice that the right control is available?
3. Will they connect the control with what they want to do?
4. After acting, will they see that they made progress toward the goal?

- **Questions 2 and 3** need a control: answer them only where the flow names it, and write "Not tested: no screen yet" elsewhere.
- **A flow you wrote:** every "no" ends as "Changed in the flow", "The screen must show" or "Risk to test". Where a step works only if the screen shows something, write "The screen must show" and what: that line belongs in the stuck list.
- **A flow the user wrote:** change nothing. Every "no" ends as a fix to recommend or "Risk to test". If there is none, write: "No step failed a question. This does not show that users will succeed."
- **The stuck list** (part 6 of the output) is short: only the steps with a "no", those that can stop the task first. Never invent a "no" to fill it. Name the question as "Q1 Try the right thing", "Q2 Notice the control", "Q3 Connect it with the goal" or "Q4 See progress".
- **Who made it:** a flow you wrote in Map a flow is your own work, and the walk is its check. So the self-review sentence starts the stuck list, right before the sentence of rule 3, on the canvas and in chat. The written flow takes the place of the screenshots.

## Checks on an existing flow

| Check | What you look for | Write it as |
|---|---|---|
| **Dead end** | A frame on a path that has no way forward, linked or visible, and is not an exit. | A finding. A control that is drawn but not linked is not a dead end. It is a prototype gap: its connection is "Seen" or "Assumed". |
| **No way back or out** | A step with a way forward only: no back, close or cancel, linked or visible. Principle: user control and freedom (Nielsen's heuristic 3). | A finding: the frame and the control it lacks. A frame does not show the system's own way back (a back gesture, the browser's back button): say so. |
| **Failure not shown** | A step that can fail (a form, a permission, a sent request) with no state, overlay or frame for the failure, or a failure with no way back on track. Principle: help users recognize, diagnose and recover from errors (Nielsen's heuristic 9). | "Not shown", and where you looked. |
| **Leaves the target** | A link to a frame outside the target. | The destination's name. Do not follow it unless asked. |
| **Not linked** | A frame with no link in or out. | A question, never a finding. |

## Output

A flow result holds these parts, in order. Read a flow has parts 1 to 5, 7 and 8.

1. **Head line:** the task line, and how the flow was made. Mark what is assumed with (assumed). In Map a flow the content then starts with the gate line, as the status of the result: "Open gate: the user agrees on the flow before screens are designed."
2. **The path:** the diagram, or the outline.
3. **Entry points and exits.**
4. **Errors and recovery:** `Step | What can fail | How the user gets back on track`. In Read a flow add `Shown in`, with the frame name or "Not shown".
5. **Steps:** "<n> steps from <entry> to <success>." Then, as recommendations, each step that can be removed, merged or defaulted, and why.
6. **Where a first-time user may get stuck**, for a flow that was walked: the self-review sentence when the flow is your own, the sentence of rule 3, then `Step | Question failed | What the user might do instead | Why | What to do`.
7. **Check results**, in Read a flow only: `Frame and layer | Check | What was found | Fix or question`.
8. **To confirm:** every assumed fact or connection, as a question.

**The outline** is the path in chat and wherever you cannot draw: one line per connection, and a decision as a question with one line per branch. In Read a flow each line ends with its mark.

```
Home → Choose recipient → Saved recipient?
Saved recipient? yes → Enter amount
Saved recipient? no → Add IBAN → Enter amount
Enter amount → Review: amount, fee, arrival time → Confirm
Confirm, confirmed → Sent
Confirm, failed → Error: keep details, retry → back to Review
```

**On a FigJam board.** Draw the path as a flowchart of real shapes and connectors, left to right:

| Part | Shape | Text |
|---|---|---|
| Entry point, exit | Rounded box | Where the user comes from, or the result ("Sent"). |
| Step | Box | One action, 1 to 4 words. |
| Decision | Diamond | The condition as a question, with a label on every branch. |
| Error | Box, light red (fill #FFCDC2, stroke #FF7556) | Starts with "Error:", so color is not the only sign. An arrow leads back to where the user goes on. |

- One diagram holds up to about 25 shapes. Beyond that, draw the main path and the error paths as two diagrams with distinct names.
- One section named `UX Flow - <task>` holds the diagram on the left and parts 1 and 3 to 8 on the right, as Report frame says for FigJam.
- When you have `generate_diagram`, give it the path as a flowchart with the same name. Leave its shapes where the tool puts them, and put the section with the other parts beside it.
- A structure is a tree drawn top to bottom, in a section named `UX Structure - <product or section>`, with the navigation model and its reason beside it.
- A journey map is a table in a section named `UX Journey map - <scenario>`. Never send it to a diagram tool.

**In a Design file.** Connectors and shapes with text cannot be created here, so do not build a diagram from rectangles and lines.

- Add one report frame named `UX Flow - <flow or task>`, at the width Report frame gives for wide tables.
- It holds all the parts, with the outline as a table: `From | Control or condition | To`, and `Mark` in Read a flow. A structure is an indented list and a journey map is its table, under the names above.
- In chat, when you have `create_new_file` and `generate_diagram`, offer once: "I can draw this as a diagram on a FigJam board." Only after a yes, create a FigJam file with the same name, draw the diagram there and give the link. Without them: "For a diagram, run this skill on a FigJam board and give it this outline."

**Chat.** Map a flow: the assumptions, the counts (steps, entry points, decisions, error paths, exits), the three likeliest places to get stuck, the gate line. Read a flow: what you read, the main path in one line with its number of steps, the number of linked, seen and assumed connections, the findings and questions. In a Design file, add the line about a board. After Map a flow you may end with: "Next, if you have it: `/uxg-design` for one screen per step, with every state, once the flow is agreed."

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

**Slides and Make.** The path is the outline. In Make, read the screens and routes in the code: "Linked" then means a route or a handler. Change no code.

## Example

Six frames of a guest checkout are selected in a Design file. The user types "/uxg-flow show me how these connect". The reply:

> Read 6 frames of Checkout: prototype links and one screenshot each.
> Main path: Cart → Delivery → Payment → Review → Order placed, 4 steps. 3 connections are linked, 1 is seen (`Review` has a "Place order" button with no link), 0 are assumed.
> Findings: `Payment` has no back or close control, linked or visible (a frame does not show the system's own back). A declined card is "Not shown": looked on page "Checkout" and in the variants of Card field.
> Question: `Address book` has no link in or out. Is it reached from `Delivery`?
> Result: `UX Flow - Checkout`. I can draw this as a diagram on a FigJam board.
> Next, if you have it: `/uxg-walkthrough` to walk this flow as a first-time user and find where people may get stuck.

## Edge cases

- **No prototype links at all:** skip the checks Leaves the target and Not linked, and run the other three on what the frames show.
- **One start frame is selected:** follow its links. The frames they reach are the target. Say how many, and ask before you read them when they are more than 8 or most of the page.
- **A whole page or file to read as a flow:** say how many frames it holds, and ask before you read them.
- **The user asks for a change to a flow you drew:** change it and walk the changed steps again.
- **The request asks for screens too:** give the flow first and stop at the gate.
- **The request holds a written flow or outline:** this is Map a flow with the user's flow in place of yours. Put it on the canvas as given, walk it as a flow the user wrote (see The walk), and keep the gate line.
- **An earlier `UX Flow` result for the same task or frames is on the page:** use its name again, so that Running again can number the new one.
- **A frame is a flattened image:** read its controls from the screenshot (see Reading a design).

## What this skill does not do

- It does not draw screens, and it does not draw a diagram in a Design file: the path is an outline there.
- It does not walk screens that are already designed: it reads how they connect.
- It does not test with users, rate severity or write test tasks. The stuck list is a prediction from a heuristic method.
- It cannot give a flow it wrote to an independent reviewer. The walk of its own flow is a self-review and says so.
- It does not run the prototype or change its links, and it does not run a card sort or a tree test.

{{shared:footer}}
