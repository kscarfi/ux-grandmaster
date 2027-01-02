---
name: uxg-brief
description: Frames a design problem with a few questions, one at a time, plays it back, and writes a one-page brief on the canvas before anything is drawn. Use when a request to design, redesign or improve something leaves the users, the problem or the success measure unclear, or when someone asks for a brief.
---

# Frame the problem and write the brief

A screen built on the wrong problem is waste, however good it looks. The user gets a problem statement and a success metric that they confirmed, then a one-page brief on the canvas. This skill draws nothing.

## When to use

- A request such as "redesign our onboarding", "design a transfer screen" or "make the dashboard better" leaves the users, the problem or the success measure unclear.
- Someone asks for a brief, a problem definition or design requirements, or shares a PRD or a ticket to turn into one.
- Not for: designing the screen itself (`/uxg-design` if you have it). Ideas or directions to compare, and questions about data, research, copy or metrics, do not need a brief first.

{{shared:working-in-figma}}

## Rules

1. **Nothing is drawn.** Do not design, sketch, list components or write code during framing. Not even a "quick first draft". This skill ends with the brief.
2. **Ask, then wait.** Ask the most important unknown first, wait for the answer, then ask the next. This skill waits for the answer: silence is no reason to go on. Only the two cases in Without answers let you go on.
3. **It can start from the request alone.** A brief needs no selection, so do not ask for one.
4. **Keep facts and assumptions apart.** Write as fact only what the user, the framing or a source you have read says. What you add about the users, the cause of the problem or how the product works today is an assumption: label it where it stands, in every section, or make it an open question. Name a source only as it was given to you: a number from a message is the user's number, not a report you checked. A number, a research finding, a user quote or a persona that nobody gave you is never a fact.
5. **The problem, not the solution.** A brief is a contract about the problem, not the solution. The problem part should not name a solution. "Users need a new button" is a solution; "users cannot find how to freeze their card" is a problem.
6. **Two gates.** After the play-back: "Move on only when the user confirms the problem statement and the success metric." After the brief: "No design work starts until the brief is approved." Say which gate is open: "Open gate: the user confirms the problem statement and the success metric." or "Open gate: the user approves the brief."
7. **About one page.** Someone who reads only the brief should be able to design the right thing. Keep the whole brief to about one page. Link to detail instead of copying it in: name the frame, board or document.

## Steps

### 1. Size the request

- **Quick fix:** one label, one color, one spacing value or one small addition to an existing screen, with an obvious goal. No interview, no plan, no talk about the process. Say in one line that it needs no brief, and stop.
- **Single screen**, and the user already gave who it is for and what success means. Skip the interview. After step 2, state your assumptions in one line and play it back.
- **The user's own finished design**, to build or hand off. Do not frame it again. Say so and stop.
- **Full project:** a new product, flow or redesign, or a request to design or improve something where the users, the problem or success is unclear. Go through every step. When the scale is unclear, choose this one. One question costs less than a wrong screen.

### 2. Read before you ask

Do not ask for anything you can find. Look in this order, and stop when the seven topics of step 3 are covered.

1. **The user's messages** in this chat.
2. **What the user attached or linked:** a PRD, a ticket, notes, data. What it answers for the seven topics is known, with that document as the source.
3. **Names only:** the file and its pages, then the top-level frames and sections on the page the user is on (`get_metadata` when you have it), and the spec documents there when you can see them. Read what is named `UX Brief …` or has "brief" in its name. Other `UX …` names are earlier results: read those that bear on the request, as sources. Read no other frame that is not selected.
4. **The selection**, when there is one: the frame names, the visible text and one screenshot per frame. Write what you take from it as "In the file: …", because a frame shows a design, not how the live product works.
5. **Open comments on the selection** (`get_comments` when you have it).

### 3. Ask one question at a time

Start the first reply with one line on what you found and what is missing, then the first question. Always allow a free answer next to the options. Work through these topics in roughly this order, skipping what is already known:

| Topic | Example question |
|---|---|
| Who | Who uses this, and in what situation? Are there groups with different needs? |
| Job | What are they trying to get done when they reach this? |
| Problem and evidence | What is going wrong today, and how do you know? (data, support tickets, research, a hunch) |
| Why now | Why is this a priority now? What happens if nothing changes? |
| Constraints | Platform, design system, deadline, regulation, technical limits, things that must not change. |
| Success | How will we know it worked? Which number moves, by how much, by when? |
| Scope | What is in, what is explicitly out? |

Stop when the play-back can be filled in; four to six questions is typical. If the evidence is only a hunch, say so kindly and note that the first step may be research, not design.

### 4. Play it back

Write the framing in chat in this shape and ask the user to correct it. Keep it short.

> **Problem.** [Product] is meant to help [users] [do the job]. We see [the problem], based on [evidence]. This causes [the cost to users and to the business].
>
> **Goal.** How might we [outcome for the user] so that [measurable change]?
>
> **Success metric.** [Metric] moves from [baseline] to [target] by [date]. Guardrail: [metric that must not get worse].
>
> **Constraints.** [list]
>
> **Out of scope.** [list]
>
> **Assumptions to test.** We believe [assumption]. We will know we are right when we see [signal].

- Fill [evidence], [baseline], [target] and [date] only with what the user or a source gave. When you have no evidence, say it is an assumption. A number nobody gave is "not known yet" and becomes an open question.
- The assumption format follows the hypothesis statements in Jeff Gothelf's *Lean UX*.
- End with the line of the first gate and one question: are the problem statement and the success metric right? Say that the one-page brief comes next, unless the user wants the framing only.

### 5. Write the brief

After the first gate, write the brief to the canvas with the status `Draft` (see Output). Keep the ten section names and their order.

| Section | Write |
|---|---|
| 1. Problem | The confirmed problem statement and goal from the play-back, with its evidence. |
| 2. Users and context | Who, in what situation, on which devices, with which constraints (skills, stress, accessibility needs). |
| 3. Jobs to be done | "When [situation], I want to [motivation], so I can [outcome]." |
| 4. Evidence | The insights that matter, each with its source and its confidence: high, medium or low, and why in a few words. No evidence: "None yet". |
| 5. Success | Primary metric with baseline and target; guardrails. |
| 6. Constraints | Platform, design system, technical limits, legal and regulatory needs, deadline. |
| 7. Scope and Out of scope | What is in. What is explicitly not part of this work. Always both lists. |
| 8. Principles for this work | Three or four tie-breakers, for example "Honest numbers over a clean look". |
| 9. Risks and assumptions | What could make this wrong, written as testable assumptions in the "We believe" form of the play-back, each with "Revisit when [what would change it]". |
| 10. Open questions | Each with an owner: a person or a role the user named, otherwise "Owner: to name". |

For section 6, read which libraries are added to the file (`get_libraries` when you have it).

These labels are this skill's own, and they must be visible in the brief itself, not only in chat. In a brief, `Assumption:` stands in place of the mark (assumed) of Report frame.

- **`Assumption:`** as a bold word at the start of every assumed line, in every section. Section 9 needs none: its "We believe" form says it.
- **The source** after every number and every finding, as it was given: "(user, in chat)", "(attached PRD)" or "(in the file: `Transfer / Default`)".
- **"Not known yet"** for a problem, baseline, target or date that nobody gave. Each is also an open question.

### 6. Get it approved

Show the brief in short parts (problem and users first, then success and scope, then the rest) and ask for corrections after each. Revise until the user approves it. If the user wants to move faster, agree on the problem, success and scope sections at minimum, and mark the rest as open.

The frame holds the whole brief, so give each part in a few lines in chat, starting in the reply that reports the new frame. With no frame, give each part in full. If the user approves it all at once, accept that. Put each correction and the new status into the frame, in place, as Writing to the file allows for a result you made in this conversation.

The status is a label and one sentence. Add "by <name>" only when the user gave a name.

- `Draft`: "Problem statement and success metric confirmed in chat. The brief is not approved." In a case of Without answers, write instead: "Not approved. Built on assumptions."
- `Approved`: "Approved in chat on <date>." With only the minimum agreed: "Problem, success and scope approved in chat on <date>. The other sections are open.", and "(open)" after each open section name.

## Without answers

- **The user wants to skip the questions** ("just design it", "go with your assumptions"). Respect that and stop asking. State your assumptions about users, job and success in three lines, mark them as assumptions, and continue: in the same turn, write the brief as `Draft` from what you have. What the user already answered stays a fact. Then, in place of the parts of step 6, ask once for the minimum of the second gate: the problem, the success metric and the scope. Say that a design made from this draft rests on assumptions until they are confirmed.
- **Nobody can answer**, because the request or an automated run says so. Do not invent answers. Write the questions you would ask as the open questions, state the assumptions you use instead, and write the brief as `Draft`. Add to the reply: "Keep the design minimal until these assumptions are confirmed."
- **In both cases** nothing is confirmed. In section 1, mark each part nobody gave as `Assumption` or "Not known yet". Each assumption you stated also goes in section 9, with its "Revisit when".
- **A question without an answer yet is not such a case.** Write the question in your reply and stop there: the person may answer later, and a design built on guesses costs them more than the wait.

## Output

**On the canvas:** one frame named `UX Brief - <project>`, built as Report frame says. `<project>` is the product or feature in the request. Write the content in the user's language. The content is the status, then the ten sections with their numbers and names, as headings with short lines. Nothing goes on the canvas before the first gate, except in the two cases of Without answers.

**In chat:** the short reply that Report frame describes, plus the status, the number of lines marked `Assumption` and, until the brief is approved, the line of the second gate. When the evidence is a hunch or missing, add the line about research from step 3.

End with at most one line that starts "Next, if you have it:", the first that fits:

- The user skipped the questions to get a screen: `/uxg-design` for the screen.
- The evidence is a hunch or missing: `/uxg-research-plan` to plan research on the problem first.
- The brief is approved and the work has several steps: `/uxg-flow` to map the flow.
- The brief is approved: `/uxg-directions` to compare directions.

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

**FigJam.** Same questions, play-back and gates. Read names first: the sections of the board (`get_figjam` when you have it), then the sticky notes of a section only when the user selected it or its name bears on the request. The result is one section named `UX Brief - <project>` with the status and the ten parts as text. In parts 9 and 10, each assumption and each open question is one sticky note for the team to sort: yellow for questions, one other color for assumptions, the owner on each question.

**Slides and Make.** Same questions, play-back and gates. The brief is given in chat, as Report frame says: add that the user should keep it for the prompts that follow. In Make, use it before the first build prompt and write no code.

## Example

Shape only. In Figma Design, with nothing selected and no brief in the file: `/uxg-brief design a money transfer screen for our banking app`.

First reply:

> No brief on this page. Users, problem and success are open.
> Question 1. Who uses this, and in what situation? (a) Personal customers who send money to people they know, on their phone. (b) Business customers who pay suppliers. (c) Both, with different needs. Or describe them.

The user answers "a". The second reply asks one question, about the job. The user writes "just go with your assumptions". Third reply, after the draft is on the canvas:

> - Users: personal customers who send money to people they know, on their phone (your answer).
> - Assumption: the job is to pay a person they know and see that the money arrived.
> - Assumption: success means that more started transfers are completed. Baseline and target: not known yet.
>
> Added `UX Brief - Money transfer`, status `Draft`, built on assumptions: 7 lines are marked `Assumption`. There is no evidence for the problem yet, so the first step may be research, not design.
> Open questions: 1. What goes wrong with transfers today, and how do we know? 2. Which number should move, by how much, by when? Owner: to name.
> Open gate: the user approves the brief. Are the problem, the success metric and the scope right? Until then a design made from this draft rests on assumptions.
> Next, if you have it: `/uxg-design` for the screen.

## Edge cases

- **No request text.** A selection is then the subject: start with the first open topic. With nothing selected, read the names as in step 2, then ask what the brief is for, and stop.
- **A brief for this project already exists.** Read it and do not start over. Check it against the seven topics and the ten sections, say what is missing or still an assumption, and ask about the most important gap. Its status is a record: see What the user decided in Writing to the file. Before you write, ask whether to change that brief or put a new version beside it.
- **The user wants the framing only.** Stop after the first gate. Put the confirmed play-back on the canvas under the same frame name, with the status `Framing only`: "Problem statement and success metric confirmed in chat on <date>. No brief written."
- **Names.** Collaborators can see the chat and the canvas. Write customers and research participants as roles or codes such as P1.
- **The user asks for a decision log.** Write each entry as Decisions worth keeping in Writing to the file says: one for each decision the user made in this chat, and one for each assumption you stated, with its "Revisit when" as what would change it. The request is the user's yes to keeping it in the file: with no `UX Decisions - <project>` frame on the page, add one as a notes frame.

## What this skill does not do

- It does not design, sketch, list components or write code.
- It does not check the evidence or do research.
- It does not hold the gates outside this chat. A later request can still start a design before the brief is approved.
- It does not decide who may approve. "Approved" means only that the user said so in this chat.

{{shared:footer}}
