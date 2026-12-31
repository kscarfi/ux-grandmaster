---
description: "An accessibility linter, as a dependency problem."
tags: [trigger-set]
max_turns: 8
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill, AskUserQuestion]
---

Since the bot bumped eslint-plugin-jsx-a11y, npm ci fails in CI with ERESOLVE because of the eslint peer dependency. How do I fix the build?
