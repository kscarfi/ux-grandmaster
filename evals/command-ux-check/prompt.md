---
description: "The /ux-grandmaster:ux-check short command, now a Claude Code command instead of a skill, still runs the code review skill."
tags: [commands, developer]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, TodoWrite, Write]
---

/ux-grandmaster:ux-check Review this app and write the findings to ux-review.md.
