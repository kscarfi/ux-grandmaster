# Other agents

For OpenCode, Factory Droid, Kiro, VS Code, Kimi Code, Devin, Pi, Hermes and any agent that reads Agent Skills:

- **`uxg` path:** the plugin's `scripts/uxg.mjs`: two folders up from this skill's folder. If you only have the skills folder, clone https://github.com/kscarfi/ux-grandmaster and use `scripts/uxg.mjs` from there.
- **No subagents:** use the fresh-eyes fallback in `critiquing-designs` and `auditing-accessibility`, and say in the report that the review was not independent.
- **No question tool:** ask one question at a time in plain text.
- **No shell:** do the checks by hand and say that numbers were not machine-checked.
- **No always-on note:** if UX Grandmaster does not start by itself on design work, the user can add the paragraph from the README ("Make it start every time") to the project's `AGENTS.md`.
