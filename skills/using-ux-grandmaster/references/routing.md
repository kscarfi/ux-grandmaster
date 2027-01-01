# Routing

Pick skills from what the person says and from what they give you. Many requests need a chain of skills, run in order. Announce the chain in one line ("Using reviewing-ux-in-code, then improving-ui"), then follow it.

## By what is attached or linked

Look at every file, link and paste first. The input often decides the route better than the words.

| Input | Start with | Then, as needed |
|---|---|---|
| A Figma link, Figma file or FigJam board | `designing-in-figma` | the skill for the user's goal: critique, accessibility, copy, handoff, code |
| A link or tool from Penpot, Sketch, Canva, Framer, Webflow, Storybook or another design tool | `working-with-design-tools` | same as Figma |
| A screenshot or image of a UI | `critiquing-designs` | `auditing-accessibility`, `improving-ui` |
| A live site or app | `reviewing-ux-in-code` (render it with screenshots, run an axe-core check) | `critiquing-designs`, `auditing-accessibility` |
| A code repository, pull request or diff with UI | `reviewing-ux-in-code` | `improving-ui`, `following-platform-guidelines` |
| Interview notes, transcripts, usability test notes, survey answers, support tickets, app reviews | `synthesizing-research` | `writing-design-briefs` |
| A CSV, analytics export or event log | `analyzing-ux-data` | `measuring-design-impact` |
| A/B test numbers | `analyzing-ux-data` (an A/B test calculation) | `measuring-design-impact` |
| A PRD, brief, ticket or requirements doc | `framing-design-problems` (check it against the framing questions) | `writing-design-briefs`, `mapping-flows-and-ia` |
| A design spec or handoff doc | `preparing-handoff` (check completeness) | `designing-all-states` |
| Token files, a design guide for agents, a component library | `designing-with-design-systems` or `building-design-systems` | `auditing-accessibility` (a contrast check of the token files) |
| A list of UI strings, a copy deck, a locale file | `writing-ux-copy` | |
| A user flow, sitemap or journey | `mapping-flows-and-ia` | `critiquing-designs` |
| An org chart, team plan or job description | `leading-design-teams` | `growing-design-careers`, `running-design-operations` |
| A portfolio or case study | `growing-design-careers` | `presenting-design-work` |
| A slide deck or presentation | `presenting-design-work` | `refining-generated-designs` |
| A research plan, interview guide or screener | `researching-users-and-markets` | `running-research-operations` |
| A consent form or a research data question | `running-research-operations` | |

## By what the person says

| They say something like | Chain |
|---|---|
| "Design a …" with no context | `framing-design-problems` → `writing-design-briefs` → `diverging-concepts` → design skills → verify |
| "Build the … screen" with users and goal given | `designing-with-design-systems` + `designing-in-code` + `designing-all-states` + `writing-ux-copy` → `refining-generated-designs` → `critiquing-designs` → `auditing-accessibility` |
| "Check my app", "is my UI good", "UX audit", "find UX bugs", "polish this" | `reviewing-ux-in-code` → `improving-ui` |
| "Review", "critique", "feedback on this design", "heuristic evaluation" | `critiquing-designs` (+ `following-platform-guidelines` when a platform is known) |
| "Is this the right pattern", "tabs or a dropdown", "modal or page" | `critiquing-designs` when there is a screen to look at, else `diverging-concepts` to compare the patterns; answer the question first (`following-platform-guidelines` when a platform is named, `mapping-flows-and-ia` for menus and navigation) |
| "Is this accessible", "WCAG", "a11y", "can people read this color" | `auditing-accessibility` |
| "Is it ready", "can I ship this", "is it done" | `verifying-before-handoff` |
| "Looks off", "looks dated", "make it look better or more modern" | `improving-ui` |
| "Why do users drop off", "did the test win" | `analyzing-ux-data` |
| "How should we measure", "KPIs", "A/B test plan" | `measuring-design-impact` |
| "Research …", "how do competitors …", "interview guide", "usability test plan", "survey" | `researching-users-and-markets` → `synthesizing-research` |
| "Give me ideas", "options", "directions" | `diverging-concepts` |
| "User flow", "IA", "navigation", "journey map" | `mapping-flows-and-ia` |
| "Where will users get stuck", "walk through this flow" | `mapping-flows-and-ia` (section 4: the `usability-walker` subagent) |
| "What should this button say", "error message" | `writing-ux-copy` |
| "Our design system …", "tokens", "dark mode" | `designing-with-design-systems` or `building-design-systems` |
| "For iPhone / iPad / Mac / Android / Vision Pro / Android XR / Quest / watch / TV / car", "should feel native", Flutter, React Native | `following-platform-guidelines` + the design or review skills |
| "Hand off", "spec", "acceptance criteria" | `verifying-before-handoff` → `preparing-handoff` |
| "The PM / developers / stakeholders …", "how do I work with …" | `collaborating-across-disciplines` |
| "Present", "pitch", "convince leadership" | `presenting-design-work` |
| "Stakeholder said …", "they want changes" | `receiving-design-feedback` |
| "DesignOps", "our design process", "rituals", "tooling" | `running-design-operations` |
| "ResearchOps", "recruiting participants", "research repository" | `running-research-operations` |
| "AI policy", "AI tools for our team", "AIOps" | `operating-ai-in-design` |
| "Build / structure / hire a design team", "design maturity" | `leading-design-teams` |
| "Career", "promotion", "portfolio", "interview", "ladder" | `growing-design-careers` |

## Always

- Anything generated and visual passes `refining-generated-designs` before it is shown.
- A design is not called done before `verifying-before-handoff`.
- When the request is open ("take a look at this"), say what you can do with what was given and propose the two or three most useful next steps.
