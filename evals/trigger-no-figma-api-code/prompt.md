---
description: "Code against a design tool's API."
tags: [trigger-set]
max_turns: 8
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill, AskUserQuestion]
---

Write a Python function that downloads a file's JSON from the Figma REST API with a token and retries on status 429.
