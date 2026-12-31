# Claude Code

- **`uxg` path:** `${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs`. Claude Code fills in the plugin root in skill text; when reading this file directly, use the skill's base directory and go two folders up.
- **Subagents:** start them with the Agent tool (named Task in some versions). UX Grandmaster's agents are `ux-grandmaster:design-critic`, `ux-grandmaster:accessibility-auditor`, `ux-grandmaster:research-scout` and `ux-grandmaster:usability-walker`. They can read files, run commands and look at Figma, but not edit files or start other agents. They see only the prompt you write.
- **Questions:** use the question tool (AskUserQuestion) for one framing question at a time, with likely answers as options.
- **Short commands:** the user can type `/ux-grandmaster:brief`, `/ux-grandmaster:research`, `/ux-grandmaster:critique`, `/ux-grandmaster:a11y`, `/ux-grandmaster:handoff` or `/ux-grandmaster:ux-check`. Each one starts the matching skill.
- **Design library:** if the user chose a folder at install, a note at the start of the session names it. In a shell, pass it with `--dir` the first time (`uxg library index --dir <folder>`); `uxg library` remembers it afterwards.
- **Session start:** a hook adds a short note about UX Grandmaster at the start of each session. It needs no Node.js.
- **Figma:** use the Figma MCP tools if they are connected (`/mcp` shows them).
- **Claude chat (not Claude Code):** skills and commands load, but there are no subagents, hooks or helper scripts. Use the fallbacks in each skill.
