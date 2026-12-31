# Samples for the pattern graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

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
