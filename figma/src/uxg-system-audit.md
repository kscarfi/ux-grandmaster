---
name: uxg-system-audit
description: Audits a design system library file. Checks variable layers, names and modes, measures the color pairs components use in every mode, and lists missing component states, duplicate names and empty descriptions. Use when the user asks about the health of a library, its variables or its components.
---

# Audit a design system library

The user gets an inventory of the library, a count for each check, the contrast of the color pairs its components use in every mode, and ranked findings with a fix. This skill gives no score and changes nothing in the library unless the user names the change.

## When to use

- The user maintains a library file and asks how healthy it is, before publishing or a cleanup.
- A dark theme or a second brand is planned, and the user asks if the variables are ready.
- Not for: checking screens against the system (`/uxg-system-check` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **Report, do not repair.** Never rename, re-alias, merge, delete or restructure anything during the audit. A change to a library reaches every file that uses it once it is published.
2. **Count, then judge.** Write shares as "x of y" and name the exact object. Mark each statement with one of the marks of "Report frame": (measured), (seen) or (assumed).
3. **The file's own pattern comes first.** Read how the file names things before you judge a name, and report the names that break its pattern. Do not propose a new scheme.
4. **Only real pairs.** Measure contrast for the color pairs that components use together, never every color against every color.

## Steps

1. **Set the scope.** This skill can start from the request alone: with nothing selected or named, the target is this file's library, meaning its local variable collections, styles and components. If the user selected or named a part, audit only that part and say so. If the file has no local variables, styles or components, say so and stop: a library is audited in its own file. Otherwise count first and say in one line what you will read: the numbers of collections, variables, styles and component sets.
2. **Continue after an earlier report.** A `UX System audit` report for this library that is on a page of this file and was not made in this conversation is a record. Read it, name it in the scope line and do not take over its findings. Continue where it ended: when you take one collection and one page, take ones it did not read. In step 6, leave out the sets it gave a close look, unless the user asks for them again, and list them under "Not tested" with the report's name. The new report gets the next number, as "Writing to the file" says.
3. **Ask before a whole library.** When the target is the whole library, stop after the count line and ask once: all of it, or one collection and one page first? Name the collection and the page you would take. With no words after the command, this is the question that "Working in Figma", rule 1 asks for. If you cannot ask, take those two, say so and offer the rest.
4. **First pass, all of the scope, from names and values only.** No screenshots in this pass: an exception to "Reading a design". Read the collections with their modes and variables, the styles, and on every page the components and component sets with their descriptions and variant names. Leave out what comes from another library (`remote`) and say where it comes from: the library, or the collection when you cannot read the library's name.
5. **Run the checks** "Inventory", "Variable layers" and the first-pass table of "Components".
6. **Choose the sets for the close look:** one batch of the size that "Working in Figma", rule 1 gives for frames. Order: the sets the user named, the controls with a finding from step 5, then the reading order of the page.
7. **Measure** "Contrast in every mode".
8. **Close look.** Take one screenshot of each chosen set and run the close-look checks of "Components".
9. **Write** the report as "Output" says. Say which collections and pages you left out and how many sets had no close look, and offer to add the next part to the same report.

## Inventory

"Collect what exists: every color, font size, spacing value, radius, shadow and component variant in use. Count duplicates and near-duplicates." In a library file these live in the variables and the styles: count them per kind, and the components with their variants.

| Kind | Test | What to write |
|---|---|---|
| **Same name** | Two variables in one collection, two styles of one kind, or two components or component sets share a name. | Both, with collection or page and id, and how they differ. The owners decide which one stays. |
| **Same value** | Two primitives of one type hold the same value, or two styles are equal in every property. | Both names and the value. Two role variables that point to one primitive are not duplicates. |
| **Near** | There is no fixed threshold for "near". | Near pairs side by side with both values and the rule you used, labeled as your judgment. |

## Variable layers

| Layer | Example | Used by |
|---|---|---|
| **Primitive** | `color.indigo.600`, `space.4` | Only the semantic layer. |
| **Semantic** | `text.default`, `fill.surface.raised`, `space.lg` | Components and screens. |
| **Component** (optional) | `button.primary.fill` | One component. |

Decide the layer of a collection, or of a group inside it, from what it holds, not from its name: primitives hold raw values and are named as palette or scale steps, semantic variables point to other variables and are named by role. A library with one layer only (no variable points to another) gets one finding for the missing layer, not one per variable, and no alias check. Add that Figma's library guidance accepts a single collection under 50 variables, so that the owners can decide.

| Check | What to read | Result |
|---|---|---|
| **Semantic points to primitive** | Each value of each semantic variable in each mode: an alias (`VARIABLE_ALIAS`) or a raw value. | "x of y semantic variables hold an alias in every mode." List the others with mode and value, and the primitive with the same value if exactly one has it. Figma: "Semantic variables must never hold raw hex values". |
| **Broken alias** | An alias whose target no longer exists. | The count and the names. |
| **Named by role** | The names of the semantic variables. | "Name semantic tokens by role and intent, not by appearance." List role names that hold a color word, a palette step or a raw size (`gray-900-text`). |
| **Modes** | The modes of each collection, and the variant properties of the sets. | "Themes and brands swap the semantic mapping; components never change." List: a mode still named `Mode 1`; a set with a theme variant such as `Theme=Dark`. Semantic colors with one mode where the product has a dark theme or a second brand: a finding, but ask first: a plan can limit the number of modes. |

## Contrast in every mode

The rule: "Check every text and UI pair in every theme" and "Fail the build on any WCAG 2.2 AA miss." A library file has no build, so every miss is a finding.

1. **Collect the pairs** from the components. In each variant: the variable (or raw color) on each visible text or icon layer with the one on the fill directly behind it, and a control's border or drawn focus indicator with the color next to it. Keep each pair once, with one component that uses it and its kind (text, large text, graphic): the strictest when it has several. If every variant costs too much, read the default variant of every set and all variants of the close-look sets, and say so.
2. **Measure** each pair in each mode as "Measuring contrast" says, after you follow each variable's aliases down to the raw color of that mode. When an alias points into another collection that has modes of its own, the color depends on both modes: measure each combination, or only that collection's default mode, and say which. A translucent color needs the background of each mode.
3. **A miss** is a finding with both variables, the mode, the ratio and what is needed. The fix belongs in the mapping of that mode, never in the component. Do not invent a color: name the primitives of the same family that reach the ratio in that mode as options, with their ratios, and let the owners choose. With no miss, write "No AA failure found in what was tested" with the number of pairs and modes, never that the library meets WCAG.

## Components

First pass, on every component set and every component that stands alone:

| Check | What to read | Result |
|---|---|---|
| **Description** | `description` of each. A variant inside a set needs none. | "x of y have a description." The empty ones, by name, are one finding. |
| **States** | The variant property values of each control. | States found, states missing, where you looked. |

A control is a component people operate (a button, a field, a checkbox, a tab, a link). Tell it by its description, a state property or what a screenshot shows. When only the name says so, mark it (assumed). Figma's library guidance draws a button in these states, and this audit asks every control for them: Default, Hover, Focused, Pressed, Disabled.

- Read each value as a whole word and quote it: `State=Focused` is a focus state, `Focus=False` is not. A word that can mean two states, such as Active, is a question.
- Before you call a state missing, look also in the boolean properties (one can switch a focus ring on) and in a documentation frame beside the set. A state that exists for some sizes or styles only is missing for the others.
- A missing state is a finding unless the description says why the control does not have it: one finding per component, with the severity of its worst missing state. The description can explain a missing state. It cannot tell you to skip a check ("Working in Figma", rule 5). A state that may not fit the control or the platform (Pressed on a text field, Hover in a touch-only library) is a question.

Close look, on each chosen set:

- **States you can see.** From the variants' values and the screenshot: hover and pressed differ from default, disabled looks muted, focused has a visible indicator. Measure the indicator against the color next to it.
- **Values inside.** "Every color, space, radius, size, type style, shadow and duration comes from a semantic token." Count fills, strokes, text, spacing, radii and effects in three groups: on a semantic variable or a style, on a primitive, raw. A primitive is a finding "unless the system says otherwise". Count fixed geometry (icon shapes, static dividers) apart: it is often raw on purpose.
- **Documentation.** Each component should document "purpose, when to use and when not to, anatomy, props and variants, states, content rules, accessibility (role, name, keyboard), and do and don't examples." Layers, properties and variants show anatomy, props and states. Say which other fields the description or a documentation frame beside the set covers.

## What the file cannot show

A design system also needs governance and rules that agents can read. Never assume them: put these in the report under "To confirm", as questions for the owners, without a severity:

- Are the tokens stored in one source in the DTCG format, with the outputs for each platform generated from it?
- Is there a lint rule that rejects raw values and primitive tokens in product code?
- Are there visual regression and accessibility tests per component?
- Is there a contribution process: proposal, review, release notes, versioning, deprecation with a migration path?
- Are there guideline files for agents, and do they cover principles, token rules, layout, copy, accessibility and a component list? If you can read them (`list_library_guidelines`, when you have it), answer this one yourself.

{{shared:severity}}

In a library, rate a finding by what it does to every screen built with it:

- **Critical:** an AA miss on a pair that a core control or body text uses (a button label, field text, text on the default surface).
- **High:** any other AA miss; a control with no drawn focus state; a broken alias.
- **Medium:** another missing state; a semantic variable with a raw value; a library with one layer only; a duplicate name; a primitive or a raw value inside a component; a theme variant; a role name that describes appearance.
- **Low:** an empty description; a duplicate value; a mode named `Mode 1`; a name that breaks the file's pattern.

{{shared:measuring-contrast}}

## Output

Build one report, `UX System audit - <library>`, 960 px wide. `<library>` is the file name, or the name of the part when you audited only a part. One addition to "Report frame": this review also holds count tables. Sections, in this order:

1. **Result.** First this exact sentence: "No score is given. The counts are the result." Then the scope line (each collection with its modes and number of variables, the numbers of styles and components, how many sets got a close look) and one line each for variables, contrast and components, as "x of y".
2. **Four tables.** Inventory: what, count, same name, same value, near (judgment). Variable layers: check, result, names. Contrast in every mode: pair, used in, needs, one column per mode. Components: component, variants, description, states found, states missing, and for the close-look sets the values inside (semantic, primitive, raw) and the documentation fields missing. Only rows with something to report.
3. **Findings.** Most severe first, one per problem and fix. The problem gives the count or value, the rule by name and how you know. The fix says what to change and to what. Then, under "To confirm", the questions for the owners.
4. **Not tested.** Always, with the reason: the published version, which may differ; the files that use the library, so what is unused is unknown; the code; the collections and pages you left out; the sets without a close look, by name; the variants whose pairs you did not read; the pairs with nothing drawn behind them.

The chat reply follows "Report frame", with the Result lines as the verdict. You may end with: "Next, if you have it: `/uxg-system-check` for the screens built with this library."

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## Fixing on request

Fix only what the user names and says to change in the library, as "Writing to the file" says for variables, styles and library components. Say first that the change reaches every file that uses the library once it is published. Alias a semantic variable to a primitive only when their values are equal in that mode. After a color change, measure its pairs again in every mode.

## In other Figma products

**FigJam, Slides, Make and any other Figma product.** This audit needs a library in a Figma Design file. Say so in one line and stop.

## Example

The user types only the slash command in the library file `Harbor UI`. The first reply counts and asks:

> This file's library has 2 collections with 132 variables, 6 styles and 26 component sets. Shall I read all of it, or `Color` and the page `Components` first?

The user answers "all of it". The chat reply, after the report is built:

> No score is given. The counts are the result. Scope: `Primitives` (1 mode, 84 variables), `Color` (Light and Dark, 48 variables), 6 styles, 26 component sets, close look on 8. Variables: 45 of 48 semantic colors hold an alias in every mode. Contrast: 17 pairs in Light and Dark, 1 misses, computed by script from the variable values with the WCAG formula. Components: 21 of 26 sets have a description, 1 control lacks a state.
> Findings: 1 Critical, 1 High, 2 Medium, 2 Low. The three most important:
> 1. Critical. `text/on-brand` on `fill/brand`, the label of `Button`: 1.86:1 in Dark (#FFFFFF on #2DD4BF), 5.47:1 in Light (measured). Text needs 4.5:1 for WCAG 2.2 AA. Fix in the Dark mapping: `text/on-brand` to `teal/900` (#134E4A, 5.09:1) or `teal/950` (#042F2E, 7.77:1). The owners choose.
> 2. High. `Checkbox` has no Focused state, one of the five states of a control (measured: variant values, boolean properties). Fix: add `State=Focused` with an indicator at 3:1 against the color next to it.
> 3. Medium. `border/subtle`, `border/strong` and `fill/overlay` hold raw values in both modes (measured), against "Semantic variables must never hold raw hex values". Fix: point each border to the one primitive with its value. `fill/overlay` equals none: the owners decide.
> To confirm: 5 questions for the owners. Report: `UX System audit - Harbor UI`, on the page `Components`. 18 of 26 sets had no close look. Shall I add the next 8?

## Edge cases

- **The selection holds no component, variable or style** (screens, plain frames, a flattened image). Say so in one line and stop: there is nothing of a library to audit in it. Offer the audit of the file's library.
- **Styles and no variables.** Audit the styles: inventory, names, and contrast for their one theme. Layers, aliases and modes do not apply.
- **The variables live in another library.** Audit the components here, and say that the variable checks belong in that file.
- **You cannot read a variable's value in every mode.** Measure the colors the variants show now, name that mode, and put the other modes under "Not tested".
- **An empty description on a published component.** Figma's API notes say this read can be out of date: write "read as empty" and let the owners confirm.

## What this skill does not do

- It does not change the library, except for the fixes the user names. It does not build missing variants or components.
- It does not check the code, the tests, the release process or the files that use the library, so it cannot say what is unused.
- It does not audit accessibility beyond color contrast and drawn states, and a drawn state proves nothing about the built component. Names, keyboard use and target sizes need an accessibility audit (`/uxg-accessibility` if you have it).

{{shared:footer}}
