# UX Grandmaster for Figma

The method of UX Grandmaster as custom skills for the Figma agent and Figma Make. Each skill is one Markdown file in [`skills/`](skills/). You add it in Figma, run it with a slash command on what you selected, and it leaves a result in a fixed format next to your design.

Version 1.0.0. These skills were written on 2027-01-02 from the 34 skills of the plugin, Figma's 18 official MCP skills, the open-source skills Figma lists, and Figma's own pages about the agent. They have not been run inside Figma yet: see [What is not verified](#what-is-not-verified).

Each skill was written by one agent and then checked by agents that had not written it, in three rounds: against our method, against Figma's typings and notes, and in dry runs on paper. The numbers are in [docs/build-log.md](../docs/build-log.md) under 2027-01-02.

## The skills

<!-- skills:start -->
| Skill | Name | What you get | Category |
|---|---|---|---|
| [`/uxg-start`](skills/uxg-start.md) | Plan a design task | The size of the task, its phase, the open gate and up to three next steps | Workflows |
| [`/uxg-brief`](skills/uxg-brief.md) | Frame the problem and write the brief | A problem statement you confirmed and a one-page brief before anything is drawn | Research and strategy |
| [`/uxg-desk-research`](skills/uxg-desk-research.md) | Research a design question from sources | Findings with source, date and confidence, a product teardown and implications | Research and strategy |
| [`/uxg-research-plan`](skills/uxg-research-plan.md) | Plan user research | Interview guide, usability test plan or survey, with screener and consent words | Research and strategy |
| [`/uxg-synthesis`](skills/uxg-synthesis.md) | Turn research notes into insights | Clusters, insights with participant counts, and ranked How might we questions | Research and strategy |
| [`/uxg-flow`](skills/uxg-flow.md) | Map a flow or information architecture | A flow as a diagram or outline. With no screens yet: where users may get stuck | Research and strategy |
| [`/uxg-directions`](skills/uxg-directions.md) | Explore different design directions | Two to four directions that differ on one decision, side by side as sketches | Research and strategy |
| [`/uxg-design`](skills/uxg-design.md) | Design a screen from your library | A screen from your library, with every needed state, real copy and a self-check | Generation |
| [`/uxg-make`](skills/uxg-make.md) | Build and check a Figma Make prototype | A Make prototype with real controls, each state reachable and a check in chat | Generation |
| [`/uxg-states`](skills/uxg-states.md) | Find and design missing states | Which of 12 states each screen lacks, and the missing ones as frames on request | Critique |
| [`/uxg-copy`](skills/uxg-copy.md) | Review and write interface copy | A copy table for your screen with the current text, the proposed text and why | Critique |
| [`/uxg-polish`](skills/uxg-polish.md) | Polish a screen that looks off | A polished duplicate next to the original, with each change and its reason | Critique |
| [`/uxg-critique`](skills/uxg-critique.md) | Critique a design with ranked issues | Issues ranked by severity, each with its layer, a named principle and a fix | Critique |
| [`/uxg-walkthrough`](skills/uxg-walkthrough.md) | Walk through a flow as a first-time user | The steps where a first-time user is likely to get stuck, each with a fix | Critique |
| [`/uxg-accessibility`](skills/uxg-accessibility.md) | Audit accessibility against WCAG 2.2 AA | Measured contrast and target sizes, a result per criterion, a Not tested list | Critique |
| [`/uxg-platform`](skills/uxg-platform.md) | Check platform guidelines | Findings against iOS, Android and other platform guidelines, with dated sources | Critique |
| [`/uxg-system-check`](skills/uxg-system-check.md) | Check a design against its design system | Counts of what is on and off your design system, ranked findings and proposals | Design systems |
| [`/uxg-system-audit`](skills/uxg-system-audit.md) | Audit a design system library | Counts and ranked findings for your library's variables, modes and components | Design systems |
| [`/uxg-ready`](skills/uxg-ready.md) | Check if a design is ready for handoff | Ready, not ready or cannot say yet, with each blocker and a fix for it | Critique |
| [`/uxg-handoff`](skills/uxg-handoff.md) | Write a handoff spec for developers | A 12-part developer spec and acceptance criteria, read from your frames | Workflows |
| [`/uxg-metrics`](skills/uxg-metrics.md) | Plan how to measure a design | A measurement plan next to your flow, and a readout when the counts come back | Research and strategy |
| [`/uxg-feedback`](skills/uxg-feedback.md) | Sort design feedback and plan replies | Each comment sorted by type of claim, with a response and a draft reply | Workflows |
| [`/uxg-present`](skills/uxg-present.md) | Plan a design presentation | The ask, the story on your screens, minutes that add up, a one-pager or a deck | Workflows |
| [`/uxg-case-study`](skills/uxg-case-study.md) | Review a portfolio case study | The gaps in your case study and a walk-through order of under ten minutes | Critique |
<!-- skills:end -->

Every skill works alone. Figma runs only the first skill of a prompt, and a skill cannot start another one.

## Add a skill in Figma

1. Download the skill's file from [`skills/`](skills/), for example `uxg-critique.md`.
2. In a Figma Design, FigJam, Slides or Make file, open the agent's prompt box and choose **Skills**, then **Add skill**, then **Upload a file**.
3. Choose the file and confirm with **Add**.
4. Type `/` in the prompt box and pick the skill, or type its name after the slash.

A skill you added is also served to outside agents that are connected to your account through the Figma MCP server.

### From an agent that is connected to Figma

An agent with the Figma MCP server can create the skills for you with the server's `create_custom_skill` tool: the name and the description come from the file's frontmatter, and the instructions are the rest of the file. The tool asks you to confirm each skill and to choose the plan it is saved in. Sharing and publishing are done in Figma.

## Use a skill

- Select the frames first. A skill works on what you selected, attached, linked or named, and asks when it cannot tell.
- One skill per prompt.
- A review adds one report frame next to your design, named `UX <Result> - <target>`, and answers briefly in chat. Say "chat only" to get the whole answer in chat and nothing in the file.
- A review never changes your layers. Skills that change a design work on a copy beside the original, unless you say to edit in place.
- The agent's work costs AI credits. Point a skill at one screen or one flow, not at a whole file.

## Test before you publish

Test each skill on a duplicate of a real file, with a real prompt:

1. Run it on one selected screen and read the result against the skill's "Output" section.
2. Run it with nothing selected: it should ask one question and stop.
3. Run it a second time: it should add a new result beside the first and delete nothing.
4. Say "chat only": nothing should be added to the file.
5. Where the result was wrong, find the step the agent misread and fix that step in `src/`, then build again.

## Publish to the Figma Community

1. In Figma, open the agent's prompt box, then **Skills**, then **Manage skills**.
2. Select the skill, open **More actions**, and choose **Publish**, then **Community**.
3. Fill in the listing. The text for each skill is in [`listing.json`](listing.json): name, tagline, description, category, example prompts and an idea for the cover image. Figma recommends a cover of 1920 by 1080 px and takes up to 9 more images. It asks for a support contact.
4. Publish. To send a later version, select the skill and choose **Publish changes**.

Figma's Creator Agreement does not allow a resource whose main purpose is advertising, or one that advertises files outside the Community. The skills and the listing texts contain no web address and no promotion: keep it that way.

## List the skills in Figma's open list

Figma keeps an open list of skills for the MCP server in the repository `figma/community-resources` (`agent_skills/README.md`). It takes one entry per skill by pull request or issue. The rules there: the name must not start with "Figma", the description is objective, entries are in alphabetical order, the repository has the topics `figma` and `figma-mcp`, and it has a license file (MIT is accepted).

## How the files are made

- Sources are in [`src/`](src/), one file per skill. A line such as `{{shared:severity}}` stands for a block in [`src/_shared/`](src/_shared/), so the rules that every skill needs are written once.
- `node scripts/build-figma-skills.mjs` fills in the blocks, writes `skills/`, and checks every file: Figma's limits (name, description of at most 1,024 characters, the whole file within 65,536 bytes), frontmatter with `name` and `description` only, no reference to the helper, subagents, project files, other products or web addresses, only tools that the Figma MCP server has, only skills that exist, and no verdict that claims WCAG conformance.
- The same build checks [`listing.json`](listing.json): one entry per skill, a title of at most 40 characters that no other skill has, a tagline of at most 80, a description of 500 to 900 characters with the closing line, three example prompts that start with the skill's command, and an idea for the cover image. It also writes the table of skills above.
- `npm test` computes every contrast ratio that a skill states with the plugin's own contrast code, compares every WCAG criterion number and name with W3C's list, and compares the sample sizes and the A/B check values in `uxg-metrics` with the plugin's own statistics code.
- Change a skill in `src/`, never in `skills/`. Run the build, then `node scripts/build-figma-skills.mjs --check`.

## What is not verified

Figma's help center could not be opened from the session that wrote these skills. Its content was read through search summaries; Figma's blog, its legal pages, its official skill repository and the live tool definitions of its MCP server were read directly.

- The skills were not run by the Figma agent. How well it follows each step is unknown until they are tested in Figma.
- Whether the in-app agent has the same tools as the MCP server, and how it passes the selection to a skill.
- Whether a skill is still in effect when you answer its question without typing the command again.
- Whether the upload counts characters or bytes, whether the frontmatter counts, and what it does with frontmatter fields other than `name` and `description`. The files use only those two and stay within 65,536 bytes as a whole.
- Which skill names Figma reserves.
- The exact fields, limits and categories of the Community form, whether skills are reviewed before they go live, and which license a Community skill page shows.
- Whether people who saved a skill get a new version by themselves after **Publish changes**.
- Native annotations, Figma specs, web search, connectors and library guidelines depend on plan and rollout. The skills use them only on request or when present, and say so when they are missing.

## What this edition leaves out

- The plugin's helper program. Figma skills cannot run scripts, so there is no code scan, no axe run and no data analysis from files. `uxg-metrics` carries a sample size table and check values from the helper; contrast is computed by the agent, in a tool when it has one, and marked "computed by hand, not machine-checked" when it has none.
- An independent reviewer. A skill cannot start another agent. A skill that checks its own work says so in its first sentence and follows the fresh-eyes protocol.
- A check of the built product against the spec, and a skill that writes component documentation. Neither exists yet.
- Review at other widths. A review reads the frames that exist and lists other widths under "Not tested".

## License

MIT, as the rest of this repository.
