# GitHub Copilot

- **`uxg` path:** the plugin's `scripts/uxg.mjs`: two folders up from this skill's folder. Copilot does not fill in path variables in agent files, so give a subagent the full command.
- **Subagents:** UX Grandmaster's agents are installed as custom agents (`design-critic`, `accessibility-auditor`, `research-scout`, `usability-walker`). They can read, search, run commands and open pages, but not edit files. If they are not available, use the fresh-eyes fallback in `critiquing-designs`.
- **Questions:** ask one framing question at a time and wait for the answer.
- **Short commands:** in an interactive session, `/ux-grandmaster:brief`, `:research`, `:critique`, `:a11y`, `:handoff` and `:ux-check`. In other modes, ask in words.
- **Always-on rule:** the plugin adds a short instruction to use UX Grandmaster on design work.
