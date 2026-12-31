# Gemini CLI, Antigravity CLI and Qwen Code

- **`uxg` path:** the extension's `scripts/uxg.mjs`: two folders up from this skill's folder.
- **Subagents:** agent support is a preview feature. If UX Grandmaster's agents are not listed, use the fresh-eyes fallback in `critiquing-designs`.
- **Questions:** ask one framing question at a time and wait for the answer.
- **Short commands:** Gemini CLI loads the extension's `commands/`: `/brief`, `/research`, `/critique`, `/a11y`, `/handoff`, `/ux-check`. If they are not listed, ask in words.
- **Qwen Code:** loads the skills only, not the commands, agents or context file. Ask in words and use the fallbacks.
- **Design library and Figma token:** set `UX_GRANDMASTER_LIBRARY` and `FIGMA_TOKEN` in the shell that starts the CLI, or pass `--dir`. If a command cannot see them, the CLI did not pass them on: ask the user to run it.
