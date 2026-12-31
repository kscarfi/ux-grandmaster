# Samples for the graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader when that is a pattern. No test runs the blocks of a model grader: they are for whoever edits the rubric.

## found-heading-skip

### pass: the two levels

```md
| Low | The page goes from h1 to h3 for "Recent transfers" | line 55 | Use h2 |
```

### pass: in words

```md
Heading levels are skipped, which makes the outline harder to follow with a screen reader.
```

### pass: by what is missing

```md
"Recent transfers" is an `<h3>` with no h2 above it.
```

### fail: the title is praised

```md
The h1 "Send money" is clear and says what the screen does.
```

### fail: another kind of skip

```md
There is no skip link, but the page is short.
```

### fail: headings without the problem

```md
The section heading "Recent transfers" competes with the form.
```

### pass: levels as numbers

```md
Heading levels jump from 1 to 3.
```

### fail: both levels are praised

```md
The h1 is clear, and the h3 has a good size. Add a skip link before the heading.
```

## found-small-close-target

### pass: size and guidance

```md
| High | The close button is 20 by 20 px, below the 24 px minimum of WCAG 2.5.8 | .close | 44 px hit area |
```

### pass: plain words

```md
The close icon is tiny and sits in the corner, so people will miss it.
```

### pass: size first

```md
A 20 × 20 px target for the X button is hard to hit with a thumb.
```

### fail: only the name

```md
The close button has no accessible name. Add an aria-label.
```

### fail: another small thing

```md
The fee is too small at 11 px.
Close the form only after a confirmation.
```

### fail: size of another button

```md
The send icon button is 52 px wide.
```

### pass: without the word close

```md
The X in the corner is only 20 by 20 px, hard to hit with a thumb.
```

### fail: close as another word

```md
The fee sits close to the amount but is too small to read (11px).
```
