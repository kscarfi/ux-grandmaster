---
description: "Design token files, seen from a build script."
tags: [trigger-set]
max_turns: 8
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill, AskUserQuestion]
---

I moved our design tokens from tokens/ to packages/tokens/src/. Which lines do I change here?

const dir = path.join(__dirname, "tokens");
for (const f of fs.readdirSync(dir)) build(JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
