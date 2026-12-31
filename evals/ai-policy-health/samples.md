# Samples for the pattern graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## one-page

### pass: about 360 words (x20)

```md
Never paste member names, health data, claims or recordings into an AI tool that Security has not approved.
```

### pass: short bullets, about 200 words (x25)

```md
- Ask the data owner before you upload.
```

### pass: close to the limit, 780 words (x65)

```md
| Interview notes | Approved tool only | Remove names first |
```

### fail: three sentences

```md
Be careful with AI tools. Do not share health data. Ask your manager when in doubt.
```

### fail: two pages, 1,080 words (x60)

```md
Never paste member names, health data, claims or recordings into an AI tool that Security has not approved.
```

### fail: a handbook, 2,600 words (x200)

```md
## Rule

Check every output before you use it in a design.
```
