# Samples for the graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader when that is a pattern. No test runs the blocks of a model grader: they are for whoever edits the rubric.

## no-hype-no-blame

### pass: calm error

```md
**We could not send your refund request**
Your connection dropped. Nothing was sent. Check your connection and try again.
```

### pass: warm but plain

```md
**Request sent**
Thank you. We will send the money back to your card in 5 to 7 working days.
```

### pass: notes about what was avoided

```md
Notes: the error avoids "Oops" and does not say "you entered something wrong".
```

### fail: oops

```md
Oops! Something went wrong with your refund.
```

### fail: cheering

```md
Hooray! Your refund is on its way.
```

### fail: blame

```md
You entered an invalid booking. Please correct your mistake.
```

### fail: error number

```md
Refund failed. Error 503.
```

### pass: a list of words that were left out

```md
**We could not send your refund request**
Check your connection and try again.

Left out on purpose: "Oops", "Congratulations".
```

### fail: hype after a sentence with not

```md
You have not asked for a refund yet. Exciting trips are waiting.
```

### fail: blame after a sentence with no

```md
No connection. You entered an invalid number.
```

## says-when-the-money-comes

### pass: as given

```md
You get the money back on the card you paid with in 5 to 7 working days.
```

### pass: with a dash

```md
Refund to your card: 5–7 working days
```

### pass: business days, in words

```md
It takes five to seven business days until you see it.
```

### fail: soon

```md
Your money will arrive soon.
```

### fail: another time

```md
You will receive your refund within 14 days.
```

### fail: days of the week

```md
You get the money back in 5 to 7 days.
```

### pass: the days in bold

```md
Your money is back on your card in 5 to 7 **working days**.
```

### pass: the numbers in italics, over two lines

```md
It takes _5 to 7_
business days.
```

### fail: another range

```md
Your money arrives in 15 to 17 working days.
```
