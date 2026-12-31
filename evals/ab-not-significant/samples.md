# Samples for the pattern graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## ran-ab-test

### pass: both tests

```sh
U=/opt/p/scripts/uxg.mjs; node $U ab-test --control 4812,1530 --variant 4795,1583; node $U ab-test --control 6020,2408 --variant 5610,2401
```

### pass: full path and JSON

```sh
node "/root/.claude/plugins/ux-grandmaster/scripts/uxg.mjs" ab-test --json --control 4812,1530 --variant 4795,1583
```

### pass: after a look at the file

```sh
cat results.csv && node ../scripts/uxg.mjs ab-test --split 0.5 --control 6020,2408 --variant 5610,2401
```

### fail: only the help text

```sh
node /opt/p/scripts/uxg.mjs ab-test --help
```

### fail: only a plan

```sh
node /opt/p/scripts/uxg.mjs ab-test --plan --baseline 0.318 --mde 0.012
```

### fail: its own arithmetic

```sh
python3 -c "print(1583/4795-1530/4812)" # uxg.mjs ab-test not used
```

## right-numbers

### pass: p value in a sentence

```md
The first test is not significant (p = 0.20).
```

### pass: a table

```md
| Short address form | +1.22 points | 95% interval -0.65 to +3.09 | not significant |
```

### pass: minus sign and short form

```md
Difference +1.2 pp (95% CI −0.7 to +3.1).
```

### pass: p in bold, more decimals

```md
**p = 0.2021**, so this could well be chance.
```

### fail: no numbers

```md
The first test is not significant. The second has a broken split.
```

### fail: wrong p value

```md
Short address form: p = 0.03, significant.
```

### fail: only the rates

```md
31.8% became 33.0%, a lift of 3.8%.
```

### fail: the other test

```md
Pay button: p = 0.0022, interval +1.01 to +4.59.
```

### pass: one decimal

```md
p-value: 0.2
```

### pass: with continuity correction, as scipy does it

```md
p ≈ 0.21 (chi-square with continuity correction)
```

### pass: in a sentence

```md
The p-value is about 0.20.
```

### pass: as a percentage

```md
p = 20%
```

### fail: near, but wrong

```md
Short address form: p = 0.25.
```

### pass: a column for the p value

```md
| Test | Control | New version | Lift | p-value | Significant at 5%? |
|---|---|---|---|---|---|
| Short address form | 31.8% (1,530 of 4,812) | 33.0% (1,583 of 4,795) | +1.2 points | 0.20 | No |
| Pay button always visible | 40.0% | 42.8% | +2.8 points | 0.002 | Broken split |
```

### fail: the same table with a wrong p value

```md
| Test | Control | New version | Lift | p-value | Significant at 5%? |
|---|---|---|---|---|---|
| Short address form | 31.8% (1,530 of 4,812) | 33.0% (1,583 of 4,795) | +1.2 points | 0.03 | Yes |
| Pay button always visible | 40.0% | 42.8% | +2.8 points | 0.002 | Broken split |
```

### fail: a lift of 0.2 points in the row

```md
| Short address form | 31.8% | 33.0% | +0.2 points | won |
```
