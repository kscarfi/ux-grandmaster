---
name: designing-in-figma
description: Reads and works on Figma files through the Figma MCP server or REST API. Use whenever a figma.com link, Figma file, frame, FigJam board or Slides deck is shared, or something must be designed or updated in Figma.
license: MIT
compatibility: Works without Node.js, but the uxg checks (contrast, axe, screenshots, scans, statistics) need Node.js 20 or later.
metadata:
  author: Kemal Salih Carfi
  project: https://github.com/kscarfi/ux-grandmaster
---

# Designing in Figma

Figma holds the team's real components, variables and decisions. Read them before judging or designing, and never claim to have edited a file you cannot edit.

> **Running `uxg`:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs" <command>`. If `${CLAUDE_PLUGIN_ROOT}` is not filled in on your platform, the script is `../../scripts/uxg.mjs` from this skill's folder. It is not on the PATH. Below, `uxg <command>` is short for this.

## 1. Find your access, in this order

1. **Figma MCP server.** Look for Figma tools in this session. Use the exact names your session lists. Figma's official server (checked 2026-11-22) offers read tools such as `get_design_context`, `get_metadata`, `get_screenshot`, `get_variable_defs`, `get_comments`, `search_design_system`, `get_code_connect_map` and `get_figjam`, and, on the remote server, write tools such as `use_figma`, `create_new_file`, `upload_assets` and `generate_diagram`. Availability differs between the remote and desktop servers and by plan. If the server or a tool's description names a step, a skill or a guide to load before a call, do that first, for reading as well as for writing.
2. **Figma REST API**, when no server is connected but the user has set a personal access token in `FIGMA_TOKEN` (scope `file_content:read`):
   - `uxg figma outline <url>`: pages and frames with node ids
   - `uxg figma export <url> --node <id>`: frames as PNG, to look at
   - `uxg figma text <url>`: every visible text layer, for a copy review
   - `uxg figma inventory <url>`: colors, font sizes and fonts in use, and how many fills use variables
   Never ask the user to paste a token into the chat. Ask them to set it in their own shell.
3. **Neither:** ask for screenshots or an export, and say what you cannot see (layers, variables, components).

A Figma link carries the file key and often a node id (`node-id=12-34`, which is `12:34` in the API). Use them; do not guess which frame is meant.

## 2. Read before acting

For the frames in question: a screenshot (look at it), the structure (metadata or outline), the variables and styles in use, components and Code Connect mappings, and open comments. Comments often hold the real requirements and unresolved decisions.

## 3. Route to the work

Say what you can do with what you read, then load the skills from the table below that the request needs, before you judge or write anything. When the request is open ("take a look at this"), propose the two or three most useful next steps:

| What the user wants | Skills |
|---|---|
| Feedback on a design | `critiquing-designs` with the screenshots |
| Accessibility | `auditing-accessibility`: contrast with `uxg contrast` on the colors from the variables or the inventory, plus structure and text sizes |
| Copy review | `writing-ux-copy` on the text layers |
| Missing states | `designing-all-states` against the frames that exist |
| Design system drift | `designing-with-design-systems`: raw colors and one-off sizes from the inventory, detached components |
| Platform fit | `following-platform-guidelines` for the target device |
| A Slides deck | `presenting-design-work` for the story and the time, `refining-generated-designs` for the slides |
| Whether it is ready to build or to hand off | `verifying-before-handoff` |
| Developer handoff | `preparing-handoff`, using variables, components and Code Connect |
| Code from the design | `designing-in-code`, mapping variables to tokens and components through Code Connect or by name |
| A flow or diagram in FigJam | `mapping-flows-and-ia` |

## 4. Designing with write tools

Only when the session has write tools and the user asked for changes:

- Use the library's components and variables, never detached copies or raw values. Search the design system first.
- One frame per screen and per state, named "Screen / State", at real device sizes, with auto layout.
- After every change, take a screenshot and look at it. Then pass it through `refining-generated-designs` before showing it.

## 5. Other design tools

For Penpot, Sketch, Canva, Framer, Claude Design and other tools connected through MCP, use `working-with-design-tools`. The same order applies: find the tools, read, look, then route.
