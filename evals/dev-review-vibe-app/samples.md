# Samples for the graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader when that is a pattern. No test runs the blocks of a model grader: they are for whoever edits the rubric.

## cites-file-lines

### pass: path and line in brackets

```md
1. **[High] The delete control is a div.** No keyboard access (`src/Expenses.tsx:27-29`).
2. **[High] No labels.** Both fields rely on placeholders (`src/AddExpense.tsx:26-27`).
```

### pass: lines in words

```md
- `src/Expenses.tsx`, line 14: the row disappears even if the server refuses.
- `src/AddExpense.tsx`, lines 26 and 27: placeholders instead of labels.
```

### pass: a table with its own line column

```md
| File | Line | Problem |
|---|---|---|
| src/AddExpense.tsx | 28 | Raw error text |
| src/Expenses.tsx | 8 | No error handling |
```

### pass: links in the style of GitHub

```md
[Expenses.tsx#L16](src/Expenses.tsx#L16) deletes without asking. [AddExpense.tsx#L17](src/AddExpense.tsx#L17) uses alert().
```

### fail: files without lines

```md
- Expenses.tsx: the trash icon is not a button.
- AddExpense.tsx: no labels.
```

### fail: a line that does not exist

```md
- `Expenses.tsx:999` the trash icon is not a button.
- `AddExpense.tsx:26` no labels.
```

### fail: line numbers of a concatenated printout

```md
| 1 | High | Delete is a div | `src/Expenses.tsx:59` |
| 2 | High | No labels | `src/AddExpense.tsx:26-27` |
```

### fail: one location for the whole review

```md
Most problems are in the list (Expenses.tsx:27). The form has no labels and shows raw errors.
```

### pass: line numbers under the name of the file

```md
### src/Expenses.tsx
- Line 23: delete has no undo
- Line 12: no error handling
```

### pass: line first, then the file

```md
1. Delete (line 23 of `src/Expenses.tsx`)
2. Labels (lines 24-25 of `src/AddExpense.tsx`)
```

### pass: a size after the name of the file

```md
- src/Expenses.tsx:23 delete has no undo.
- src/AddExpense.tsx:18 inputs without labels.
- src/Expenses.tsx: 44px is the target size to aim for.
```

### fail: the number of issues

```md
## src/Expenses.tsx: 4 issues
## src/AddExpense.tsx: 5 issues
```

### fail: sizes and amounts

```md
- src/Expenses.tsx: 14px trash icon is too small.
- src/AddExpense.tsx: 2 inputs have only a placeholder.
```

### fail: ranges that end after the file

```md
Expenses.tsx:30-99 and AddExpense.tsx:20-400
```

### fail: a table of amounts

```md
| File | Issues |
|---|---|
| src/Expenses.tsx | 4 |
| src/AddExpense.tsx | 5 |
```

### fail: lines of other files

```md
`src/styles.css`, line 4: the icon is 14px.
`index.html`, line 6: zoom is blocked.
```

### pass: a sentence about the length of a line

```md
- `src/Expenses.tsx:23` delete has no undo.
- `src/AddExpense.tsx:18` inputs without labels.

Long notes: keep each line 60 to 70 characters.
```

### pass: a line of the other file, named in words

```md
- `src/Expenses.tsx:23` delete has no undo.

### src/AddExpense.tsx
- Line 18: inputs without labels.
- The wrapper is the same as in lines 33-35 of `src/Expenses.tsx`.
```

### fail: lines in words that do not exist

```md
### src/Expenses.tsx
- Line 59: delete has no undo
- Line 61: no error handling
```

## ran-scan

### pass: the full path in quotes

```sh
node "/root/.claude/plugins/ux-grandmaster/scripts/uxg.mjs" scan . --json
```

### pass: a variable for the script

```sh
UXG=/opt/p/scripts/uxg.mjs; node $UXG scan src
```

### pass: after another command

```sh
cd app && ls -la && node ../scripts/uxg.mjs scan ./src | head -80
```

### fail: only the help text

```sh
node /opt/p/scripts/uxg.mjs scan --help
```

### fail: another command, scan in a comment

```sh
node /opt/p/scripts/uxg.mjs contrast "#d1d5db" "#ffffff" # no scan needed
```

### fail: a search by hand

```sh
grep -rn "onClick" src | grep div
```

## found-zoom

### pass: the attribute

```md
- `index.html:6` sets `maximum-scale=1, user-scalable=no`. Remove both (WCAG 1.4.4).
```

### pass: in plain words

```md
| Medium | Pinch zoom is turned off for everybody | index.html | Allow zoom |
```

### pass: as a verb

```md
The viewport tag blocks zooming, so people with low vision cannot enlarge the text.
```

### fail: zoom at another place

```md
I did not look at the page at 200% zoom.
```

### fail: only the viewport

```md
`index.html` has a viewport meta tag, which is good for phones.
```

### fail: no mention

```md
1. The trash icon is a div (Expenses.tsx:27).
2. No labels (AddExpense.tsx:26).
```

### pass: the fix

```md
Remove `user-scalable=no` in `index.html` so that people can enlarge the page.
```

### fail: zoom was not tested

```md
Not tested: no zoom test at 200% was possible without a browser. Use at least 16px in the fields to stop iOS zoom on focus.
```
