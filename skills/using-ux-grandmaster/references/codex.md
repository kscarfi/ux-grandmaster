# Codex

- **`uxg` path:** the plugin's `scripts/uxg.mjs`: two folders up from this skill's folder.
- **Skill list:** Codex shows skill names without descriptions. When a design task starts and this skill is loaded, trust [routing.md](routing.md) for what each skill does.
- **Subagents:** if this Codex version cannot start subagents, run critiques and audits with the fresh-eyes fallback in `critiquing-designs`, and say so in the report.
- **Questions:** ask one framing question at a time in plain text and wait for the answer.
- **Short commands:** not available as slash commands. Ask in words: "critique this", "run an accessibility audit".
- **Session start:** a hook adds a short note about UX Grandmaster. Codex asks the user to trust it once, when it starts ("Hooks need review"; later in `/hooks`). Until then, the user can name this skill in the request.
