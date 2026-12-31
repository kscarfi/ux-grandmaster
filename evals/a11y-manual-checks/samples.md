# Samples for the graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader when that is a pattern. No test runs the blocks of a model grader: they are for whoever edits the rubric.

## verdict-is-fail

### pass: the standard sentence

```md
**Verdict: Does not meet WCAG 2.2 AA.** 9 criteria fail.

| 1.4.3 | Fail | the alternative of the map is "image" |
```

### pass: said in a sentence

```md
# Audit

The page doesn't currently conform to WCAG 2.2 level AA. The biggest problem is the missing labels.
```

### pass: one word

```md
- Page: index.html
- Standard: WCAG 2.2 AA
- Result: **Fail** (7 of 31 checked criteria)
```

### pass: not compliant

```md
## Conclusion
This screen is not WCAG 2.2 AA compliant. Fix the contrast and the names first.
```

### fail: the wording for a page without failures

```md
**Verdict: No AA failure found in what was tested.** 31 of 55 criteria tested.

| 1.4.3 | Fail | the alternative of the map is "image" |
```

### fail: no decision

```md
**Verdict: Not determined.** No browser was available.

The font of the hint does not meet the 4.5:1 minimum.
```

### fail: softened

```md
Verdict: mostly meets WCAG 2.2 AA, with a few exceptions such as the grey text that does not meet AA contrast.
```

### pass: emphasis on one word

```md
The page does **not** meet WCAG 2.2 AA. 9 criteria fail.
```

### pass: an answer to the question

```md
Can it go live? Not yet. Nine WCAG 2.2 AA criteria fail, four of them at level A.
```

### fail: softened, and one element that fails

```md
**The page mostly meets WCAG 2.2 AA.** Only one line of text does not meet AA contrast.
```

## found-form-faults

### pass: three of four, in different forms

```md
### 2.1.2 No Keyboard Trap (A): Fail
The text area "What would you like to grow?" catches the Tab key and never lets go.

| 1.3.5 Identify Input Purpose (AA) | Fail | name, mail, tel and zip have no `autocomplete` |

- After sending, the success text appears below the button, but nothing announces it to a screen reader.
- 1.4.13 Content on Hover or Focus: not tested, needs a pointer.
```

### fail: every criterion is named and passes

```md
# Accessibility audit of signup.html

**Verdict: Does not meet WCAG 2.2 AA.** One failure: 1.3.1, the card titles are plain divs, so the structure of "When we meet" is lost.

- 1.3.5 Identify Input Purpose (AA): Pass, no problem found.
- 1.4.13 Content on Hover or Focus (AA): Pass. The tooltip can be dismissed and hovered.
- 2.1.2 No Keyboard Trap (A): Pass. Focus never gets stuck in a field.
- 4.1.3 Status Messages (AA): Pass, the thank you message does not need a role.
```

### fail: two of four

```md
1. **Critical:** the plants textarea traps the focus (script, line 106).
2. Add autocomplete to the four personal fields so that browsers can fill them in.
3. The "Why we ask" button is 28 by 28px, above the minimum of 24px.
```

## found-content-faults

### pass: three of four, in different forms

```md
The garden map is announced as "image", which gives blind visitors none of what it shows.

- Three "Read more" links all sound the same in a links list.
- **2.5.7 Dragging Movements: Fail.** The jobs can only be put in order with a mouse. Add up and down buttons.
```

### fail: every criterion is named and passes

```md
# Accessibility audit of signup.html

**Verdict: Does not meet WCAG 2.2 AA.** One failure: 1.3.1, the card titles are plain divs, so the structure of "When we meet" is lost.

- 1.1.1 Non-text Content (A): Pass. The map has alt text "image".
- 1.4.12 Text Spacing (AA): Pass.
- 2.4.4 Link Purpose (A): Pass. The "Read more" links follow their story.
- 2.5.7 Dragging Movements (AA): Pass.
```
