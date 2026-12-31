---
description: "A performance fix in a user interface, with no visual change."
tags: [trigger-set]
max_turns: 8
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill, AskUserQuestion]
---

Our React list renders all 5,000 rows again on every key press in the filter field. How do I stop that? Nothing should look different.
