---
name: uxg-walkthrough
description: Walks a flow of frames or a prototype as a first-time user, answers four questions at every step and predicts where people get stuck, with test tasks for the riskiest steps. Use when the user asks where users will get stuck, or asks to walk through a flow or a prototype before real users see it.
---

# Walk through a flow as a first-time user

The user gets a cognitive walkthrough of one task, as a report frame next to the flow: a prediction, the path, four questions answered at every step, the places where a first-time user is likely to get stuck, each with a severity and a fix, and a usability test task for the three riskiest steps. This skill predicts. It is not user research, and it does not change the design or the prototype.

## When to use

- The user selects the frames of a flow, or the start frame of a prototype, and asks where people will get stuck.
- The user asks you to walk through a flow, often with a task and a kind of user: "as a first-time user who wants to ...".
- Not for: a full critique of single screens (`/uxg-critique` if you have it). Not for mapping a flow that has no screens yet, or listing how selected frames connect and where the dead ends are (`/uxg-flow` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **You are a method, not a user.** Every finding is a prediction to test. The fixed first sentence of the report and of the chat reply is: "Cognitive walkthrough (heuristic method). Predictions to confirm with real users, not user evidence." Never call the result a test, research or user feedback.
2. **Answer only from what is on the screen and what this user would know.** "This user" is the person who does the task, not the user who asked you. You have read the layers, the links and maybe the brief or the designer's reasons. This user has not. Unless you are told more, a first-time user knows the goal in their own words and how products of this kind usually work on this platform. They do not know this product's terms, its structure or what comes next.
3. **Do not guess a flow and then criticize it.** When the order of the frames is not clear, ask, and wait for the answer: never walk an order you guessed (see The path).
4. **The prototype is not the design.** A prototype shows only what was linked. A missing link or an unlinked frame is not proof that a path is missing (see Path checks).
5. **Walk every step and answer all four questions** with yes or no and the reason. The only other answer is "Not tested" with the reason.
6. **No score.** Give no total and no percentage of yes answers.

## Steps

1. **Task and user.** Take both from the user's message. Else from the brief: attached files, a frame, section or spec whose name starts with `UX Brief` or contains "brief", the page and file names, the open comments. If one is still missing, do not ask: state the most likely one as an assumption. Write the task as a goal in this user's words ("send 50 euros to a friend") and one line on what this user knows and does not know.
2. **Find the path** (see The path), with one read for the structure of the target frames and one for their prototype links.
3. **Look first.** Take a screenshot of each frame on the path. For each one, note from the picture alone what this user would do next for the goal. Only then compare it with the control the path needs. A difference is a likely "no" on question 2 or 3.
4. **Read what the picture cannot give,** in one read for all frames: the exact text of titles, labels and messages, and the position and size of the controls on the path. Find controls by component, prototype link and the screenshot, not by layer name.
5. **Walk.** List the steps, then answer the four questions for each one (see The four questions).
6. **Check the path** at each frame (see Path checks).
7. **Rank and report** (see Severity and Output).

## The path

In a Figma prototype a flow is a set of top-level frames on one page. Each link reads: source control, trigger, action, destination frame.

- **Order,** from the first source that gives it: (1) the order the user states; (2) the prototype links between the target frames; when you have `get_interaction_context`, read the overview for the target first and the detail only for a link the overview leaves unclear; (3) frame names and the position on the page from left to right, when they give one clear order. If no source gives a clear order or a clear start, show the order you would guess, ask the user to confirm or correct it, and stop.
- **Start:** the frame the user named or linked. Else the flow starting point among the target frames, when you can read it. Else the one target frame that no other target frame links to. Else the first target frame in the reading order of the page, when its links lead on to the others: say that you assumed it. When the user gives only a start frame, follow its links: the frames on the path of the task are the target. Say how many there are.
- **End:** the frame where the task is done. If no frame shows that, say at which frame the path ends and ask whether more frames exist. Do not conclude that the product cannot do the task.
- **Branches:** where a frame has several links, follow the one the task needs. Name the branches and the other ways into the flow that you did not walk.
- **Steps:** one action per step, in the user's words ("choose the friend", "type the amount"). One frame often holds several steps. A field that is drawn already filled is still a step: this user has to fill it.
- **Links you cannot read:** when a trigger or an action comes back as `UNSUPPORTED`, say that the link cannot be described. Do not call it missing.
- **No prototype links, or you cannot read them:** walk the order from (1) or (3) and say so. The next frame in that order answers question 4. Every check of a link is "Not tested: no prototype links". A control this user needs that is not drawn is still a finding.

You read the prototype's links. You do not run it: transitions, scrolling, timing and logic with variables or conditions are "Not tested".

## The four questions

The method is the cognitive walkthrough (Wharton, Rieman, Lewis and Polson, "The Cognitive Walkthrough Method: A Practitioner's Guide", 1994). The wording of the questions is fixed.

| # | Question | Where to look |
|---|---|---|
| 1 | Will the user try to do the right thing here? (Do they know this step is needed?) | The title, instructions and content of the screen before this user acts. Does it say what is expected now, in words this user has? A step they do not expect, such as a code or an extra form, that the screen does not explain is a reason for "no". |
| 2 | Will they notice that the right control is available? | The screenshot: is the control in the first view of the frame or only after scrolling, behind a menu, or weaker than a control beside it? Read its position and size from the layers. The first view is as high as the device. Tell the device from the frames drawn at a device size, and mark an answer that rests on it (assumed). |
| 3 | Will they connect the control with what they want to do? | The label or icon of the control against the words of the goal. An icon with no label, a product term the user has not met, or two controls that both seem to fit are reasons for "no". |
| 4 | After acting, will they see that they made progress toward the goal? | The frame, overlay or variant the link leads to. Does it show what this user just did (the amount, the name) and that the task moved on? With no destination write "Not tested: no next screen". |

- Every "no" is a finding: what the user might do instead, why, a severity and a fix.
- When you cannot answer, write "Not tested" and the reason. Never write yes for a question you could not check.
- The question is the criterion of a finding. When a named principle also applies, add it to "Why".

## Path checks

The four questions cover the right action. These checks cover what is around it, at each frame on the path. Use the links and the screenshot together.

| Check | What to read |
|---|---|
| **Way forward** | The control for this step and its link. A link that fires after a delay is not a user action: say so. |
| **Way back and cancel** | The back, close, cancel and edit controls in the screenshot, and where each link leads. Follow them as a chain: from this step, can this user get back to the step where they made an entry, to change it? A "go back" action returns to the frame they came from, so a frame that is reached from one frame only can return only there. |
| **Errors and recovery** | What can fail at this step in front of this user (a wrong code, a declined payment, a rejected entry), and the frame, variant or overlay that shows it and the way back on track. |
| **Leave and come back** | A step that sends this user out of the product (a code in a message, a link in an email, another app). What do they see when they return, and what is saved? |

Compare what is drawn with what is linked:

| On the screen | In the prototype | Report as |
|---|---|---|
| Drawn | Not linked | **Prototype gap**, with no severity. The design has the control. A test with this prototype would get stuck here. |
| Not drawn | Not linked | **Finding** with a severity, when this user may need it at this step. Example: no way to change a wrong amount on a review screen (Nielsen 3, User control and freedom). |
| Nothing visible at the place of the link | Linked | Not a way forward: this user cannot see it. A finding on question 2. |

- A frame does not show the system's own way back (a back gesture, the back button of a browser). Say so when you report a missing way back.
- An error state that the step needs and that no frame, variant or overlay shows is a finding (Nielsen 9, Help users recognize, diagnose and recover from errors). What only the built product can answer, such as what is saved when this user returns, is a question.
- One way into a frame is normal for a step inside a flow. Do not report it. A target frame other than the start that no link reaches is a prototype gap: ask whether it belongs to the flow.

{{shared:severity}}

## Output

The report, in this order, each part short:

1. The title `UX Walkthrough - <flow name>` and the line under it. The flow name is its name in the file, or the task in a few words. When an earlier `UX Walkthrough` result for this flow is on the page, use its flow name again, so that Running again can number the new one.
2. The sentence from rule 1, where Report frame puts a fixed first sentence.
3. **Prediction:** one or two sentences. Can this user reach the goal, and where are they most likely to get stuck? This is the verdict. With no findings: "No step failed a question or a path check. This does not show that users will succeed."
4. **Task and user:** the goal in this user's words and this user in one line, with (assumed) after anything you had to assume.
5. **Path:** the frames in order, where the order comes from, the branches not walked.
6. **Findings,** most severe first, one row per cause. A cause that fails several questions or steps is one row that names them all.

| Step | Question failed | What the user might do instead | Why | Severity | Suggested fix |
|---|---|---|---|---|---|
| Step number, frame > control | "Q1 Try the right thing", "Q2 Notice the control", "Q3 Connect it with the goal", "Q4 See progress", or "Path:" and the check | The other action, in the user's terms | What on the screen causes it, with (measured), (seen) or (assumed). For what is missing: where you looked | The level | What to change, to what |

7. **Prototype gaps:** controls that are drawn but not linked, frames that no link reaches, links that cannot be described. No severity.
8. **Questions:** what depends on something no frame shows.
9. **Not tested:** what the walk could not check, and why.
10. **Steps walked:** one line per step with its four answers: "3 Review, confirm the details: yes, yes, no, yes."
11. **Riskiest steps and test tasks:** the three riskiest steps (those with the most severe findings), each with a usability test task that would check it. Write the task as a goal, not as an instruction ("You want to stop your card being used", not "Tap Freeze"), and say what success looks like. With fewer than three findings, list those and invent none.

In the chat reply, the three most important findings are the three riskiest steps, each with its test task.

You may end with: "Next, if you have it: `/uxg-research-plan` for a usability test plan with these tasks."

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

**FigJam.** Walk a flow diagram the same way: a box is a step, a connector is a link. Read the board with `get_figjam`, when you have it. A diagram in a `UX Flow` section may be the target: you walk the flow it shows. Answer questions 2 and 3 only where the step names the control and its label. Otherwise write "Not tested: no screen yet". Questions 1 and 4 and the path checks apply.

**Make.** Walk the running preview step by step if you can operate it. If you cannot, read the code for the screens, the routes and the controls, and say that you did not see it run. Change no code.

**Slides.** A deck is not a flow. Say that this skill walks the frames of a flow, a prototype or a flow diagram, and stop.

## Example

Request: the user selects five linked frames (`Home`, `Services`, `Pick a time`, `Confirm`, `Booked`) and types `/uxg-walkthrough as a new customer who wants to book a haircut for Friday`. The report on the canvas, with its findings as rows of the table:

```
UX Walkthrough - Book a haircut
5 frames, from the prototype links, the layers and one screenshot per frame.
Cognitive walkthrough (heuristic method). Predictions to confirm with real users, not user evidence.
Prediction: This user can reach "Booked", but may give up on "Pick a time" and has no way forward when the chosen time is gone.
Task and user: book a haircut for Friday. A new customer who knows the goal, not this salon's terms.
Path: Home > Services > Pick a time > Confirm > Booked, from the prototype links.
| 4, Pick a time > "Continue" | Q2 Notice the control | Chooses a time, waits, thinks the app is stuck | The button starts at y 960 (measured) and the first view ends at 844, the height of the other frames (assumed). Nothing shows that the screen goes on (seen) | High | Keep "Continue" fixed at the bottom of the screen |
| 5, Confirm > "Confirm" | Path: errors and recovery | Taps "Confirm" again, or leaves | Nothing shows what happens when the time is no longer free (looked on the page, in the variants and in the prototype). Nielsen 9 | High | Add "Confirm / Time taken" with a way back to "Pick a time" |
Prototype gaps: Confirm: the back arrow is drawn but not linked.
Questions: Is the booking also sent by email or text? No frame shows it.
Not tested: scrolling, transitions, timing, keyboard and screen reader use.
Steps walked: 1 Home, start a booking: yes, yes, yes, yes. (one line per step)
Riskiest steps and test tasks:
- Step 4. "You want a haircut this Friday afternoon. Book it." Success: reaches Confirm without help.
- Step 5. The same task, with the chosen time shown as taken. Success: chooses another time and books it.
```

## Edge cases

- **One frame with no links out:** walk the steps on that frame and say that one frame is not a flow.
- **Several tasks:** walk them one at a time, each with its own findings, in one report.
- **A whole page or file:** say how many frames it holds, and ask before you read them.
- **More than 8 frames in the target:** they are one flow, so ask once whether to read them all (Working in Figma, rule 1). Then read their structure and links, and take screenshots only of the frames on the path of the task. Say how many frames you did not walk.
- **The screens are flattened images:** you cannot read labels from layers, so mark every answer (seen).

## What this skill does not do

- It is not user research or a usability test. It cannot say what real people do.
- It does not change the design or the prototype.
- It is not an independent review of a design you made yourself. Then it says so in its first sentence.
- It does not run the prototype or judge transitions, scrolling, timing or real data.
- It does not review each screen against a full checklist, audit accessibility or check every state.
- It does not comment on the number of steps. Only when the user asks, count them and question each one: can it be removed, merged or defaulted?

{{shared:footer}}
