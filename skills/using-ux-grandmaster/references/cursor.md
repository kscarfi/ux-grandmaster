# Grok Build (formerly Cursor)

- **`uxg` path:** the plugin's `scripts/uxg.mjs`: two folders up from this skill's folder.
- **Subagents:** UX Grandmaster's agents are installed from the plugin's `agents/` folder: `design-critic`, `accessibility-auditor`, `research-scout`, `usability-walker`. Give a subagent the full `uxg` command. If subagents are not available in your mode, use the fresh-eyes fallback in `critiquing-designs`.
- **Questions:** ask one framing question at a time in chat and wait for the answer.
- **Short commands:** the plugin's `commands/` folder: `/brief`, `/research`, `/critique`, `/a11y`, `/handoff`, `/ux-check`. If they are not listed, ask in words.
- **Always-on rule:** the plugin's `rules/AGENTS.md` reminds the agent to use UX Grandmaster on design work.
