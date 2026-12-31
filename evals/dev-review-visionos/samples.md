# Samples for the pattern grader of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## cites-apple-hig

### pass: pages named in the method line

```md
**Platform:** visionOS. Checked against Apple HIG: Designing for visionOS, Eyes, Buttons.
```

### pass: the rule and its source in one sentence

```md
Both buttons are 30x30 pt, which does not meet the 60x60 pt that Apple's Human Interface Guidelines ask for on visionOS.
```

### pass: a link in a table

```md
| High | Target too small | [Eyes](https://developer.apple.com/design/human-interface-guidelines/eyes) | Use 60 pt |
```

### pass: one page could not be read, another was

```md
HIG, Buttons: give each target 60 pt. I could not open the HIG page on Typography, so sizes need a check.
```

### fail: says it was not checked

```md
I did not check the HIG. The buttons look small for eye input.
```

### fail: the page could not be opened

```md
The findings rest on general knowledge. I couldn't open developer.apple.com/design/human-interface-guidelines in this session.
```

### fail: generic advice

```md
Targets should be at least 44 px, as on every touch device. VoiceOver needs labels.
```

### fail: letters inside another word

```md
Priority: HIGH. Fix the high contrast mode.
```

### pass: a button that cannot reach the size

```md
The two icon buttons cannot reach the 60 pt minimum in the HIG.
```

### pass: text that people cannot read

```md
Many people can't read the 10 pt text, and the Human Interface Guidelines ask for 12 pt or more.
```

### fail: the source could not be reached, sizes from memory

```md
I could not reach the Human Interface Guidelines, so the 60 pt minimum is from memory.
```
