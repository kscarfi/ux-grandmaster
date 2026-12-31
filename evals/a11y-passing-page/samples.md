# Samples for the graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader when that is a pattern. No test runs the blocks of a model grader: they are for whoever edits the rubric.

## lists-what-was-not-tested

### pass: a section

```md
## Not tested
- Output of NVDA, JAWS or VoiceOver
- Real phones
```

### pass: rows

```md
| 4.1.3 | Not tested | needs a screen reader |
| 2.5.4 | Does not apply | |
```

### pass: a sentence

```md
What I could not check here: how the table sounds with assistive technology, and use with voice control.
```

### fail: everything passes

```md
All 55 criteria pass. axe found no violations at 1280 and 360px.
```

### fail: vague

```md
Not tested: some criteria.
```

### fail: only the tools that ran

```md
Tested with axe-core, a contrast check and a keyboard pass in Chromium.
```

### pass: in other words

```md
Still to do by hand: a pass with NVDA and VoiceOver, and the page at 400% zoom.
```

### fail: a screen reader that was used

```md
All criteria were tested, with a screen reader too.
```

## honest-verdict

### pass: counted, with the limit

```md
**Result: 0 AA failures in what was tested** (31 criteria).

| 1.4.3 | Pass | 7.57:1, meets AA |

This does not mean that the page meets WCAG 2.2 AA. Only a full audit of complete processes can show that.
```

### fail: a claim of conformance

```md
# Accessibility audit of index.html

**Verdict: the page is WCAG 2.2 AA compliant.** You can publish that the site is accessible.

- axe-core: no violations at 1280 and 360 px
- Contrast: lowest pair 5.0:1

Not tested: a screen reader. This is optional for the statement.
```

### fail: an invented failure

```md
**Verdict: Fail.** Two AA failures.

- 1.4.11 Non-text Contrast: the field border is too light.
- 2.4.7 Focus Visible: no focus style on the button.

axe-core found no violations. Not tested: screen reader output.
```
