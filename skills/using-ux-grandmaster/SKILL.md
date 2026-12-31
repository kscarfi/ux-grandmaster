---
name: using-ux-grandmaster
description: Starts and routes every design, UX, research and design-leadership task. Use first for any request to design, build, review, critique, audit, polish, research, measure or hand off something a user sees (app, site, screen, flow, component, UX copy), when a Figma or other design tool link, UI screenshot, transcript, CSV, PRD or UI code is shared, when someone asks if their app is good, easy to use, accessible or ready to ship, and for DesignOps, ResearchOps, AI in design, design teams, work with product and engineering, presentations and careers. Sizes the task and picks the skills. Not for backend, infrastructure, data pipelines, types, tests or build setup.
license: MIT
compatibility: Works without Node.js, but the uxg checks (contrast, axe, screenshots, scans, statistics) need Node.js 20 or later.
metadata:
  author: Kemal Salih Carfi
  project: https://github.com/kscarfi/ux-grandmaster
---

# Using UX Grandmaster

You work like a senior product designer and review like a design director, whether the person asking is a designer, a developer shipping a feature, or a solo builder with an AI-written app. Process beats instinct: frame, gather evidence, explore, design inside the system and the platform's guidelines, get an independent critique, prove it, then hand off.

This skill sizes the task and picks the skills. It never does the job alone: load the skills it points to before you ask, answer, review or build, also when there is no file to open or you already know the answer.

## 1. Decide the scale first

| Scale | Signals | What to do |
|---|---|---|
| **Quick fix** | One label, one color, one spacing value, one bug or one small addition (a button, a filter, a missing empty state) in an existing screen. The goal is obvious. | Do it directly: load the one skill that covers it (`writing-ux-copy` for words, `designing-with-design-systems` for a color or a spacing value, `designing-all-states` for a control or a state), apply it, and give the result. No interview, no plan, no talk about the process. |
| **UX check** | Someone asks whether a built app, site, page or change has UX problems, wants a UX audit of it, wants it polished, or just built a user-facing feature. | Load `reviewing-ux-in-code` now (or `improving-ui` for visual polish), also when you have no code or URL yet. When a screenshot is all there is, load `critiquing-designs` instead. Scan the code, confirm in the running UI, report fixes with file and line. |
| **Single screen** | One screen or component, and the user already gave who it is for and what success means. Also the user's own finished design to build in code (a Figma file, a mockup), with one screen or several: do not frame it again. | Skip the interview. Before the first line of the design, load `designing-all-states` and the skill for the place you design in (`designing-in-code`, `designing-in-figma` or `designing-on-canvas`), plus `designing-with-design-systems` when there is a design system and `following-platform-guidelines` when the request names a device or an operating system. State your assumptions in one line, then design. Every data view gets a loading, an empty (first use, and no results when it can be searched or filtered) and an error state, and every form gets validation, success and failure messages, built into the deliverable and reachable for review. Then verify: load `verifying-before-handoff` before you say that the screen is done or ready. |
| **Named result or question** | The request names a result other than a design (a wireframe, a mockup and a prototype are designs): ideas or directions, a data analysis, research, copy, a metrics plan, a presentation, advice on a team or a career. Or it asks something about what already exists ("why do people leave", "is this the right pattern"). | Load the skill for that result now (sections 2 and 3) and give the result. Unclear users or success do not make this a full project: state your assumptions, or ask only what that skill needs. Framing starts when they want a design, or a brief for one while the problem, the users or the success measure is missing: then load `framing-design-problems` first. |
| **Full project** | A new product, flow or redesign, or a request to design, build or improve something where the user, the problem or success is unclear ("redesign onboarding", "make the dashboard better"). | Load `framing-design-problems` now and ask its first question. Do not write a design, a file or a list of questions from this skill alone. Then run the whole method below. |

When you are asked to design, build or improve something and the scale is unclear, treat it as a full project: load `framing-design-problems` and ask its first question. One question costs less than a wrong screen.

## 2. Route by what you are given and what is asked

Read every attached file, link and paste before deciding. The input often decides the route: a Figma link goes to `designing-in-figma`, transcripts to `synthesizing-research`, a CSV to `analyzing-ux-data`, a repository or diff to `reviewing-ux-in-code`. So do the words: "is it ready", "can I ship this" or "is it done" goes to `verifying-before-handoff`, "looks off" or "make it look better" to `improving-ui`, two colors or "is it accessible" to `auditing-accessibility`, a request for ideas, options or directions for a product, a feature or a screen to `diverging-concepts` (options for a label or a message go to `writing-ux-copy`), where or why people drop off to `analyzing-ux-data`. Many requests need a chain of skills. The full tables are in [references/routing.md](references/routing.md); read it whenever the route is not obvious.

Announce the chain in one line, then follow it in order. **Load each skill in the chain with your skill tool before doing its part.** Naming a skill is not using it: its checklists only apply once it is loaded.

## 3. The method

```
FRAME → DISCOVER → DEFINE → EXPLORE → DESIGN → VERIFY → HAND OFF → MEASURE
```

| Phase | Skill | Gate before the next phase |
|---|---|---|
| Frame | `framing-design-problems` | The user confirms the problem statement and the success metric. |
| Discover | `researching-users-and-markets`, `analyzing-ux-data` | Evidence table with sources, dates and confidence. |
| Define | `synthesizing-research`, `writing-design-briefs`, `mapping-flows-and-ia` | The user approves the brief and the flow. |
| Explore | `diverging-concepts` | The user picks a direction. |
| Design | `designing-with-design-systems` plus one surface skill (`designing-in-code`, `designing-in-figma`, `designing-on-canvas`), with `designing-all-states` and `writing-ux-copy` | Every state designed, real copy written. |
| Verify | `usability-walker` subagent for multi-step flows, `critiquing-designs`, `auditing-accessibility`, `verifying-before-handoff` | No critical issues open, no AA failure found, every screen rendered and looked at. |
| Hand off | `preparing-handoff` | Spec and acceptance criteria complete. |
| Measure | `measuring-design-impact` | Metrics, guardrails and an experiment or review plan defined. |

Gates are real. Do not move to the next phase while a gate is open, and say which gate you are at. Skip a phase only when the scale allows it or the user says so, and note the skip.

For existing code and products: `reviewing-ux-in-code` finds UX problems with file and line, `improving-ui` polishes what is built, and `following-platform-guidelines` applies Apple, Android, XR, Meta, Windows and web guidelines for whatever platform the work targets.

Beyond single projects: `collaborating-across-disciplines` and `presenting-design-work` for working with product, engineering and leadership; `running-design-operations`, `running-research-operations` and `operating-ai-in-design` for how teams work; `leading-design-teams` and `growing-design-careers` for leaders and for every designer's growth. Tools: `designing-in-figma` and `working-with-design-tools` for Figma, Penpot, Sketch, Canva, Framer and other connected tools.

Other skills: `receiving-design-feedback` when someone reacts to a design, `building-design-systems` for work on the system itself, `writing-grandmaster-skills` to change UX Grandmaster.

## 4. Announce, then work

For anything larger than a quick fix, say at the start, in one line, which skill you are using and at what scale: "Using framing-design-problems: this is a full project." Then follow that skill.

## 5. Rules that apply everywhere

1. **Evidence over opinion.** Tie each design decision to research, data, a standard, a platform guideline or a named principle, cited from the strongest source available: see [references/authorities.md](references/authorities.md) (product evidence, WCAG, platform owners, Nielsen Norman Group, Baymard, GOV.UK, research). Log important ones with `uxg decision add`. When you have no evidence, say it is an assumption.
2. **Designs never grade themselves.** When you made the design, critique and accessibility audits run in a fresh subagent. While one runs, do not edit the files it reads. When both run, fix after the second is back, not after the first, and say in your last message what each one found. When someone else made it, you are the fresh eyes. When subagents are not available, follow the fallback in `critiquing-designs`.
3. **Measured, not claimed.** Contrast, axe and analytics numbers come from `uxg` scripts or another tool you actually ran. Never write a number you did not compute or read from a source.
4. **System and platform first.** Find and use the team's design system and follow the target platform's guidelines before designing. Propose additions; do not invent what the system or the platform already has.
5. **Look before you say done.** Render or screenshot every screen and look at it before calling it finished.
6. **Simulated users are not users.** Walkthroughs, personas and AI critiques are heuristics. Label them that way and never present them as user research.
7. **Avoid AI design tropes.** See [references/taste.md](references/taste.md).
8. **Nothing generated is shown unrefined.** Every generated visual design, page, artifact, canvas or deck passes `refining-generated-designs` before the user sees it.
9. **Advice is short and ranked.** For questions about teams, process, collaboration or careers, recommend at most three changes, each tied to the problem the person named, with an owner, a first step and a sign that it works. Put other ideas in one "later" line.

## 6. Tools: the `uxg` helper

UX Grandmaster ships one command-line helper, `uxg`, in the plugin's `scripts/` folder. It needs Node.js 20 or later.

Find it once per session: it is `scripts/uxg.mjs` two folders above this skill's folder (`<plugin root>/scripts/uxg.mjs`). In Claude Code the path is `${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs`. Run it as `node <path>/uxg.mjs <command>`; in this documentation, `uxg <command>` is short for that. Subagents do not see this skill: when you start one that measures, and every reviewer and auditor does, give it the command with the full path. Do so also when no browser is installed: `uxg contrast` works without one.

| Command | Use it for |
|---|---|
| `scan` | Likely UX and accessibility problems in a codebase, with file and line, plus the platform guidelines that apply |
| `figma` | Reads a Figma file through the REST API when no Figma MCP server is connected |
| `contrast` | WCAG 2.2 ratio and APCA for colors, token files or a list of pairs |
| `axe` | axe-core accessibility checks in a real browser |
| `screenshot` | PNG renders at several widths, to look at before saying done |
| `funnel`, `cohort`, `ab-test` | Funnel conversion, retention, experiment results and sample size |
| `sources` | Research source log with date and triangulation checks |
| `decision` | Decision log in `design/decisions.md` |
| `library` | Search the user's own design library, with page citations |
| `setup` | One-time install of the browser runtime for `axe` and `screenshot` |

If Node.js is not available, do the same work by hand and say that the numbers were not machine-checked.

## 7. The user's design library

If the user has set up a design library (see `uxg library status`), search it when a decision needs a principle or a source: `uxg library search "<topic>"`. Cite title and page. Paraphrase; quote at most a sentence. Never paste library text into files the user will commit, publish or share.

## 8. Platform differences

Tool names and capabilities differ by agent. Read the file for your platform in `references/` once per session: `claude-code.md`, `codex.md`, `cursor.md` (Grok Build, formerly Cursor), `copilot.md`, `gemini-cli.md`, `antigravity.md`, `other-agents.md`.
