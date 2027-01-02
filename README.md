<p align="center"><img src="assets/icon.png" width="96" height="96" alt=""></p>

# UX Grandmaster

A design methodology for AI agents. With UX Grandmaster installed, your agent works the way a senior product designer works: it frames the problem before drawing, uses evidence, designs inside your design system and your platform's guidelines, gets an independent critique, measures accessibility instead of guessing, and checks everything it generates before you see it.

It is built for everyone who shapes a product with an AI agent:

- **Designers at every level**, from intern to head of design: framing, research, flows, design, critique, accessibility, handoff, measurement.
- **Developers and solo builders**, including people shipping AI-written apps: find UX and accessibility problems in your code with file and line, and fix them.
- **Researchers**: research plans, sourced desk research, synthesis with honest evidence counts, ResearchOps.
- **Design leaders**: DesignOps, team structure, hiring, career ladders, AI policy for design teams, presenting design's impact.

## What it does differently

Measured with Claude Haiku 5.5 as the agent and Claude Sonnet 5.6 as the judge, 5 runs per request (1.3.1, 2026-12-31). A score is the share of checks passed. Checks that only the plugin can pass are left out:

| Request | Without UX Grandmaster | With UX Grandmaster |
|---|---|---|
| "Design a money transfer screen for our banking app" | 0.14: designed a screen at once, and asked about the tech stack and the limits only afterwards | 1.00: designed nothing yet, and first asked who uses the screen |
| "Build the transaction history screen" (users and goal given) | 0.24: the list, with no loading or error state in any run | 0.96: loading, empty and error states designed |
| "My 6 designers feel isolated and handoffs are messy" | 0.60: mostly a long list of good practices | 1.00: a few owned, measurable changes aimed at the two problems |
| "Give me directions" | 0.73: directions often too similar | 1.00: distinct in kind, each with its downside |
| "Review this visionOS view" | 0.84: found the problems, mostly without citing Apple's guidelines | 1.00: applied and cited them |
| "Make a landing page" | 0.84: often without feedback after the form is sent | 0.96: with it in 4 of 5 runs |

The gain is small on "How should we measure this?" (0.93 to 1.00): the model does that well on its own. One weakness is open: in write-ups of interviews, a small model still slips in small claims that the notes do not support, with or without the plugin. UX Grandmaster stays out of the way of backend, coding and other work that is not design (0 starts in 36 runs). Every result, failures included, and the comparisons with 1.3.0 and 1.2.0 are in [evals/RESULTS.md](evals/RESULTS.md).

## Install

Each command below was tested on the date in [docs/platforms.md](docs/platforms.md).

**Claude Code**

```
/plugin marketplace add kscarfi/ux-grandmaster
/plugin install ux-grandmaster@ux-grandmaster
```

**Codex CLI**

```bash
codex plugin marketplace add kscarfi/ux-grandmaster
```

```bash
codex plugin add ux-grandmaster@ux-grandmaster
```

**GitHub Copilot CLI**

```bash
copilot plugin marketplace add kscarfi/ux-grandmaster
```

```bash
copilot plugin install ux-grandmaster@ux-grandmaster
```

**Gemini CLI**

```bash
gemini extensions install https://github.com/kscarfi/ux-grandmaster
```

**Qwen Code** (skills only: Qwen Code 0.35 does not load the short commands, agents or context file of a plugin with an Agent Plugins manifest)

```bash
qwen extensions install https://github.com/kscarfi/ux-grandmaster:ux-grandmaster
```

**Antigravity**

```bash
agy plugin install https://github.com/kscarfi/ux-grandmaster
```

**Factory Droid**

```bash
droid plugin marketplace add https://github.com/kscarfi/ux-grandmaster
```

```bash
droid plugin install ux-grandmaster@ux-grandmaster
```

**OpenCode:** clone the repository and add its `skills` folder to `opencode.json`:

```json
{ "skills": ["/path/to/ux-grandmaster/skills"] }
```

**Grok Build (formerly Cursor), VS Code agent plugins, Kiro and other Agent Skills clients:** the repository ships a Cursor-format manifest, which Grok Build reads, and an [Agent Plugins](https://agent-plugins.org) manifest; installs on these were not tested yet. Any agent that reads Agent Skills can load the `skills/` folder.

### Make it start every time

UX Grandmaster works best when the agent knows about it from the first message. Most platforms get a short note at the start of every session:

| Platform | How the note arrives | What you do |
|---|---|---|
| Claude Code | Session hook | Nothing. The edition in the Claude directory has no hook: add the paragraph below to your project's `CLAUDE.md` |
| GitHub Copilot CLI | Always-on rule | Nothing |
| Gemini CLI | Context file (`GEMINI.md`) | Nothing |
| Grok Build (formerly Cursor), Antigravity | Always-on rule (`rules/AGENTS.md`) | Nothing |
| Codex CLI | Session hook | Codex asks once whether you trust the hook. Choose to trust it, or review it first with `/hooks` |
| OpenCode, Qwen Code, Factory Droid, VS Code, Kiro and others | No note | Add the paragraph below to your project's `AGENTS.md` |

```markdown
When a request involves designing, building, reviewing or researching anything a user sees,
load the using-ux-grandmaster skill first, before writing any design, code or review.
Backend, data pipeline, type, test and rename work does not use it.
```

The helper scripts need [Node.js](https://nodejs.org) 20 or later. Rendering and axe checks also need a one-time `node scripts/uxg.mjs setup`, which installs Playwright and axe-core into `~/.ux-grandmaster/runtime`. A Playwright in your own project is used only with `--use-project-playwright`, because that runs the project's code.

## How it works

You talk to your agent as usual. UX Grandmaster reads your message and anything you attach, then picks one skill or a chain of skills:

| You give it | It starts with |
|---|---|
| A vague design request | Framing questions, one at a time |
| A Figma link | Reading the file through the Figma MCP server (or the REST API), then critique, accessibility, copy, handoff or code |
| A Penpot, Sketch, Canva, Framer or other design tool link | The tools that are connected, then the same checks |
| A screenshot | An independent critique |
| Your app's code or a pull request | A UX review with file and line, then UI improvements |
| Interview notes or transcripts | Research synthesis with evidence counts |
| A CSV or analytics export | Funnel, cohort or experiment analysis, computed by script |
| A question about your team, process or career | DesignOps, leadership or career guidance, short and ranked |

Every project moves through the same phases, with a gate before each next step:

```
FRAME → DISCOVER → DEFINE → EXPLORE → DESIGN → VERIFY → HAND OFF → MEASURE
```

A one-line copy fix skips all of it. "Redesign our onboarding" starts at framing.

## Skills

| Area | Skills |
|---|---|
| Start and route | `using-ux-grandmaster` |
| Frame and discover | `framing-design-problems`, `researching-users-and-markets`, `analyzing-ux-data` |
| Define | `synthesizing-research`, `writing-design-briefs`, `mapping-flows-and-ia` |
| Explore | `diverging-concepts` |
| Design | `designing-with-design-systems`, `designing-in-code`, `designing-on-canvas`, `designing-all-states`, `writing-ux-copy`, `following-platform-guidelines` |
| Design tools | `designing-in-figma`, `working-with-design-tools` |
| Verify | `refining-generated-designs`, `critiquing-designs`, `auditing-accessibility`, `verifying-before-handoff`, `receiving-design-feedback` |
| Existing products and code | `reviewing-ux-in-code`, `improving-ui` |
| Hand off and measure | `preparing-handoff`, `measuring-design-impact` |
| Working with others | `collaborating-across-disciplines`, `presenting-design-work` |
| Operations | `running-design-operations`, `running-research-operations`, `operating-ai-in-design` |
| Leadership and growth | `leading-design-teams`, `growing-design-careers` |
| Design systems and meta | `building-design-systems`, `writing-grandmaster-skills` |

**Short commands:** `brief`, `research`, `critique`, `a11y`, `handoff` and `ux-check` start the matching skill. In Claude Code and in GitHub Copilot CLI's interactive mode, type `/ux-grandmaster:<name>`; in Gemini CLI, `/<name>`. Grok Build (formerly Cursor) finds them in `commands/`. On other agents ask in words, and UX Grandmaster picks the skill.

**Subagents for fresh eyes:** `design-critic`, `accessibility-auditor`, `research-scout`, `usability-walker`. A design is never graded by the agent that made it. They can read, search, look and measure, but not edit your files. On agents without subagents, the skills say so in the report and use a fresh-eyes checklist.

## Principles

1. **Process, not tips.** Workflows with gates, chosen automatically.
2. **Evidence over opinion.** Decisions trace to product evidence, WCAG, platform owners' guidelines, Nielsen Norman Group, Baymard, GOV.UK, research or named books, in that order of strength.
3. **Designs never grade themselves.** Critique and audits run in separate subagents.
4. **Measured, not claimed.** Contrast, axe and analytics numbers come from scripts.
5. **System and platform first.** Your design system and the platform's guidelines come before taste.
6. **Nothing generated is shown unrefined.** Pages, artifacts, canvases and decks pass a quality gate first.
7. **Simulated users are not users.** Walkthroughs and AI critiques are labeled as heuristics.

## The `uxg` helper

One command-line tool, `scripts/uxg.mjs`. The core commands have no dependencies.

| Command | What it does |
|---|---|
| `scan` | Likely UX and accessibility problems in web, SwiftUI, Jetpack Compose, Flutter and React Native code, with file and line, plus the platform guidelines that apply. Says when a scan is partial |
| `figma` | Reads a Figma file through the REST API: frames, text, the colors and type in use, and PNG exports |
| `contrast` | WCAG 2.2 ratio and APCA for color pairs, a list of pairs or a token file, in every theme |
| `axe` | axe-core WCAG 2.2 A and AA checks in a real browser |
| `screenshot` | Renders a page at several widths; reports sideways overflow and console errors |
| `funnel`, `cohort`, `ab-test` | Funnels by segment, retention, experiment results with a sample ratio check, sample size |
| `sources` | Research source log with date, staleness and triangulation checks |
| `decision` | Decision log in `design/decisions.md` |
| `library` | Searches your own design library, with page citations |
| `setup` | Installs the browser runtime for `axe` and `screenshot` |

```bash
node scripts/uxg.mjs scan path/to/your/app
```

## Platforms it knows

Web (WCAG 2.2, WAI-ARIA), Apple (iOS, iPadOS, macOS, watchOS, tvOS, visionOS, CarPlay), Android (phones, large screens, Wear OS, TV, cars, Android XR, AI glasses), Meta Horizon OS, Windows and Fluent, Flutter and React Native. Key numbers are quoted from the official pages with the date they were read, in [skills/following-platform-guidelines/references/platforms.md](skills/following-platform-guidelines/references/platforms.md).

## Figma and other design tools

With the Figma MCP server connected, UX Grandmaster reads frames, variables, components and comments, and with write access it designs using your library. Without it, set a personal access token with the `file_content:read` scope in `FIGMA_TOKEN` in your own shell, and `uxg figma` reads the file through the REST API. Penpot, Sketch, Canva, Framer, Webflow, Storybook and design system MCP servers work through whatever tools they expose.

Inside Figma, the method comes as custom skills for the Figma agent and Figma Make: one Markdown file per skill, added with **Skills > Add skill** and run with a slash command. See [figma/README.md](figma/README.md).

## Your design library

Point UX Grandmaster at a folder of design books and papers you own, and it cites them by title and page while it works. The index stays on your machine and nothing is uploaded. See [docs/library.md](docs/library.md).

## Evals

The suite in [evals/](evals/) runs with `claude plugin eval` and covers every skill, the four subagents, and 36 short requests that should or should not start UX Grandmaster. Two versions can be compared case by case with `--compare <ref>`. `node scripts/run-evals.mjs` runs it on a clean copy, with pinned models and a cost limit. Fixtures are original or MIT-licensed. Every run is recorded in [evals/RESULTS.md](evals/RESULTS.md) as it came out, including failures and mistakes in our own graders.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). New behavior starts with an eval that fails without it. The build, including every mistake the AI builder made and how it was caught, is in [docs/build-log.md](docs/build-log.md).

## Credits

Principles are paraphrased with attribution from Jakob Nielsen and Nielsen Norman Group, Jeff Gothelf (*Lean UX*), Adham Dannaway (*Practical UI*), Adam Wathan and Steve Schoger (*Refactoring UI*), Susan Weinschenk, InVision's DesignBetter books, Peter Merholz and Kristin Skinner, W3C WAI, and the Apple, Google, Meta and Microsoft design guidelines. Examples and evals use the [Leeward Design System](https://github.com/kscarfi/leeward-design-system).

Designed and directed by [Kemal Salih Carfi](https://kscarfi.com). Built with Claude Code.

## License

[MIT](LICENSE)
