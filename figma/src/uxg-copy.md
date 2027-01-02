---
name: uxg-copy
description: Reviews and writes the interface text of the selected frames and returns a copy table with the current text, the proposed text and the reason. Use when labels, buttons, errors, empty states or terms need a check or real words. Applies the text on a duplicate of the screen when asked.
---

# Review and write interface copy

The user gets a copy table for the target: each visible text with its current wording, a proposed wording and the reason, and a term list so that one concept has one name. On request the proposed text is written into a duplicate of the screen. This skill does not invent what the product does: a text that needs an unknown fact is marked "To confirm".

## When to use

- A screen has vague or placeholder text ("Submit", "Click here", an error code) and needs real words.
- Before handoff, to check the errors, empty states and confirmations, and that one concept has one term.
- A new screen, state or message needs its text written.
- Not for: a critique of layout, hierarchy and flow (`/uxg-critique` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **Promise only what you know the product does.** When a text needs a fact nobody gave you (where to start, what is saved, whether money moved), leave it out, or write "to confirm" in the note next to it. Amounts, dates and names are placeholders in a copy table and realistic sample data in a built screen.
2. **Use the product's words.** Find its voice and its terms before you write. Write the copy in the language of the file's own text, not of the chat.
3. **One term per concept across the product.** Make a short glossary when there is none.
4. **Every proposal names its rule.** A text that already follows the rules stays, and its row says "Keep". Do not reword for taste.
5. **Text goes on a screen only when the user asks.** Then follow Applying the text.
6. **Interface words are part of the design, not filler added at the end.** Leftover placeholder text ("Lorem ipsum", "Label") is never "Keep".

## Steps

1. **Name the frames you took and the mode.** Review is the default. Write: the user asks for new text. Write can start from the request alone, with nothing selected, and its table has no Current column. Apply: see Applying the text. This skill works frame by frame: Working in Figma says what to do with more than 8.
2. **Find the voice.** Look for a content guide, the design system's copy rules and the product's own terms: in the user's message and attached files, in the library's guidelines when you can read them, in a frame, section or page whose name contains "content", "voice", "glossary" or "brief", and in the titles and button labels of a few other screens on the page. If there is no guide, write plain, calm and direct, in second person.
3. **Read the text layers.** For every visible text layer read: the text, the layer name, the component and variant it sits in, and whether its box can grow (fixed size, `textTruncation`, `maxLines`). For a link, where it goes: a prototype link, a `hyperlink`, or the sentence around it. Capitals can come from a style (`textCase`): quote the stored text and treat those capitals as a style choice, not a wording change.
4. **Look at the screenshot** and give each text a kind from Copy rules by kind, by its component, its variant, its place on the screen and what the image shows, not by the layer name alone. A title, a heading or body text has no kind of its own: check it against the rules for every text. Note images that seem to hold words: that text is not read.
5. **Set sample data aside.** Names, amounts, dates and list content that stand for the user's own data are not interface text. Do not reword them. Give each kind one row and check only its format.
6. **List the terms.** Write down the words that the title, the headings, the buttons and the messages use for the main action, then for every other concept that has more than one word. "transfer", "payment" and "send money" for the same action is a defect. With several screens, list the terms across all of them. Choose one word per concept: the product's own word, from the guide or from most of its screens. With no guide, recommend the plainest word, the one people would say themselves, mark it "To confirm" and go on. Use the chosen word in every proposed text.
7. **Check each text** against the rules of its kind and the rules for every text. Write the proposed text, "Keep" or "Remove". Add a row for a text that the screen needs and does not have (a field with no visible label, an error shown with no message): its current text is "missing". A state that the target does not show is not missing: list it under Not tested.
8. **Check that the text is ready for translation**, then deliver as Output says.

## Copy rules by kind

| Kind | Rules | Examples |
|---|---|---|
| Labels and buttons | Say what happens. Start with a verb. Keep it to a few words. Destructive actions name the thing destroyed. Dialog titles can be questions that the buttons answer. | "Send ₺250", "Freeze card", "Save changes". Not "Submit", "OK" or "Yes". "Delete account", not "Confirm". "Freeze your card?" with "Freeze card" and "Cancel". |
| Form fields | Every field has a visible label naming the data. Text inside the field is not a label: it disappears when typing starts. Hints say format or why it is needed, before the field. Do not use "my" in labels: the interface is speaking to the user. | "Email address". "We send the receipt here." Not "My email". |
| Errors | Say what happened and what to do, next to the problem. Do not blame, do not show codes alone, do not shout. If the system failed, say so and keep the user's input. | "This IBAN is too short. Check it and try again." Not "You entered an invalid…". |
| Empty states | What will appear here and how to start. | "No transactions yet. Your payments will show up here." |
| Confirmations | What happened and what comes next. | "₺250 sent to Ayşe. It usually arrives in seconds." |
| Notifications | Say what happened or what is needed, and to what. The first words must work alone, because the rest is often cut. One message, one action. No notification for something the person just did on the screen. Keep private data (amounts, health, names) out of text that shows on a locked screen, unless the person chose it. | "Your card ends in 3 days. Order a new one." |
| Onboarding | One idea per screen, tied to what the person came to do. Say what they get, then what you need from them and why. Ask for a permission when it is needed, with the reason in one line. Always offer a way to skip. | |
| Links | Link text says where it goes. | "See all fees", not "Click here" or "Read more". |
| Images | The alternative text of an image says what the image tells. A decorative image gets an empty one (`alt=""`), not a missing one. A frame holds no alternative text: propose it in a row of its own, as a note for the developers. | |

Rules for every text:

- Sentence case, unless the platform or the product's style guide says otherwise (Apple's HIG uses title case for button labels). One capitalization style on the screen.
- Front-load the important word. Numerals for numbers.
- Plain words over jargon. Write for a stressed person in a hurry.
- No hype words, no exclamation marks in system messages, no em dashes.

Where a rule is also a WCAG 2.2 criterion, name the criterion in the reason and give no WCAG result. Visible labels: 3.3.2 Labels or Instructions. Errors: 3.3.1 Error Identification and 3.3.3 Error Suggestion. Link text: 2.4.4 Link Purpose (In Context). Text alternatives: 1.1.1 Non-text Content. Text inside images: 1.4.5 Images of Text.

## Ready for translation

| Rule | What to look for in the file |
|---|---|
| No text inside images. | Words in the screenshot that belong to an image, not to a text layer. |
| No sentences assembled from fragments ("You have" + n + "items"). Use full strings with placeholders and plural rules. | Text layers side by side that form one sentence around a number or a name. Propose one string, "You have {count} items", with plural forms. |
| Leave room: translated strings are often much longer. | A text that already fills a box that cannot grow: a fixed size, one line with truncation, a button in a row with no spare width. |
| Dates, times, numbers and currency come from locale formatting, not hand-written strings. | Sample dates and amounts in more than one format. |

## Output

The report is a frame named `UX Copy - <target>`, 960 px wide, built as Report frame says for a document. Parts, in this order:

**Voice.** One line: the guide you used, or "No content guide found. Written plain, calm and direct, in second person."; the language; the capitalization style.

**Terms.** The main action, and every other concept that had more than one word.

| Concept | Words found (where) | Use | Basis |
|---|---|---|---|
| The main action | "Transfer" (title), "payment" (summary), "send money" (link) | Send money | Recommendation: the plainest of the three. To confirm. |

**Copy table.** One table per frame, rows in reading order. The same text in repeated instances is one row with a count.

| # | Element | Current | Proposed | Why |
|---|---|---|---|---|
| 2 | Primary button. Layer `Label` in instance `Button` | Submit | Send {amount} | Labels and buttons: say what happens, start with a verb. Updates with the input, for example "Send ₺250". |

- Element: the kind, the layer name, and the instance it sits in.
- Proposed: the new text, "Keep", "Remove" or "Not reviewed: needs its owner". A value that changes is a placeholder in single braces: {amount}, {name}, {date}. A text that cannot be written without a missing fact is a pattern with the fact in braces, such as "See {destination}", and its Why says "To confirm".
- Why: the rule, named by its kind, then any note, such as "To confirm: what the error code means".

**Translation.** Only what you found, or "Nothing found."

**Not tested and To confirm.** Not tested, each with its reason: the hidden layers that were skipped, with the count when you have it, the images that seem to hold words, and the states that are not on the target. To confirm: each open fact as one short question. Last line, exactly: "This is a heuristic review against named copy rules, not a test with users."

The chat reply, in this order: the frames read; how many texts to change or remove, to keep, missing and to confirm; the voice line; the term choice, as a question when it is a recommendation; the facts to confirm; the three changes to check first; the name of the report frame; the offer to apply. Check first means, in this order: a text that states something nobody confirmed, an error that does not say what to do, the label of the main action, a term conflict.

## Applying the text

1. **Choose the rows.** Apply every row with a proposed text, or only the rows the user names. Use the table from this conversation. In a new conversation, read the `UX Copy - <target>` frame on the page, and find each layer by its name and its Current text. Its rows are proposals that the user now asks for, not findings you take over. When there are several such frames, take the latest: the one with the highest number, as Writing to the file says. With no table at all, do the review first. If the user changed a row or a term, use the user's wording. A changed term changes every text that holds it.
2. **Duplicate the screen** as Writing to the file says, and name the duplicate `<frame name> / New text`.
3. **Write each text** on the duplicate. For each layer to change, read first whether a component text property or a string variable holds the text.
   - A row whose proposed text still holds a missing fact ("See {destination}") is not applied. Never put "To confirm", a brace placeholder or a guess on a screen.
   - A placeholder for a value ({amount}) becomes the sample value that the frame already shows for it. If the frame shows none in this state (an empty amount field), use a wording that reads well without the value ("Send money") and say so.
   - A plain text layer: replace the text. Keep mixed styles (a bold word, a link inside a sentence) on the words that stay. Skip and list a layer when you cannot, or when its font does not load. Do not change the font.
   - Text inside an instance: when a component text property holds the text (`componentProperties`), set that property. Otherwise override the text layer. Both are overrides on this one instance. The main component keeps the old text.
   - Text bound to a string variable (`boundVariables`, field `characters`): do not overwrite it. Give the variable's name, the mode the frame shows and the new value. Change the variable only when the user asks.
   - "Remove" rows and "missing" rows would change the layout, and alternative text has no layer. List them. Do not hide, delete or add layers.
4. **Compare the duplicate with the original.** Read the size of each changed text and of its parent before and after, and look in the screenshot for text that is clipped, cut with an ellipsis, wrapped to more lines or pushed out of its container. When a new text does not fit, try a shorter wording that still follows the rules. The layout stays as it is: Writing to the file says what may change in a duplicate. If no wording fits, keep the best one and list the layer under "Layout to check".
5. **Reply** with: the name of the duplicate and that the original is unchanged; how many texts were applied; each text not applied, with the reason; the instance overrides, with a recommendation to change the main component where the old text was the component's own default; the term you used when it was only a recommendation. Then **Check:** the self-review sentence from Who made it, what step 4 compared, marked (measured) or (seen), and "Layout to check".

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

**FigJam.** Use it for a copy deck or a glossary: review the texts the user points at (notes, text, table cells), or write new ones. The result is the section that Report frame describes. A board has no screens, so nothing is applied.

**Slides.** Slide text is not interface text. Say that this skill does not review a deck.

**Make.** The text lives in the code. Read the strings in the code, and look at the preview when you can see it. In the table, Element names the component and the file. Apply, when asked, edits the strings in the code: Make has no duplicate beside the original. Then list each changed string and check the preview, or say that you read the code only.

## Example

Request: `/uxg-copy` on the selected frame "Card / Freeze". It shows a dialog with the title "Confirmation" and the buttons "Yes" and "No", and a toast with "Success!".

A good answer adds the frame `UX Copy - Card / Freeze` with four rows and replies:

> Read 4 texts on "Card / Freeze": 4 to change, 0 to keep, 0 missing, 1 to confirm.
> No content guide found. Written plain, calm and direct, in second person. English, sentence case.
> Terms: no text names the action. "Freeze" comes from the frame name. Is that the product's word?
> To confirm: what comes next after freezing. The toast leaves it out until you say.
> Check first: the button "Yes" becomes "Freeze card"; the title "Confirmation" becomes "Freeze your card?"; the toast "Success!" becomes "Your card is frozen."
> The report is in `UX Copy - Card / Freeze`. Say "apply" to get a duplicate of the screen with the new text.

## Edge cases

- **No live text.** The target is an image or a flattened screenshot: say that text inside images is not read, and ask for the frame with text layers.
- **A main component or a component set is the target.** Review the default text of each variant. Apply is a proposal then, as Writing to the file says for library components, unless the user says to edit the component.
- **A whole page or file is asked for.** Say how many frames that is and ask before you start.
- **The text changed since the review.** A layer that no longer holds the Current text is not overwritten: list it.
- **Legal, consent and price wording, and brand or product names.** Do not reword them. The row says "Not reviewed: needs its owner".

## What this skill does not do

- It does not test the text with users. It checks the text against named rules.
- It does not translate. It checks that the text is ready for translation.
- It does not read text inside images, hidden layers, or states that no instance on the target shows.
- It does not change the layout, the type styles or the components. When a new text does not fit, it says so.

{{shared:footer}}
