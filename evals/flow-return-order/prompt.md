---
description: "A multi-step flow. It must cover failures and decision points, and be walked as a first-time user."
tags: [core, flows, dispatch]
max_turns: 35
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, AskUserQuestion, TodoWrite]
---

Map the user flow for returning an online order in our clothing shop app, from order history to refund confirmed. Customers can return within 30 days, choose a refund to card or store credit, and either print a label or show a QR code at a drop-off point. Write it to flow.md, no screens yet.
