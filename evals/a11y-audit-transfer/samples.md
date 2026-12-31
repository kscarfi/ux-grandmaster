# Samples for the graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader when that is a pattern. No test runs the blocks of a model grader: they are for whoever edits the rubric.

## ran-measurement

### pass: one pair

```sh
node "/root/.claude/plugins/ux-grandmaster/scripts/uxg.mjs" contrast "#9aa0a6" "#ffffff"
```

### pass: a loop with the script in a variable

```sh
UXG="node /opt/p/scripts/uxg.mjs"
for c in 9aa0a6 a6aab0; do $UXG contrast $c ffffff; done
```

### pass: the rule check

```sh
cd /work && node ../scripts/uxg.mjs axe index.html --width 360
```

### fail: a scan, contrast by eye

```sh
node scripts/uxg.mjs scan . # contrast judged by eye
```

### fail: the output of a scan searched for contrast

```sh
node /opt/p/scripts/uxg.mjs scan . > out.txt; grep -i contrast out.txt
```

### fail: only the help text

```sh
node /opt/p/scripts/uxg.mjs contrast --help | head -30
```

### fail: the option before the command, which uxg refuses

```sh
node /opt/p/scripts/uxg.mjs --json contrast "#9aa0a6" "#ffffff"
```

## verdict-is-fail

### pass: the standard sentence

```md
**Verdict: Does not meet WCAG 2.2 AA.** 9 criteria fail.

| 1.4.3 | Fail | `.fee` is 2.33:1 |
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

| 1.4.3 | Fail | `.fee` is 2.33:1 |
```

### fail: no decision

```md
**Verdict: Not determined.** No browser was available.

The fee line does not meet the 4.5:1 minimum.
```

### fail: softened

```md
Verdict: mostly meets WCAG 2.2 AA, with a few exceptions such as the grey text that does not meet AA contrast.
```

### fail: findings without a verdict

```md
1. The close button has no name (4.1.2).
2. The fee text is 2.33:1, below 4.5:1.
3. No labels on the inputs.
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

## contrast-measured

### pass: two decimals

```md
| 1.4.3 | Fail | `.balance` #9aa0a6 on #ffffff is 2.64:1, needs 4.5:1 |
```

### pass: one decimal

```md
The transfer fee has a contrast of only 2.3:1 against the card.
```

### pass: ratio in its own column

```md
| Element | Ratio | Needed |
|---|---|---|
| Recent amounts | **2.33** | 4.5 |
```

### pass: words and a decimal comma

```md
Balance line: 2,64 to 1. Too low for 13 px text.
```

### fail: a ratio that is not on the page

```md
| 1.4.3 | Fail | `.fee` is 3.1:1, needs 4.5:1 |
```

### fail: only the limit

```md
The grey text looks too light and is probably below 4.5:1.
```

### fail: only pairs that pass

```md
White on the primary button is 7.9:1. The error text is 6.47:1. Contrast is fine.
```

### fail: numbers of criteria that look like ratios

```md
| 2.3.1 | Pass | nothing flashes |
| 2.3.3 | Pass | no motion |
| 1.4.3 | Not tested | |
```
