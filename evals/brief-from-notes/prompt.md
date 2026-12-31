---
description: "A framed problem with known gaps. The brief must carry the facts, the measure and the open questions."
tags: [core, brief]
max_turns: 25
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, AskUserQuestion, TodoWrite]
---

Write a design brief for this and save it as brief.md. Context: we run a parking app for city drivers. 38% of support tickets are about people who got a fine because their session ended while they were away from the car. We want them to be able to extend a session without walking back. Goal: cut those tickets by half in one quarter. iOS and Android, English and German, launch in March. We do not know yet whether the city allows sessions longer than 4 hours.
