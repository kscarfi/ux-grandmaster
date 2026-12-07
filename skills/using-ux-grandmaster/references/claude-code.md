# Claude Code

- **Subagents:** start them with the Agent tool (named Task in some versions): `ux-grandmaster:design-critic`, `ux-grandmaster:accessibility-auditor`, `ux-grandmaster:research-scout`, `ux-grandmaster:usability-walker`.
- **Questions:** use the question tool (AskUserQuestion) for one framing question at a time.
- **Short commands:** the user can type `/ux-grandmaster:brief`, `/ux-grandmaster:research`, `/ux-grandmaster:critique`, `/ux-grandmaster:a11y`, `/ux-grandmaster:handoff` or `/ux-grandmaster:ux-check`. Each one starts the matching skill.
- **Figma:** use the Figma MCP tools if they are connected.
