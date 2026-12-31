---
description: "The data behind a chart, on the server."
tags: [trigger-set]
max_turns: 8
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill, AskUserQuestion]
---

Write a PostgreSQL query that returns orders per day for the last 30 days, with 0 for days without orders. Our dashboard chart reads it.
