---
name: uxg-present
description: "Plans a design presentation from the real screens: the ask, the story, a time plan that adds up, numbers with their sources, then a one-pager or a deck. Use when the user must present, pitch or defend a design, needs a decision or approval, runs a design review, or writes a stakeholder update."
---

# Present design work

"A presentation is a design for an audience. Decide what you need from them, then show only what gets you there." The user gets the ask in one sentence, the story on their own screens, a time plan that adds up, labeled numbers, the questions to expect, and a one-pager or a deck. This skill never invents a number, an option nobody explored or a user test that did not happen.

## When to use

- The user must present, pitch or defend a design and needs a decision, an approval or feedback from the room.
- A design review or crit needs an agenda that ends with decisions and owners.
- Someone wants a short written update on design work.
- Not for: sorting feedback that people already gave, before or after the meeting (`/uxg-feedback` if you have it), judging the design itself (`/uxg-critique` if you have it), or a portfolio case study for a job interview (`/uxg-case-study` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

## Rules

1. **The ask comes first.** Know what the user needs from the audience: "A decision, feedback on something specific, awareness, or approval. Say it at the start." The ask opens every outline and every deck, and it closes them, "with the decision needed and by when".
2. **The minutes add up.** "When there is a time slot, give each part its minutes, keep a fifth to a third of the slot for questions, and add the minutes up before you hand the outline over. When the sum is over the slot, cut a part, not the questions."
3. **Honest numbers.** "Show numbers with their source and uncertainty; never present a guess as a measurement. A number that is not from the user, not from a source you read and cite, and not from a tool you ran on their data is marked as an assumption, durations and sample sizes included. A check that ran on assumed numbers has not passed: say what it needs." Invent no revenue, saving, cost, lift or sample size, and quote no statistic from memory.
4. **Show only what exists.** "Real screens with real copy and data": duplicates of the user's frames, never redrawn, and no "before" screen that is not in the file. No option that nobody explored. No "tested with users" unless the user or the file gives the test. A walkthrough or a critique by an AI is a heuristic review: call it that, never user research.
5. **One idea at a time, in the user's order.** "One idea per slide or section. Use the user's journey as the order."
6. **Compress for executives.** "For executives, compress to one slide or a short memo: problem, recommendation, impact on the metric, cost and risk, decision needed."

## Steps

1. **Choose what to make.** To present, pitch or defend: the outline, then the one-pager or the deck. For a review or a crit: the outline and the review agenda. For a status report: the written update.
2. **Get the screens and the ask.** Both are needed: ask for a missing one, the screens first. A written update, or an outline the user wants without screens, can start from the request alone: say that no screens were read.
3. **Read the file** as "What the file gives you" says.
4. **Answer the three questions** under "Before building". Then ask at most one more question before the outline: who is in the room, when nobody said. Else, when the ask is a decision or an approval and neither the message nor the file gives a number about the problem, a result or the cost: "Which numbers do you have, and where are they from?" State the rest as assumptions.
5. **Write the outline** in chat from "The six parts" and "Numbers", with minutes when there is a time slot.
6. **Build** what "Output" gives for this audience and product, unless the user asked for the outline only.
7. **End with one question:** the one whose answer would change the plan most, usually the first line under "To confirm".

## Before building

**1. Who is in the room, and what do they care about?**

| Audience | Cares about |
|---|---|
| Executives | outcomes, risk, cost, time |
| Product | goals and trade-offs |
| Engineering | feasibility and scope |
| Designers | craft and rationale |

Take who decides from the user, or write "to name". In a mixed room, build for the one who can give the user what they need.

**2. What do you need from them?** One of the four kinds in rule 1. Write the ask as one sentence the user can say: what is needed, from whom, by when.

**3. What stage is the work?** "Early ideas invite direction; near-final work invites detail. Tell the audience which kind of feedback helps now." Not said: judge from the ask and the frames and mark it "(assumed)". A request for approval to build means near final.

## What the file gives you

| For | Read | Then |
|---|---|---|
| The order of the story | The order the user gave. Else the order that the prototype links between the frames give (`get_interaction_context` when you have it). Else the reading order of the page. | Say which order you used. |
| What happens on each screen | One screenshot per frame and its visible text: the title, the main action, amounts, dates, messages. | Write one line per frame: what the person does here and what they get. |
| Real copy and data | Placeholder text: "Lorem ipsum", "Label", an amount of 0.00, the same name on every row. | List the layers under "Fix before you show". Do not fix them. |
| Where a number meets the design | The layers that show what the number is about. For tickets about fees: each text layer that shows a fee, and the step where the fee first appears. | "The fee first appears in `Review` (measured)." Or say that these frames do not show it. |
| The problem, the success metric, what was considered, open questions | Attached files. Frames, sections or specs whose names start with `UX Brief`, `UX Measurement`, `UX Directions` or `UX Decisions`, or contain "brief". Frames named `Direction A / …`. Open comments on the frames (`get_comments` when you have it). | Not there and not in the message: the problem and the metric are "To confirm", and part 3 is left out with "No earlier directions found in the file." Invent no metric and no option. |

Mark how you know a thing: (measured) for what the layers say, (seen) for what the screenshot shows, (assumed) for the rest. A number takes its label from "Numbers" instead.

## The six parts

| # | Part | What goes in | In a deck |
|---|---|---|---|
| 1 | The ask | One sentence, then the kind of feedback that helps now. | First slide. |
| 2 | The problem and why it matters | The evidence and the success metric. | One slide. |
| 3 | What we considered | Briefly, and why this one. Only what the file or the user shows. | One slide, or none. |
| 4 | The design | "Walked through as a user story on real screens, not a component tour." Open with who the person is and what they came to do. | One slide per step: a large duplicate of the frame, and one headline that says what the person does or gets. |
| 5 | Risks, trade-offs and open questions | Stated plainly. What the numbers do not show goes here, and for a decision the cost. | One slide. |
| 6 | The ask again | The decision needed and by when. | Last slide. |
| | Questions | Inside the slot, never after it. | The prepared answers, as backup slides after the last one. |

For executives the first slide is the one-pager. It holds parts 2 and 5, so they get no slide of their own.

Time:

- Questions get a fifth to a third of the slot. For 15 minutes that is 3 to 5 minutes, so the talk has 10 to 12.
- Write the sum out: "Talk 1 + 2 + 4 + 3 + 1 = 11. Questions 4. Total 15 of 15." Backup slides do not count.
- Over the slot: say which part you cut. The ask is never cut.
- No time slot: give no minutes. Keep the outline to at most 8 main items, one of them for questions, and put the length of the meeting under "To confirm".

## Numbers

Every number, in the outline and on a slide, carries one of these labels and its source:

| Label | When | Say with it |
|---|---|---|
| **From the user** | The user gave it in this chat. You did not check it. | Its period, and the system it is from or "system not named". |
| **From a source** | You read it in an attached file, a frame or a comment. | The source and its date. |
| **Computed** | It follows from given numbers. | The calculation. |
| **Assumption** | Everything else. | What would replace it. |
| **To confirm** | The audience will ask for it and nobody gave it: the cost to build, the value in money, the date of the decision. | Who can give it. Leave the place marked. |

- "A change in points is not called a percentage change (7 points is not "7% fewer")." The Example shows both.
- One month is one month. A year or a trend made from it is an Assumption.
- A count is not money. Without the cost of one ticket, order or hour, the value stays "To confirm". A sum built on an assumed cost is an example, not a result: say which real number it needs.
- A result is called significant only when the user or a source you read says so. Otherwise say what the check needs, such as the number of users in each group.
- A problem number does not prove that the design solves the problem. With no test, the effect of the design is "Not measured yet". You may add what would measure it, labeled as a recommendation.
- Say at least one important thing the numbers do not show, "for example the value in money, how the users were split, other markets, side effects such as refunds, or whether the effect lasts".

**Questions to expect.** "Prepare answers for the obvious objections, with evidence." Write at least two that this audience is likely to raise. For executives, for example: cost, risk, the length of the test, other markets. Each gets an answer with its evidence, or "Data needed: <what, from whom>", never a confident sentence without evidence.

## Output

**The outline**, in chat, as these lines in this order, without the empty ones: what you read and in which order; `Ask:` and `Decision needed by:`; `Room:` and `Stage:`; `Time:` as a table (#, Part, Min, Show, Say) with the sum under it; `Walk:` one line per frame; `Numbers:` and `Not shown:`; `To confirm:`, the most important first; `Questions to expect:`; `Fix before you show:`; `Created:`, or the offer of a deck; `One question:`.

**The one-pager**, for executives: one frame of 1920 by 1080 named `UX Presentation - <target> / One-pager`.

- Top: the ask in one sentence, the largest text on the frame.
- Left: the five blocks of rule 6 in that order, each under its label. A block without evidence says so: "Not measured yet" or "To confirm".
- Right: one duplicate of the frame where the main number meets the design, or else of the step with the main action, scaled in proportion to fit, with its name under it.
- Bottom: the label and source of each number.

The user then walks the story on the real frames, in the order of the outline. When you add nothing to the file, give the five blocks in chat as a short memo.

**The deck**, only when the user asks for a deck or slides: the slides of "The six parts". Each is a frame of 1920 by 1080 named `UX Presentation - <target> / 01 The ask` and so on. For an audience other than executives, when no deck was asked for, the outline is the result. Offer the deck with its size, as in: "Say 'build the deck' and I add 9 slides beside the frames."

Every slide, the one-pager included: few words in large type. In Design, slides take the neutral style that Writing to the file gives for reports. The first slide says "Screens as of <date>", because duplicates go stale when the design changes. Never guess the date: without one, write "Screens as of: to confirm". A duplicate on a slide keeps its frame's name and changes in scale only: when you check a slide, fix only your own text and layout. On a later run, the number that Writing to the file asks for goes right after the target, as in `UX Presentation - Checkout 2 / One-pager`.

**The review agenda**, on one frame of the same size named `UX Review agenda - <target>`: "Set the scope ("feedback on the flow, not the visual details"), name a facilitator and a note taker, ask each person for their top concern, and end with decisions and owners." Take the scope from the stage, and the names from the user or write "to name". After the roles come the parts of the outline with their minutes. Decisions and owners are empty rows for the room: Decision, Owner, By when. The top concerns and the decisions are the questions part of the slot.

**The written update**, in chat only: "what changed, what was decided, what is blocked and what you need, in five lines or fewer", and where the detail is: a link to the frame when you have one, else its frame and page name. Each line comes from the user or the file. Where neither says, write "to confirm".

{{shared:writing-to-the-file}}

## In other Figma products

**Slides.** Here the deck is the result, with no need to ask for it. Build the slides of "The six parts" as real slides, for executives too. Read the deck first: its slides in order, their text and notes, and a screenshot of the ones you will match.

- A deck that already has slides keeps them: "Never delete existing slides to rebuild them." Add the new slides at the end or where the user says, in the deck's own style. An empty deck takes the neutral style that slides take in Design, unless the user names a template or a deck to match.
- The screens live in a Design file. Read them from the link or the attached file (`get_design_context` and `get_screenshot` when you have them). Nothing linked: ask for the link.
- Put each screen on its slide as a duplicate or an image of the frame. If you cannot, leave a marked empty place with the frame's name, and list the frames for the user to paste.
- Speaker notes, when the deck is presented live or the user asks for them: only on the slides you add, as short lists, not a script: the minutes of the part at its first slide, what to say, the source and limits of each number, the question to expect there.

**FigJam.** Build the review agenda as one section named `UX Review agenda - <target>`: the agenda as text, a zone where each person adds one sticky note with their top concern, and a table for decisions and owners. For a talk, give the outline in chat.

**Make.** Give the outline in chat only. The screens are the preview.

## Example

Four frames in the section `Checkout` are selected. The user types: "/uxg-present on Thursday to the CFO and the COO, 20 minutes. The new design cut drop-off at payment from 34% to 27% in a two-week test with 4,200 users. I need their OK to roll it out to all markets, which costs 6 weeks of two engineers." The reply, shortened:

> Read 4 frames in prototype order: `Cart`, `Delivery`, `Payment`, `Done`. No earlier directions found in the file.
> Ask: "We need your OK today to roll the new checkout out to all markets. It costs 6 weeks of two engineers." Decision needed by: Thursday.
> Room: executives. Stage: near final (assumed), so a yes or a no helps now.
> Time, as a table: the ask 1, the problem and the test result 4, the four frames 4, cost, risk and open questions 4, the ask again 1. Talk 1 + 4 + 4 + 4 + 1 = 14. Questions 6. Total 20 of 20.
> Numbers: drop-off at payment 34% to 27% (From the user: two-week test, 4,200 users, system not named). Computed: 7 points, about 21% fewer people leaving at this step, not "7% fewer". Computed: 6 × 2 = 12 engineer-weeks. Not shown: the value in money, how the users were split, whether the effect lasts.
> To confirm: the markets the test ran in; the value of one completed order (finance).
> Questions to expect: "Will it hold in every market?" Data needed: the test markets. "Is two weeks enough?" Data needed: whether they were normal weeks.
> Created: `UX Presentation - Checkout / One-pager`, right of `Done`.
> One question: in which markets did the test run?

## Edge cases

- **No numbers at all.** Claims about size or effect are "To confirm", the one this audience cares about most first.
- **More frames than steps.** With extra frames or several states of one screen, show one frame per step that carries the story and say which you left out. With more than 8 frames, ask once as rule 1 of Working in Figma says. Then read the names and the structure of the frames you take, and take screenshots only of the ones you show.
- **The user comes back with the decision.** Log it as "Decisions worth keeping" in Writing to the file says.

## What this skill does not do

- It does not judge or change the design.
- It does not produce evidence: no test, no measurement, no forecast of money.
- It knows nobody's role beyond what the user says, and it does not decide for the audience.
- It does not export, send or post the deck.

{{shared:footer}}
