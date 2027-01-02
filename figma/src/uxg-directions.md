---
name: uxg-directions
description: Lays out two to four really different directions for a screen, feature or flow side by side as rough sketches, each with a real downside and a first test, then records the user's choice. Use when the user asks for ideas, options, concepts or directions, or before a new feature or flow is designed.
---

# Explore different directions

The user gets two to four directions that differ on one named decision, side by side on the canvas as rough sketches with real words. Each one has a real downside and the first thing to test. The user chooses, and the choice is recorded with its reason. This skill does not design any direction in detail.

## When to use

- The user asks for ideas, options, concepts or directions for a screen, a feature or a flow.
- A new feature or flow is about to be designed and there is only one idea so far.
- Not for: one idea designed in detail, with the library and every state (`/uxg-design` if you have it). Layout, style or wording variants of one idea are not directions.

{{shared:working-in-figma}}

{{shared:reading-a-design}}

## Rules

1. **Different ideas, not different layouts.** "The first idea is rarely the best one, and three versions of the first idea are still one idea. Diverge on purpose, then let the user converge." The directions differ on one axis (see The axis). If you can tell two directions apart only with layout words (position, size, order, card or list), they are one direction. Merge them.
2. **Low fidelity.** "Keep it low fidelity: words, flows and rough wireframes, not polished screens. Polish makes people judge the finish instead of the idea." On the canvas this means grey boxes and real words: no brand color, no images, no library components. A sketch is a note, not a product screen: it takes the neutral style that Writing to the file gives to notes, and guidance to build screens from the library is not about it.
3. **The gate.** "Ask the user to pick a direction, combine specific parts, or ask for another round. Do not design one direction in detail before they choose." The choice is the user's. When the request says "and build the best one", show the directions, recommend one and stop at the gate.
4. **No rigged votes.**
   - "Do not make one direction obviously weaker to push another."
   - "You may recommend one. Say why, and what you would lose by choosing it." The recommendation goes in chat, not on the canvas.
   - "A hybrid is fine as a fourth option only if it is a real direction, not 'all of the above'."
5. **Judgment is labeled and evidence is never invented.** "Works best for" is your judgment unless the brief or the user gave research for it. Never present a number, a research finding or a user quote that nobody gave you as a fact. Names, amounts and dates in a sketch are sample data. A fact that a direction depends on and that you do not have (a legal rule, what the backend can do) goes under "To confirm".
6. **It can start from the request alone.** A feature with no screen yet needs no selection: the request names the subject. Take size, language and formats from one product screen on the page the user is on, the one closest to the subject, and name it in the reply.

## Steps

1. **Find the subject and the goal.** The subject is the selected screen or flow, or the feature the request names. For the goal, look in this order: the user's message; attached files; a frame, section or spec whose name starts with `UX Brief` or contains "brief"; the page and file names; open comments on the target. From a brief take the problem, the users, the success metric, the constraints and what is out of scope. In a brief, a line marked `Assumption:` or "Not known yet" is not confirmed, and nothing is when its status says "Built on assumptions". Where the message and the brief differ, the message wins, and you say so. Write the goal line: "For [who], to [what they need to do]. Success: [how we will know]." Mark what you guessed, and what is not confirmed, "(assumed)". Directions need a goal, not a confirmed brief: with none, ask for it in one question.
2. **Read what exists, and no more.**
   - The target screen: its width and height; its regions from top to bottom; its language, its terms and how it writes amounts and dates; where the subject of the goal shows today, if anywhere.
   - The places the product already has: the labels of the navigation on the target, and the names of the other top-level frames on the page (`get_metadata` when you have it). A direction that lives "inside an existing flow" must name a flow that exists.
3. **Pick the axis** and write the axis line.
4. **Write two to four directions**, each with the six parts.
5. **Put them on the canvas**, then check before you show.
6. **Reply and stop at the gate.** Then see After the user answers.

## The axis

"Find the decision that most changes the solution, and make the directions differ on it." Examples:

| Axis | Answers along it |
|---|---|
| How much the product does for the user | fully automatic, suggested, manual |
| Where it lives | inside an existing flow, a new dedicated place, outside the app (notifications, email, widgets) |
| What drives behavior | goals, rules, social comparison, rewards, defaults |
| Who it is for first | new users, power users, a specific segment |

Name the axis in one line: "These differ on how much we automate saving."

Then write each direction's answer on the axis in a few words. No two answers are the same. A direction that leaves the selected screen says so in its answer.

## The six parts

| Part | Content |
|---|---|
| Name | Two to four words. |
| Idea | One or two sentences. |
| How it feels | The main flow in three or four steps, or a rough sketch. |
| Works best for | Which users and situations. |
| Downside | A real cost: effort for users, build cost, trust, privacy, regulation, who it fails. Every direction has one. |
| What we would test first | The riskiest assumption, as "We believe … We will know when …". |

- On a canvas, "How it feels" is both: the steps in words and one sketch.
- Start "Works best for" with "Judgment:", or with its source, as in "From the brief:".

## On the canvas

In a Design file, make one section named `UX Directions - <target>`, in the place that Writing to the file gives. If you cannot make a section, use a frame with that name. With no screen, `<target>` is the feature the request names. In it:

- **Context**, one text block at the top: the goal line, the axis line, the "To confirm" items, the date when you know it, and "Rough sketches with sample data to choose from, not designs."
- **One frame per direction**, under the context in one row, tops aligned. All have one width: the sketch plus a margin. Names: `Direction A / <Name>`, then B and so on.
- **The same content in the same order in every frame:** the letter and the name; the sketch; "On the axis:" with this direction's answer; Idea; How it feels, as numbered steps; Works best for; Downside; What we would test first. The sketch is second so that the sketches line up.
- **Text:** one size, the letter and the name larger and bold. Under a wide sketch, keep the text in a narrower column so that its lines stay short.
- Size the section so that it holds everything with a margin.

The sketch:

- **One per direction:** the one moment that shows the idea. For a selected screen that is this screen, or the place a direction moves to, at the screen's width and height. With no screen to match, use a real viewport size, for example 390 by 844 for a phone, and mark it (assumed).
- **Draw it new**, from rectangles, lines and text. Do not duplicate the target: a duplicate brings its components, its colors and its finish.
- **Black text on white and light grey boxes, inside a grey outline.** No gradient, shadow, icon or component instance. No status bar and no other device chrome.
- **Real words where the idea is.** The region that carries the idea gets its labels, amounts and dates as the product would write them, in the target's language and formats. Every other region is one grey box with its name in it, such as "Recent transactions" or "Tab bar".

## Check before you show

Nothing generated is shown unrefined. Check what you made as Writing to the file says. Then fix what fails here and look again:

- **Axis.** The "On the axis" lines give different answers, and no two directions differ only in layout.
- **Parts.** Every direction has all six, with a real cost as its downside and its first test in the fixed form.
- **Even.** No direction has clearly more words, more detail in its sketch or a kinder downside than the others.
- **Low fidelity.** In your frames there is no component instance, no image fill and no color other than black, white and grey.
- **Words.** Read every text layer you wrote: real words in the target's language and formats, no lorem ipsum, no "Title" or "Label", and nothing that rule 5 forbids.

## Output

On the canvas: the section. In chat, a short reply in this order:

1. **Goal:** the goal line.
2. **Axis:** the axis line.
3. **Directions:** one line each: the letter, the name, its answer on the axis, and its downside in a few words.
4. **Recommendation**, if you have one: which direction, why, and what you would lose by choosing it.
5. **To confirm:** the facts the directions depend on that nobody gave you.
6. What Finish honestly asks for. With sketches on the canvas, add that they are sketches, not built from the library.
7. The gate, as the last lines of the reply: "Open gate: the user picks a direction. Pick one, combine specific parts, or ask for another round." Then name one other axis that a new round could use.

**Chat only.** When nothing goes on the canvas, item 3 is one table with a column per direction, a row for its answer on the axis and a row per part, with "How it feels" as steps in words.

## After the user answers

| The user | You |
|---|---|
| picks a direction | Record the decision. |
| asks you to detail or build one direction | That is a choice. Record the decision first. The detailed design is a new task, not part of this skill. |
| combines specific parts | Write the combination as one more direction with the next letter: its own name, answer on the axis, downside, first test and sketch. If the parts do not make one idea, say which part does not fit. Ask the user to confirm it, then record the decision. |
| asks for another round | Write new directions with the next letters, on another axis or with new answers on the same one. Never the earlier directions in new layouts. Then the gate again. |

A combination or a new round goes in a new section beside the first, with the next number as Running again says: `UX Directions - <target> 2`, then `3`.

**The decision.** Start the reply with "Gate met: the user picked [letter]. [Name]." Then log the decision as Decisions worth keeping in Writing to the file says. In this skill:

- What was decided is the chosen direction, by letter and name.
- Why is the user's reason. If none was given, ask for it once.
- The evidence type is what that reason rests on. Every type but assumption needs a source, named only as it was given to you. With none, it is an assumption.
- The options set aside are the other directions, each with the user's reason against it, or with its downside when the user gave none.
- What would change an assumption comes from the first test of the chosen direction: the result that would show the belief is wrong.

When the directions are on the canvas, the status line that What the user decided asks for goes in the context block of the section that holds the chosen direction: "Chosen: [letter]. [Name], [date]. Why: [reason]." Change nothing else in an earlier section. End with one of these lines:

- When nobody has confirmed the problem and the success metric yet (the goal line still holds "(assumed)"): "Next, if you have it: `/uxg-brief` to confirm the problem and the success metric before this direction is designed."
- Otherwise: "Next, if you have it: `/uxg-design` for the chosen direction, inside the library."

{{shared:writing-to-the-file}}

## In other Figma products

**FigJam.** Make one section `UX Directions - <target>`: the context as text, then one section per direction side by side, named as above, with the same content as text. In place of a wireframe, show "How it feels" as three or four shapes joined by connectors. Write no sticky notes yourself: leave room under each direction for the team's own.

**Slides.** Give the directions in chat. Add slides only when the user asks: one with the goal line and the axis line, one per direction with its parts in the same layout, and a last one with the gate question. Change no existing slide.

**Make.** Write no code. Three built prototypes are the opposite of low fidelity. Give the directions in chat, and stop at the gate. After the choice, the Next line becomes: "Next, if you have it: `/uxg-make` to build the chosen direction."

## Example

`Today` of a fitness app is selected, and the page has a frame `UX Brief - Activity log`. The user types "/uxg-directions people stop logging after the first week". A good reply:

> **Goal:** For new members (from the brief), to keep logging after the first week. Success: more members still log in week four (assumed).
> **Axis:** These differ on what brings people back to log.
> **A. Weekly target:** a goal the member sets. Downside: people who fall behind early give up.
> **B. Friends' week:** comparison with friends. Downside: shows activity to others, and fails members with no friends in the app.
> **C. Logged for you:** a default, filled from the phone's step count. Downside: needs a health data permission, and a wrong number costs trust.
> **Recommendation:** C. It asks the least of people who have already stopped. You lose the moment in which a member chooses to be active.
> **To confirm:** whether the app may read step data on each platform.
> Created: section `UX Directions - Today` with `Direction A / Weekly target`, `Direction B / Friends' week` and `Direction C / Logged for you`, right of `Today`. Sketches with sample data, not built from the library.
> Open gate: the user picks a direction. Pick one, combine specific parts, or ask for another round. A new round could differ on who it is for first.

## Edge cases

- **Layout, style or wording variants are asked for**, such as "three versions of this card". Say that these are versions of one direction. Ask whether the idea is already chosen. If it is, this is a design or copy task and not this skill.
- **The user names the options**, such as "guest checkout or account first". Use them as the directions, name the axis they differ on and give each the six parts. If two are one idea in two layouts, say so. You may add one direction with another answer on the axis, marked as yours.
- **More than four are asked for, or only one.** Give the four that differ most and offer another round. One direction is not a comparison: give at least two.
- **A constraint in the brief rules a direction out.** Leave it out, or keep it and name the broken constraint in its Downside. Never hide it.
- **Several frames are selected.** They are one subject: a flow, or one screen in several states. Each sketch shows the step where the directions differ most. Read the details of the steps you sketch and the names of the others.
- **An earlier `UX Directions` section for this target is on the page.** Read its directions and do not repeat them. Put yours in a new section with the next number, and continue its letters. A "Chosen:" line in it is a record (see What the user decided): name that choice in the reply and ask there, once, whether it still holds.
- **Only a `UX ` frame is selected**, such as the brief. The subject is the screen or feature it names.
- **Nothing is selected and the request names no subject.** Ask what the directions are for, in one question, and stop. Offer the subject of a `UX Brief` on the page as the first option.

## What this skill does not do

- It does not design a direction in detail: no library components, no states, no final copy.
- It does not test anything. "Works best for" is a judgment, and the first test is a plan, not a result.
- It does not frame the problem or write the brief. It states its assumptions and goes on.

{{shared:footer}}
