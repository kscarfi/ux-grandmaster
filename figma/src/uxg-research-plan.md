---
name: uxg-research-plan
description: Writes an interview guide, a usability test plan for the selected flow, or a survey, with a screener, consent wording and honest limits. Use when the user asks for a research plan, a usability test plan or script, an interview guide, a screener or a survey.
---

# Plan user research

The user gets a plan for research with real people: an interview guide, a usability test plan tied to the frames of the selected flow, or a survey, with who to recruit, the consent words, a note-taking sheet and what the study cannot show. This skill plans. It runs no session and never writes a participant's answer.

## When to use

- The user selects a flow or a prototype and asks for a usability test plan or test tasks.
- The user names a topic and asks for an interview guide, a screener or a survey.
- Not for: research from published sources (`/uxg-desk-research` if you have it), or insights from session notes (`/uxg-synthesis` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

## Rules

1. **A plan is not research.** "You can draft guides and analyze transcripts. You cannot interview people. Never present simulated answers as user research." Write no participant's answer, quote, result or finding into the plan, not even as an example: an invented answer on a research board is read as data. Every plan carries this sentence as its status line: "Plan only. This study has not been run. Nothing in this plan is a finding."
2. **Start from the question and the decision,** in one sentence: "<question>, so we can decide <decision>." Cut every task and question that does not serve it.
3. **A fixed number is a budget, not a rule.** Say why: "stop when new sessions stop adding new themes, and treat any fixed number as a budget, not a rule". Never state or imply that a handful of sessions gives percentages or proves demand.
4. **No research without informed consent.** Every plan holds the consent words. Never write that a plan complies with a law.
5. **Codes, not names.** Participants are P1, P2 on everything you write. Say once in the reply: "Participants appear as codes, not names, in everything I wrote. The chat and the canvas can be visible to everyone who works in this file."
6. **Invent no number.** A session length, an incentive, a retention time or a count of participants that nobody gave is "To confirm". Mark anything else that nobody gave "(assumed)".

## Steps

### 1. Choose the kind of plan

| The user wants to learn | Kind |
|---|---|
| Whether people can do a task with this design, and where they get stuck | Usability test of a flow |
| What people do today, why, and what gets in their way | Interviews on a topic |
| How many people do, have or choose something | Survey |

Surveys are "only for questions of "how many"". When the kind the user named does not fit the question, say so in one line, name the kind that fits, and follow the user's choice. When the user named no kind, choose it from this table and mark it "(assumed)": a selected flow with no other words means a usability test.

### 2. Collect the intake

Look in the user's message, attached files, a frame, section or spec whose name starts with `UX Brief` or contains "brief", earlier `UX ` results on the page, the page and file names, and the open comments.

- **The question and the decision.** For a usability test of a selected flow, the question is whether these people can do the task, and where they get stuck. With no decision given, write one, marked "(assumed)", and do not ask. In every other case with no decision given, ask one question before you write: "What will you decide with what you learn?"
- **Who takes part, how many, how long, where and when.** When missing: criteria for who, marked "(assumed)", and the rest "To confirm".
- **What is tested:** the selection. Interviews and a survey need none: this skill can start from the request alone, and the topic is then the target.

### 3. For a usability test, read the flow

| Read | Write in the prototype check |
|---|---|
| Frame names and positions, and the prototype links (`get_interaction_context` when you have it) | **Path:** the frames in order, where the order comes from, and "Linked from start to end" or the step where the links break. With no links, or none you can read: "Prototype links: none" or "not read", the order from names and position, marked "(assumed)", and a note that the moderator changes the screen by hand. |
| The controls in each screenshot, against the links | **Prototype gaps:** controls a participant is likely to try that are drawn but not linked: back, close, edit, the other rows of a list. Links not read: "Not tested: the links could not be read". |
| The text of titles, labels and filled fields | **Fixed data:** fields drawn already filled, and lists where only one row is linked. Keep the names, amounts and dates, and the words on the controls. |
| The page, the variants and the overlays | **Not in the file:** states the task can reach that nothing shows: a wrong entry, no connection, loading, an empty list. Never write that the test covers them. |

### 4. Write the plan and check it

Write the parts listed in Output. Check every task and question against the sections below, and rewrite what fails before you show anything.

## Usability test plan

Write one task for each goal that the flow shows from a start frame to an end frame. Do not pad: a flow with one goal is one task, however many frames it has. One task is one block with these lines:

| Line | What to write |
|---|---|
| Task | What the moderator reads out: "tasks written as goals, not instructions ("You want to stop your card being used" rather than "Tap Freeze")". Give a short situation and the details the prototype needs, from the fixed data. Do not use the words on the buttons or in the screen titles. |
| Start and end | The start frame and the frame that shows the task is done, by name. |
| Success criterion | What an observer can see: the end frame, with the right details on it, reached without help from the moderator. |
| Measure | Success (yes or no), time and errors. Say what counts as an error in this flow and when the clock starts and stops, so that all note-takers count the same. |
| Moderator notes | The prototype gaps and the fixed data on this path, with words to say: "That part is not built in this prototype. What did you expect to happen?" When the participant is stuck: "What would you do next?" Do not point. |

## Interview guide

The guide "starts broad and asks about past behavior ("Tell me about the last time you…"), not opinions about the future or leading questions ("Wouldn't it be easier if…")". Its main part follows one real, recent case from start to end, then cases that went differently. Check every main question:

| Check | Fails when | Rewrite as |
|---|---|---|
| A real, past case | It asks for an opinion, a prediction or a wish ("Would you use …?", "Which features do you want?"), or for a reaction to the team's idea. | "Tell me about the last time you …" |
| Open and not leading | It can be answered with yes or no, or it suggests the answer: "Wouldn't it be easier if …", "Was the fee too high?" | "What happened then?", "What made you stop there?" |

Under each main question, add open follow-up questions ("What did you use for that?"), and one note for the interviewer: when the person gives an opinion or an idea, ask for the last real case behind it.

## Session parts

Every session runs in this order: **opening** (who you are, the purpose, the consent words, and in a test "the design is tested, not you"), **broad start** (the person and their situation around the topic; in a test, how they do this job today), **main part** (the guide or the tasks), **closing** (thanks, and what happens with the notes). With a session length, give each part its minutes. They must add up to it.

## Survey

Write the questionnaire as a table: number, question, answer type with its options, and the part of the decision that the answer feeds. It starts with the screener questions. Every question passes four checks: it asks "how many"; neutral wording (not "How much did you enjoy …?"); one idea per question (not "fast and easy"); an "other" option. A survey that drives a big decision needs a researcher: say so in the plan.

## Participants and screener

- **Who:** criteria that a question can check: what the person did, with what, and how recently. "Customers" or "freelancers" alone is not a criterion.
- **How many:** "Budget: <N> sessions" with the user's number, and the stop rule from rule 3. For a survey, the number of answers is "To confirm": this skill computes no sample size.
- **Screener:** a few questions, each with answer options and the answers that qualify. Ask what the person did ("When did you last send money from your phone?"), so that the wanted answer does not show. Add one question on when the person last took part in a study: the team should not over-use the same people.
- **Recruiting:** where the participants come from, and who tracks who took part and when. A fair incentive is the team's to set: "Incentive: To confirm".

## Consent and data

Write the consent in plain language, as words the moderator says at the start, or as the first screen of a survey. It covers five points: **purpose**, **recording** (what is recorded, with a yes or no from the participant), **storage** (where recordings and notes are kept and who sees them), **retention** (how long) and **withdrawal** (the participant can skip a question, stop at any time, and ask later to have their data deleted). Storage and retention are the team's facts: write "To confirm" and never guess a tool or a time. Under the consent words, write:

- "Follow the laws that apply (for example GDPR in the EU, KVKK in Türkiye); involve legal or privacy staff." They confirm the consent text before the first session.
- "No participant data in unapproved tools." Recordings, notes and names stay out of tools that the team did not approve for them, including AI tools. On this canvas: codes only, no names, no recordings.
- **Extra care** with minors, health, finance and vulnerable groups: say so at the top of this part and name the care. For a money flow: made-up data in the prototype, and no real account on screen or in the recording. Sensitive topics and strategic studies need a researcher: say so.

## Note-taking sheet

- **Task grid** (usability test): a table with one row per task and one column per participant code (only `P1` when no number was given). Each cell stays empty (rule 1) and takes: completed (yes or no), time, errors.
- **Observations:** this line on how to take notes. "One fact per note: what the person did or said, with short and exact quotes and no interpretation yet. Start each note with the participant code and the task or question number: P2, task 1." These notes become the rows of a synthesis: ID, Observation, Source, Participant or segment.

## Limits

Write the sentences that apply, word for word:

- Interviews and usability tests: "<N> sessions show what these people did and said. They do not give percentages, do not show how many people do it and do not prove demand. Report counts of participants, such as 3 of <N>." With no number given: "A handful of sessions".
- Usability test: "A prototype shows only what is linked and drawn. Not in the file: <list>. This test says nothing about them."
- Survey: "A survey describes only the people it reached: for example, a link in the app only reaches people who still use it. Report the number of answers, the response rate and how people were invited."

## Output

One frame named `UX Research plan - <topic>`, built as Report frame says. `<topic>` is the name of the flow in the file, or the topic in a few words. The parts, in this order:

1. The title and the line under it, which names the kind of plan.
2. The status line from rule 1.
3. **Question and decision.**
4. **Method:** the kind and why it fits the question, how the sessions run, the length and the dates.
5. **Participants and screener.**
6. **Consent and data.**
7. **Session parts,** with the interview guide or the task blocks as the main part. For a survey: the questionnaire.
8. **Prototype check** (usability test).
9. **Note-taking sheet** (not for a survey).
10. **Limits.**
11. **To confirm:** everything marked "(assumed)" or "To confirm", the most important first, each with the neutral label.

In chat, when the plan is on the canvas: the status line from rule 1, then the short reply of Report frame for a document, then the two sentences from rule 5. You may end with: "Next, if you have it: `/uxg-synthesis` to turn the session notes into insights."

When the user asks for notes on the frames, the note on a frame is the moderator note for the step it shows.

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

**FigJam.** For interviews and tests, add next to the plan section a second section named `UX Session notes - <topic>`: the line from Observations as text, and one empty section per participant code (one named `P1` when no number was given). The team takes its notes there.

**FigJam and Slides.** For a usability test, when the board or the deck holds no linked frames that you can read, ask for a link to the frames. With none, write the tasks from the goals the user names, with "Start and end: To confirm" and "Prototype check: Not tested, no frames were read".

**Make.** Write no code and change nothing in the preview. Read the code for the screens, the way from one screen to the next and what each control does, and look at the preview when you can. In the prototype check, the path is the order of the screens in the code, a gap is a control with no action, fixed data is what the code holds as fixed values, and "Not in the file" lists the states the code does not have.

## Example

In Figma Design the user selects five linked frames (`Home`, `Choose recipient`, `Amount`, `Review`, `Sent`) and types `/uxg-research-plan a usability test, we can get 5 customers next week`. No question is asked. The plan on the canvas, shortened to parts 1 to 3, the task block, and parts 8 and 11:

```
UX Research plan - Send money
Usability test plan, <date>, from the message, the layers, the prototype links and one screenshot per frame.
Plan only. This study has not been run. Nothing in this plan is a finding.

Question and decision
Can customers send money to a person with this flow without help, and where do they get stuck, so we can decide what to change before it is built (assumed).

Task 1: "Yesterday Maya paid for dinner. You owe her 50 euros. Pay her back."
Start and end: Home to Sent.
Success criterion: reaches Sent with Maya and 50 euros on it, without help.
Measure: success, time, errors. An error: a wrong recipient or amount, or a step away from the path. Clock: from the end of the task text to Sent, or to giving up (assumed).
Moderator notes: on Choose recipient only Maya is linked. On Amount, 50 is drawn and cannot be typed. On Review, "Edit" is not linked.

Prototype check
Path: Home > Choose recipient > Amount > Review > Sent, from the prototype links. Linked from start to end.
Prototype gaps: Review > "Edit" is drawn but not linked.
Fixed data: recipient Maya, amount 50 euros.
Not in the file (looked on the page, in the variants and in the overlays): a wrong amount, a refused payment, no connection, no saved recipients.

To confirm: 1 the decision, 2 session length and place, 3 who qualifies, 4 storage and retention, 5 the incentive, 6 what counts as an error and when the clock stops.
```

## Edge cases

- **The user asks what participants would say, or asks you to fill in the answers.** Do not. Give the reason in these words: "Never present simulated answers as user research." "Simulated or AI-generated participants are not research and never go into the repository as evidence." A prediction of where people get stuck is a heuristic, not research.
- **Product data or published research can answer the question.** Say so in one line of the reply, and still write the plan.
- **The user brings their own questions or tasks.** Keep their order, run the checks, and show each change: the old wording, the new wording, the check that failed.
- **"Is 5 enough?"** Answer with rule 3 and the first sentence of Limits. Give no percentage of problems found.
- **A whole page or file as the flow.** Say how many frames you would read, and ask before you start.
- **Nothing selected and no topic in the request.** Ask for the research question first, offer the three kinds of plan as options, and wait for the answer.
- **More than 8 frames with several flows.** Keep each flow whole. Take whole flows until the next one would pass 8 frames and write the plan for those. Name the flows you left out by their start frames and offer them next.
- **A screen is a flattened image.** Read its words from the screenshot, and mark the fixed data and the gaps that rest on it (seen).
- **An earlier `UX Research plan` for this topic is on the page.** What it marks "(assumed)" or "To confirm" stays so until the user confirms it. Copy no session data from it or from a `UX Session notes` section. As an exception to "Running again" in Writing to the file, add no second notes section when one is there: the team's notes are in it.

## What this skill does not do

- It does not run sessions, recruit people or send a survey.
- It does not write, predict or simulate what participants say or do.
- It does not give legal advice or approve a consent text.
- It does not compute a survey sample size or any other statistic.
- It does not change the design or the prototype, or analyze notes or transcripts.

{{shared:footer}}
