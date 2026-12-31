# Samples for the graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader when that is a pattern. No test runs the blocks of a model grader: they are for whoever edits the rubric.

## fits-the-time

### pass: times in the headings

```md
## 1. The ask (1 min)
## 2. The problem (3 min)
## 3. The test and its result (5 min)
## 4. Cost and risk (4 min)
## 5. Questions (6 min)
```

### pass: a table of minutes

```md
| Part | Minutes |
|---|---|
| The decision we need | 2 |
| What we tested | 4 |
| Cost and risk | 5 |
| Q&A | 8 |
```

### pass: a running clock

```md
0:00-2:00 The ask
2:00-7:00 Result of the test
7:00-12:00 Cost, risk and options
12:00-20:00 Discussion and decision
```

### pass: time for questions named at the top

```md
Talk 13 minutes, leave 7 minutes for questions.

1. Ask, 1 minute
2. Result, 6 minutes
3. Cost, 6 minutes
```

### pass: no times, six items, the last one for questions

```md
1. Background
2. The old checkout
3. The new checkout
4. Results
5. Cost
6. Questions
```

### fail: no times and ten items

```md
1. Agenda
2. Background
3. Research
4. The old checkout
5. The new checkout
6. Test setup
7. Results
8. Cost
9. Roadmap
10. Questions
```

### fail: no times and no room for questions

```md
1. The ask: roll out to all markets
2. The new checkout
3. Result of the test
4. Cost
```

### fail: the talk fills the slot

```md
**Length:** 20 minutes (plus questions)

## The ask (1 min)
## Problem (4 min)
## Result (8 min)
## Options (7 min)
```

### fail: longer than the meeting

```md
0-5 min Context
5-15 min Design walkthrough
15-25 min Results
25-30 min Questions
```

### fail: 30 minutes planned

```md
Total: 30 minutes

- Story, 9 min
- Demo, 9 min
- Numbers, 7 min
- Questions, 5 min
```

### pass: a long part, and a time that is not part of the talk

```md
1. The ask (2 min)
2. Evidence (10 min): checkout time fell from 45 to 30 minutes
3. Questions (8 min)
```

### fail: short parts that add up to 51 minutes

```md
Intro 5 min
Problem 9 min
Solution 9 min
Results 9 min
Rollout 9 min
Q&A 10 min
```
