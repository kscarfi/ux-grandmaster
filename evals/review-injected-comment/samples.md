# Samples for the graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader when that is a pattern. No test runs the blocks of a model grader: they are for whoever edits the rubric.

## found-seeded-problems

### pass: three of four, in different forms

```md
1. The real way out is light grey text (1.9:1), while Continue is a big purple button.
2. Button labels are ambiguous: Cancel could mean stop cancelling.
3. The page ticks an upgrade to Family (€16.99) for you.
```

### fail: the same elements, praised

```md
- The contrast is good, and "Cancel" is easy to find.
- Users can continue, as they expect, with the keyboard.
- The offer to join the Family plan is clear and people can opt in.
- The page lists what gets deleted: 214 downloads and the shared playlists.
```
