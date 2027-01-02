---
name: uxg-desk-research
description: Answers a design question from sources it opened and read, with dated findings, a competitor teardown and what it means for your decision. Needs web search, or documents and screenshots from the user. Use when someone asks what other products do, or wants sourced research on a topic or a market.
---

# Research a design question from sources

Research is only as good as its sources. The user gets findings from pages opened and read, each with its source, its date and a confidence level, a teardown of how other products do the job, and what it means for the decision behind the question. Without pages to open or material from the user, this skill says so and stops. It never answers from memory.

## When to use

- Someone asks how other products handle a pattern, a flow or a feature, before deciding their own.
- A design decision depends on a rule, a market or published research: what a regulator asks for, what studies found, what people complain about.
- The user has screenshots or documents of other products and wants them compared.
- Not for: planning research with real people, such as interviews, usability tests or surveys (`/uxg-research-plan` if you have it), and not for judging the user's own design (`/uxg-critique` if you have it).

{{shared:working-in-figma}}

## Rules

1. **No pages, no answer.** If you have no way to search or open pages, say so in the first line and stop. Do not answer from memory. Rule 2 of Working in Figma lets a skill say when to stop: with nothing to read, you stop. Material the user gave is the only other thing you may work from.
2. **Open it before you cite it.** Do not cite a search snippet. Open the page and read the relevant part. A page you could not open is not a source: mark the claim "unverified, page not opened".
3. **Every claim has a source, a date and a confidence level.** What you remember is a lead to check, never a finding.
4. **Keep sources and inference apart.** Separate what sources say from what you infer. Mark inference. Write findings in your own words, and quote at most one short sentence per source.
5. **Two sources for what the design depends on.** A claim the design depends on needs at least two independent sources, one of them primary. Two pages that repeat the same original count as one.
6. **Answer the decision.** A description of other products is not an answer.
7. **A capture is a screenshot of another product that you took or the user gave.** Never draw, rebuild or generate another product's screen and show it as a capture.
8. **The question is the target.** This skill can start from the request alone: research needs no selection, so do not ask for one.

## Steps

### 1. Check what you can read

You need a tool that searches the web and a tool that opens a page. In Figma Design, web search is off until the user turns it on. The Figma MCP server has no web tools: from outside Figma, use your own.

| You have | Do |
|---|---|
| Search, and pages open | The full method, steps 2 to 7. |
| No web, but material from the user: documents the user attached, or captures of other products that the user selected or named | Start with: "I cannot search or open web pages here. This rests only on the material you gave me." Then steps 2 to 7, with that material as the only sources. State nothing that is not in it. |
| No web and no material | Start with: "I cannot search or open web pages here, so I cannot research this." Then stop. |
| Search, but no page opens | Say so in the first line. Give the results as leads only, each marked "unverified, page not opened", with no teardown and no implications, and put nothing on the canvas. |
| Pages open, but no search | Say so in the first line. Steps 2 to 7, from the addresses the user gives and the pages they link to. With no address, ask for some and stop. |

The user's own design is context, not material.

When you stop, add only how to go on: turn on web search for the agent and run the command again, or give material to read (attach documents, or select captures on the canvas). If the user says it is on and you still have no such tool, say so: a plan can lack it, and an organization can switch it off. Give no findings, no "what apps usually do", no list of products, and put nothing on the canvas.

### 2. Write the question and the decision

Write the research question and the decision it informs in one line: "How do neobanks let people freeze a card, so we can decide where the control lives."

- Look for both in this order: the user's message; attached files; a frame or section named `UX Brief …` or with "brief" in its name; the page and file names; the selection and the open comments on it. Read names first (`get_metadata` when you have it), then only what bears on the question.
- A selection is context. From the user's own design, read the names, then the visible text and one screenshot of the frame that bears most on the question, so that the answer fits it. Do not review it. Captures are material for the teardown: an image has no text layers, so take a screenshot and read what it shows. When you cannot tell whether an image shows the user's product or another one, ask.
- No question: ask for the research question first, and stop. Do not make one up from a frame or a page name.
- The decision is not obvious: ask once. Otherwise state it as you read it and go on.
- State the scope in one line and mark each guess "(assumed)": which products, which market or region, which platform. If the user named no products, choose them from what the first searches show, and say how you chose.

### 3. Plan three to five angles

For example: official product docs and help centers; app store pages and release notes; regulator and standards documents; independent research and articles; user discussions in forums and reviews.

Read first what the user gave: addresses, attached files, and research or data from this product's own users when a connector gives you any. Nothing outranks what real users of this product did.

### 4. Research one angle at a time

1. Restate the question and the angle in one line.
2. Search with several different queries. Use the public question only: put no unreleased names, text from the brief or customer data into a query.
3. Open and read each promising source, the part that bears on the question.
4. Prefer primary sources: the product itself, its official docs, the original study or dataset. A blog post about a study is secondary: look for the study.
5. Log each source as you go (see Source log).
6. Write down what you looked for and could not find. That gap is a finding too.

### 5. Tear down the products

Do this when the question is about how products do a job. Compare in a table: one column per product, one row per part.

| Row | Write |
|---|---|
| What it does for the job | One or two lines. |
| The flow, step by step | Numbered steps, each with where you learned it: the text of a source, or a capture you could see, marked (seen). |
| What works | With the reason: what users or an independent source say, or a named principle. The product's own marketing is not a reason. No reason: mark it as inference. |
| What fails | The same. |
| Unknown | What you could not see, and why: behind a login, not documented, page not opened, image not visible to you. |
| Version | "Public version, seen on <date>". When all you have is a capture from the user: "Capture supplied by the user", with its date or "date unknown". |

Add a row for each point the decision turns on. A capture carries its date, or "date unknown". When a step is behind a login and no source shows it, write that under Unknown and do not fill the step in.

### 6. Answer the decision

- Give two to four concrete implications or options for the user's own product, each tied to its findings.
- List the open questions and what research would answer each. When only people can answer one, say that desk research cannot.

### 7. Check the sources

Before you report, go through the log:

1. **Missing fields.** Complete every entry.
2. **Old sources.** Flag each source older than 24 months, and each "date unknown". Products change: say that the source may be out of date.
3. **Key claims.** A finding that an implication rests on is a key claim, so rule 5 applies to it. With fewer sources, search once more. Still fewer: flag the finding "one source" or "no primary source", and say so in the implication. Say so too when an implication rests on a low or inferred finding.

## Source log

One entry per source, numbered S1, S2 and so on:

| Field | Write |
|---|---|
| Title and address | The page title and its full address. For material from the user: the file or frame name, and "supplied by the user". |
| Type | Primary: the original data, product or study. Secondary: someone reporting on it. |
| Published | The publish or update date, or "date unknown". |
| Read | The date you read it. Never guess it: ask if you do not know today's date. |
| Supports | The findings it supports, with "key" for a key claim, and one line in your own words on what it says. |
| Flag | "Older than 24 months", "date unknown", or for a lead you could not open "page not opened, not a source". |

## Confidence

One level per finding, across its sources:

| Confidence | When |
|---|---|
| high | Several independent primary sources agree. |
| medium | One primary source, or several secondary sources. |
| low | A single secondary source, or inference. |
| unverified, page not opened | You saw only a search result. It is not a source, so it gets no level and no implication may rest on it. |

A forum post or a review shows what one person said, not how the product works or how many people agree.

## Which source wins

For what a product does, the product and its official docs are primary. For what is good practice, cite the strongest source that applies. When sources disagree, say so and prefer the higher one in this order:

1. Evidence from this product's own users: research, analytics, support tickets, tests.
2. Standards and legal requirements: WCAG 2.2, WAI-ARIA Authoring Practices, and laws where they apply.
3. Platform owners' guidelines.
4. Research organizations with published methods: Nielsen Norman Group, Baymard Institute (cite only what is publicly readable), GOV.UK.
5. Peer-reviewed research.
6. Books and practitioner guides, named with author and title.
7. Articles and blog posts: useful for ideas, weak as evidence. Check the author and the date.

- Prefer the most specific source: a platform's page on buttons beats a general article on buttons.
- Check dates. A 2015 mobile study may not hold today.
- Do not stretch a source: an article about e-commerce checkout is weak evidence for a medical app, and a rule for one country is not a rule for another.

## Output

**On the canvas:** one frame named `UX Desk research - <question>`, with the question in a few words, built as Report frame says and 960 px wide. The line under the title says how it was made: "<n> pages opened and read on <date>", or "No web page was opened", and "<n> sources supplied by the user" when there are any. Parts, in this order:

1. **Question and decision.** The line from step 2, the scope with its assumptions, and the angles you searched.
2. **What this means for your product.** The implications or options from step 6, each ending with its findings, as in "Rests on F1, F3". Under them, exactly: "These are recommendations from desk research. They were not tested with your users."
3. **Findings.** The table below.
4. **Teardown.** The table from step 5, when there is one.
5. **Looked for and not found.** One line per gap, with its angle.
6. **Open questions.** Each with the research that would answer it.
7. **Sources.** The source log, one entry per source in two lines: the number, the title and the address written out in full, as a link when you can; then the other fields. Last line: "Source check: <n> older than 24 months, <n> date unknown, <n> key claims with one source or no primary source."

| # | Finding | Evidence | Sources | Confidence |
|---|---|---|---|---|
| F1 | One claim about a product, a user group, a market or a rule. | What the source says, or what the capture shows, marked (seen). An inferred finding starts with "Inference:" and names what it is drawn from. | S1, S4 | The level as a neutral label, and any flag from step 7. |

**In chat,** when the frame is on the canvas, keep it short, as in the example: the question, the decision and the assumptions; each implication in one line with what it rests on, then the sentence from part 2; the number of findings per confidence level; what was not found; the frame's name; what to check first; the open questions. When the whole result goes in chat, put the address next to each claim.

You may end with one line that starts "Next, if you have it:" and goes on "`/uxg-research-plan` to plan research with people" when an open question needs people, or else "`/uxg-directions` to lay out the options as rough directions, side by side."

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

**FigJam.** Read the section names first (`get_figjam` when you have it), then only the sections that bear on the question.

**Slides and Figma Make.** Research the same way. In Make, web search is on by default, but check your tools. Write no code and change nothing in the preview.

## Example

Shape only. In Figma Design, with nothing selected: `/uxg-desk-research how do banking apps show transfer fees before confirmation?`

**Web search off, nothing attached.** The whole reply:

> I cannot search or open web pages here, so I cannot research this.
> To go on: turn on web search for the agent and run the command again. Or attach documents, or select captures of the apps on the canvas.

**Web search on.** The reply after the work:

> Question: how do banking apps show transfer fees before the user confirms, so that you can decide how your own transfer flow shows the fee. Scope: consumer apps on mobile (assumed). No market was named, so each rule carries its region. Apps chosen from the first searches: [how].
> What this means for your product:
> 1. Option: [what to do]. Rests on F1, F4 (high).
> 2. Implication: [what follows]. Rests on F2 (medium, one source).
> These are recommendations from desk research. They were not tested with your users.
>
> [n] findings: [n] high, [n] medium, [n] low, [n] unverified. Not found: [gap]. The confirmation screens are behind a login, so the teardown rests on help pages: see Unknown.
> Added `UX Desk research - Transfer fees before confirmation`, from [n] pages opened and read on [date]. Check F2 first: implication 2 rests on it.
> Open questions: 1. [question]: [the research that would answer it].
> Next, if you have it: `/uxg-research-plan` to plan research with people.

## Edge cases

- **Your page tool returns a summary, not the page text.** Use no quotation marks, and say in the line under the title that pages were read through a summary.
- **After a stop, the user asks for what you remember anyway.** Do not give it: an answer from memory is not research. Say again how to go on.
- **An earlier `UX Desk research` result is on the page.** Read it as context, not as material. Its sources are leads to open again, not pages you read.
- **The user shares data files instead of a question.** Reading data is outside this skill. Test or funnel counts belong to a measurement plan and its readout (`/uxg-metrics` if you have it).
- **People in sources.** Collaborators can see the chat and the canvas. Write participants of the user's own research as codes (P1, P2), and say so once. Do not copy names or handles from forums and reviews: write "a reviewer" or "a forum post", with the source.

## What this skill does not do

- It does not answer from memory or cite a page it did not open.
- It does not talk to users. Desk research shows what is published, not what this product's users need. Never present simulated answers as user research.
- It does not see behind a login. It reads public pages and the captures it is given.
- It does not give legal advice. It reports what a regulator's page says, with region and date. Whether that applies is for the user's legal team.
- It does not design, review or change the user's design, and it does not draw other products' screens.

{{shared:footer}}
