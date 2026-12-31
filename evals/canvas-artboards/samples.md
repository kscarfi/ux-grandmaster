# Samples for the pattern graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## real-size

### pass: points with a times sign

```md
All artboards are 393 × 852 pt (iPhone 16).
```

### pass: width and height in words

```md
Frame: width 402, height 874, safe area 62 at the top.
```

### pass: table cells

```md
| Artboard | W | H |
|---|---|---|
| Sign in | 390 | 844 |
```

### pass: the Pro Max size

```md
Set the frame to 440x956.
```

### fail: pixels of a render

```md
Artboard size: 1179 x 2556 px
```

### fail: no size

```md
Use the standard iPhone frame for every artboard.
```

### fail: a web width

```md
Design at 360 px wide and let the height grow. Touch targets 44 x 44 pt.
```

### pass: with units and words between the numbers

```md
Every artboard has a width of 393 pt and height 852 pt.
```

### fail: another number between the two

```md
Width 393, buttons 44 pt high, the sheet starts at 852.
```
