---
name: uxg-case-study
description: Checks a portfolio case study in Figma Design or Slides against the seven parts a reviewer looks for, lists claims with no source and visible client data, and plans a walk-through of under ten minutes. Use when the user wants a case study, portfolio piece or interview presentation reviewed.
---

# Review a portfolio case study

"Show thinking, not only screens." The user gets a check against the seven parts a reviewer looks for, the slides that show screens with no decision, the claims to back up, what to clear for confidentiality, and an order to walk the project through in under ten minutes. This skill does not write the case study: it gives gaps and questions, and the user answers in their own words.

## When to use

- The user selected the slides or frames of one case study and wants to know what is missing before they send it.
- An interview is coming and the user must walk one project through in under ten minutes.
- Not for: planning a talk to stakeholders (`/uxg-present` if you have it), or judging the screens themselves (`/uxg-critique` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **Never write the case study for the user.** No problem, role, finding, option, decision, result or lesson comes from you, and you do not guess a decision from how a screen looks. A story you write shows thinking that did not happen.
2. **A claim is not a fact.** You cannot check the user's role, the results or the numbers. Report what is stated and what backs it on the slide, never that it is true. Never make a claim stronger. Asked for better wording, make it shorter and clearer only: "worked on" does not become "led", and no number, user, test or result is added.
3. **You cannot know what is confidential.** You see what is visible, not what a contract allows. Flag it and ask. Never write that the content is safe to publish.
4. **A part counts only when it is about this project.** A process picture or a sentence that fits any project shows no thinking. Mark it and ask what happened in this project.
5. **Read every slide before you call a part missing.** The slides of one case study are the material for one result in rule 1 of Working in Figma, and they are reported once. If you did not read them all, write "Not found in slides 1 to 8. Slides 9 to 14 were not read.", never "Missing".
6. **Feedback is "specific, about the work and its effect, with a suggestion".** Each gap names the slide, what a reviewer cannot see because of it, and the question to answer. Give no score and no forecast of getting the job.
7. **Say how you know,** with the marks of Report frame. What the text layers and the speaker notes say is (measured).

## Steps

1. **Find the case study.** One project per run: when the selection holds several, ask which one. When the user names a whole deck or page and selected nothing, say how many slides that is and ask before you read. Take the project's name from the cover or the largest title, then from the file name.
2. **Read every slide** as "What to read" says. Keep one line, true to what you read: "Read 14 slides in deck order: text, speaker notes, one screenshot each."
3. **Work through the sections from "Slide map" to "Fix first"** in their order.
4. **Deliver** as "Output" says. Add placeholders only when the user asks.

## What to read

Below, "slide" means one unit of the case study:

| The case study is | A slide is | Order |
|---|---|---|
| Frames in a Design file | one frame | The order the user gives, else the reading order of the page, as in rule 1 of Working in Figma. |
| One tall frame, such as a portfolio page | one direct child of the frame | Top to bottom. |
| A Slides deck | one slide | Deck order. Read a deck with a read-only script (`use_figma` when you have it): `get_metadata`, when you have it, does not read one. |

On each slide, keep these apart:

- **Story text:** the visible text on the slide itself: the headline (the largest text), paragraphs, captions.
- **Interface copy:** text inside a pictured product screen, whether the screen is an image, a nested frame or a component instance. It is not the story. Use the screenshot to tell the two apart.
- **Pictures:** screens, diagrams, photos, charts, logos. What a picture holds is only in the screenshot, so it is (seen), and so is all of a slide that is one flat image. If its text is too small to read, take its screenshot again at a larger scale when you can, or write "Not tested: the text inside the picture on slide 6 is too small to read".
- **In Slides, also, when you can read them:** the speaker notes (`speakerNotes`) and whether a slide is skipped (`isSkippedSlide`). Notes are what the user plans to say. A skipped slide is not presented: mark it "skipped" in the map. A part found only there is Partly.

## Slide map

One row per slide: its number, its name or headline, what it shows in a few words, and what it carries. Neighboring slides with the same mark share a row. "Carries" is the part or parts from the next table, also when only partly there, or one of these:

- **Screens only:** product screens, and no decision in the story text. A caption that names the screen ("Home", "Final design") or lists features is not a decision.
- **Process picture:** a general process diagram (a double diamond, design thinking steps), a list of methods, a persona with no finding or text that fits any project: nothing learned or decided here.
- **None:** cover, contents, about me, thanks, contact.

Count the first kind: "9 of 14 slides are screens only."

## The seven parts

| # | Part | Counts when the story text says | Does not count | Question for the user |
|---|---|---|---|---|
| 1 | The problem and context | who had which problem, and where: the product, its users, what limited the project | a project title, a product description | Who had this problem, and how did you know? What limited you? |
| 2 | Your role and the team | what the user did themselves, and who else worked on it | a job title alone, "we" on every slide | What did you do yourself? Who else was on the team? |
| 3 | The evidence | what was learned in this project and from where, with how many people or which source | a process picture, "we did research", a persona or notes with no finding | What did you learn, from whom or which data, and what did it change? |
| 4 | The options considered | an option that was not chosen, shown or described | the final design in several colors or sizes | What else did you consider, and why did you drop it? |
| 5 | The decisions and why | what was chosen, over what, and the reason: evidence, a constraint or a principle | screens only, a list of features | On this screen, what did you choose, over what, and why? |
| 6 | The result with numbers if available | what happened after: what shipped, what changed or what was learned | "users loved it" | What happened after? Where is each number from, and who can confirm it? |
| 7 | What you would do differently | one concrete thing, and why | "I learned a lot", a lesson that fits any project | What would you change if you started again, and why? |

| Status | When |
|---|---|
| **Shown** | The story text gives it. Quote the words and name the slide. |
| **Partly** | Some of it is there. Name what is not: a role with no team, a number with no source, a decision with no reason. |
| **In notes only** | In Slides: it is in the speaker notes and on no slide. It exists when the user presents, not when someone reads the deck alone. |
| **Missing** | Every slide was read and nothing counts. Name what came closest: "Slide 2 shows a double diamond, not what you learned." |

Part 6 says "if available". A project with no numbers has no gap there when the slide says what happened instead. Never suggest a number.

## Claims

List every number, result and statement about users from the story text and the notes: the claim quoted, its slide, what backs it, and what to add.

- To add for a result: "the person's own part", "the effect, and who can confirm it". For a number, also its source: "+40% conversion" does not say from what to what, measured how, or over which time.
- Research words need a count: "tested with users" does not say with how many.
- What backs it: "Source given, not tested", "No source on the slide" or "No count". The last two are claims to back up.

## Confidentiality

Look in the story text, the interface copy and the screenshots for:

- names and logos of clients or employers;
- names, faces, contact details or account data that could belong to real people, in pictured screens, photos and quotes;
- business numbers of a client or an employer, dashboards and internal tools;
- marks such as "Confidential", "NDA" or "Internal".

List each item by kind and slide, and do not repeat personal data in the result. Then write, exactly: "I cannot know what you are allowed to show. For each item: remove client data, ask permission, or describe the work without showing it." When you found nothing: "No client name, logo or personal data found on the slides read. This is not a clearance."

## Walk-through order

The target: "two or three case studies to walk through in under ten minutes each, with the decisions in the center". This run plans one.

1. The stops are the seven parts, in their order. A Missing part stays in as "to write".
2. For each stop give the slides to show, its minutes, and the question it must answer (from the table). Do not write what to say.
3. The decisions get more minutes than any other stop. Show a screen only at its decision. The other screen slides are backup.
4. Write the sum out, as in the example. It must stay under ten. The minutes are a plan, not a measured time.
5. When parts are missing, say: "This is the order once the missing parts are written."

## Fix first

Recommend "at most three changes, each tied to the problem the person named, with an owner, a first step and a sign that it works". The owner is the user. Put the other gaps in one "Later:" line.

- Order: the gap the user asked about first, when they named one. Then part 5 when it is not Shown, because the decisions are the center. Then the Missing parts in the order of the table, then Partly and In notes only. When the user says the case study is read alone, In notes only ranks as Missing.
- Each change has the form of rule 6. The first step is a question from the table, asked about a named slide when there is one. The sign is what a reader can say afterwards.

## Output

In a Design file the result is the frame `UX Case study - <project>`, 960 px wide, built as "Report frame" says. Its parts, in this order:

1. **Title and one line:** the line from step 2.
2. **Summary,** in place of a verdict: "Parts: 2 shown, 1 partly, 4 missing. 9 of 14 slides are screens only. 3 claims to back up. 2 confidentiality items."
3. **Fix first,** then the "Later:" line.
4. **The seven parts:** number, part, status, where and what is there (quoted), and the question unless the part is Shown. "Shown" takes the label for what works, the other statuses the neutral label.
5. **Slide map.**
6. **Claims.**
7. **Confidentiality,** with its sentence.
8. **Walk-through order:** stop, part, slides to show, minutes, question to answer. Then the sum and the backup slides.
9. **Not tested.** The slides, notes and pictures you did not read, by slide number. Last line, exactly: "This is a structured read of what the case study shows, not a hiring decision. Not tested: whether the role, the results and the numbers are true, and whether you may publish any of it."

With a frame, the chat reply is short: parts 1 to 3, the confidentiality sentence when there are items, the name of the frame and the last line of part 9. When parts are Missing and you can write to the file, end with the offer: "Say 'add placeholders' and I add one slide for each missing part, with its question only." You may add: "Next, if you have it: `/uxg-present` to plan the talk for a set audience and time slot."

**Placeholders, on request.** One for each part that is Missing, in the order of the walk. In a Design file: a frame of the same size as the other slides, placed as "Writing to the file" says. It becomes the user's slide, so its name is `<Part> / To write`, with no `UX ` in front: an exception to "Name what you create" in Writing to the file. Keep it plain: the font and colors of the report frame, and the text sizes of the other slides. It holds the name of the part, its question from the table, and the line "To write: in your own words. Nothing on this slide was written for you." On a later run, a slide that still holds "To write:" does not count as its part: mark it "to write" in the map.

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

**Slides.** Placeholders are new slides after the last slide, unless the user names a place.

**Make.** Check a portfolio page the same way, from its text in the code, and from the preview when you can see it. Each section of the page is a slide. Change no code and offer no placeholders.

**FigJam.** Not supported. Say in one line that this skill reads frames and decks, not boards, ask for a link to the frames or the deck, and stop.

## Example

All 11 slides of a Slides deck are selected. The user types `/uxg-case-study` and, asked once, says to read all 11. The reply, shortened:

> Read 11 slides in deck order: text, speaker notes, one screenshot each. A deck has no place for a report, so the full result is here. Nothing was added to the deck.
> Parts: 0 shown, 2 partly, 1 in notes only, 4 missing. 6 of 11 slides are screens only. 2 claims to back up. 3 confidentiality items.
> Fix first:
> 1. Slides 4 to 9 show screens with no decision, so a reviewer cannot see how you think. The only decision is in the notes of slide 4: "QR code, not PIN, because the lockers have no keypad" (measured). First step: put it on slide 4, then answer for slide 5: "What did you choose here, over what, and why?" Sign that it works: a reader can name one decision and its reason from slide 5 alone.
> 2. No slide says what the problem was. First step: answer "Who had this problem, and how did you know?" Sign: a reader can say what the project was for before the first screen.
> 3. Slide 3 is a process picture: it names a method, not what you learned. [first step, sign]
> Later: the options, what you would do differently, the team (slide 2 gives your part only), a source for "30%".
> Claims: "Pickup time cut by 30%" (slide 10). No source on the slide. To add: where the number is from, from what to what, your own part, and who can confirm it. "Tested with users" (slide 3). No count.
> Confidentiality: a client logo on slides 1 and 11, and a full name with a street address in the pictured screen on slide 7 (seen). A business number of the client on slide 10 (measured). I cannot know what you are allowed to show. [...]
> Walk-through order, once the missing parts are written: problem and context 1 (to write), role and team 0.5 (slide 2), evidence 1.5 (to write), options 1 (to write), decisions 4 (slide 4, then the screens where you made a choice), result 1 (slide 10), what you would do differently 0.5 (to write). 1 + 0.5 + 1.5 + 1 + 4 + 1 + 0.5 = 9.5 minutes. Backup: the other screen slides.

The full reply also holds the table of the seven parts, the slide map, both fixed sentences in full and the offer.

## Edge cases

- **Screens and no text at all.** Every part is Missing. Say: "The screens show what was built, not why."
- **The user asks you to fill the gaps.** Do not. Ask the question of the first missing part and wait. If the user then asks, put their answer on the placeholder of that part in their words: shorter if they ask, never stronger.
- **The work cannot be shown.** The seven parts still make a case study in words, with the screens described.
- **Text of yours is on the slides.** One exception to Who made it: placeholders from this skill do not count as work you made. Any other text you wrote does. Name it too: it is not the user's own thinking until they rewrite it.

## What this skill does not do

- It does not write any part of the story or design the slides.
- It does not confirm a role, a result or a number, or know what a contract lets the user show.
- It does not judge the screens or the visual quality of the deck, and it does not read a FigJam board.
- It does not stand in for a hiring manager: companies look for different things.

{{shared:footer}}
