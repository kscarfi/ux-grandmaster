---
name: uxg-system-check
description: Checks the selected frames against their design system. Counts raw values, detached instances and overrides by property, and writes real gaps as proposals. Use when the user asks if a design follows its design system, uses the tokens or has detached components.
---

# Check a design against its design system

You get counts, by property, of what uses the design system and what does not, a ranked list of the places where the design leaves the system (drift), and a proposal for each real gap. This skill gives no compliance score, and it fixes nothing unless the user asks.

## When to use

- The user asks whether the selected screens follow the design system, use its tokens or hold detached components.
- A screen needs something the library lacks, and its owners need a proposal.
- Not for: the health of the library file itself, meaning its variable layers, names, modes and component states (`/uxg-system-audit` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **Count, then judge.** Count every number from the layers and say what was counted. Write shares as "x of y". Never estimate a count from the screenshot.
2. **The system is the standard, not your taste.** "The design system is the team's decisions, already made." Each finding names the rule the design leaves: one of "The four rules", or a quoted rule of the system itself.
3. **Look before you say the system lacks something.** Never write "no variables exist" from the local list alone: variables, styles and components often come from a library.
4. **A gap gets a proposal, not a workaround.** "Do not hardcode around it." Do not invent what the system already has.
5. **Not every raw value is drift.** Images, illustrations, brand art, one-off marketing frames, icon geometry and static dividers are often raw on purpose. Count them apart, give the places and let the team judge.
6. **Say how you know.** Mark each statement with one of the marks of "Report frame": (measured), (seen) or (assumed).

## Steps

1. **Find the system.** Collect all three:
   - The rules: library guidelines in your context or that you can read (`get_library_guidelines`, when you have it), a guide or token file the user attached, component descriptions.
   - The libraries added to the file (`get_libraries`, when you have it). Search a library, do not try to list it: start from the components, variables and styles the frames already use, and search for the rest, one need per search (`search_design_system`, when you have it).
   - The file's local variables, styles and components.

   Write the **system line**: each library with its version or date, or "version not readable"; the variable collections and their modes; where the rules came from, or "no written rules found". With no library, no variable and no style, go to "When there is no system".
2. **Read the rules, not only the token list:** "principles, do and don't lists, how it handles money, errors, status, density and dark mode". Note the rules that apply to these screens in their own words (for example "outgoing amounts are never red", "one primary button per screen"). A rule the design breaks is a finding.
3. **Read the frames** as "Reading a design" says. This skill works frame by frame: batches follow "Working in Figma", rule 1, and each batch gets its own report. Inside an instance, read only its source and the layers its overrides name.
4. **Count and sort** with "Component use", "Values by property" and "Sorting raw values". Then check "Semantic, primitive and modes". If the system has a validator among your tools (a check or lint tool of its own), run it too and report every issue it returns.
5. **Write** one proposal per gap ("Gaps"), rate the findings ("Severity") and build the report ("Output").

## The four rules

| Rule | What the system asks |
|---|---|
| **Components** | Use the system's component for every need it covers. Check its properties and variants before building something similar. |
| **Tokens** | Every color, space, radius, size, type style, shadow and duration comes from a semantic token. No raw hex, rgb or pixel values in components or screens. |
| **Semantic over primitive** | Use role tokens (`text-default`, `fill-surface-raised`) rather than palette steps (`blue-600`), unless the system says otherwise. |
| **Themes** | Do not write theme-specific overrides. If something looks wrong in dark mode, the token mapping is the fix. |

## Component use

Count an instance once, at the level where the designer placed it.

| Kind | How to tell | How known |
|---|---|---|
| Library instance | Its main component comes from a library (`remote` is true). | (measured) |
| Local instance | Its main component lives in this file. Where a library is the system, it is a finding if the library covers the same job (a local duplicate), and a candidate for "Gaps" if not. | (measured) |
| Detached instance | A frame that was detached from a component (`detachedInfo` holds the id or key of that component). Count the outermost frame only. | (measured) |
| Hand-built look-alike | A frame or group that was never an instance and does the job of a system component: the same parts, the same look in the screenshot, often a prototype link. Find that component in the library first. | (seen) |
| Pattern with no component | Hand-built layers that do one job (a card, a banner) where the system has no component for it. Not drift: a candidate for "Gaps". | (seen) |

A look-alike or a detached frame is one finding. Add no findings for values that the real component would replace.

**Overrides.** Read the `overrides` of each instance. Text content, visibility, swapped nested instances, size and position are normal use. Count the instances whose overrides change color, type, spacing, radius or effects, by property, and say whether each new value is a variable or raw.

## Values by property

Count on visible layers outside instances. Leave image fills out. List gradients apart.

| Property | Count one for each | On system when |
|---|---|---|
| Fill color | visible solid fill on a frame, shape or text layer | the paint is bound to a color variable (`boundVariables`), or the layer uses a color style (`fillStyleId`) |
| Stroke color | visible solid stroke | the same, for the stroke |
| Type | text layer, or styled run when a layer mixes styles | a text style is applied (`textStyleId`), or its font properties are bound to variables |
| Spacing | gap and padding side above 0 on an auto layout frame | bound to a number variable |
| Radius | layer with a corner radius above 0 | bound to a number variable |
| Effects | layer with a visible shadow or blur | an effect style is applied (`effectStyleId`), or the effect is bound to variables |
| Size | fixed size of an icon or control, only when the system has size variables | bound to a number variable |

- The spacing scale is the list of the system's spacing variables, or the scale its rules state, not one you guess from the values in use.
- Without auto layout there is no gap property. Measure distances from positions only where the screenshot shows uneven spacing, and write "measured from positions".

## Sorting raw values

You can compare a raw value only with tokens whose values you can read: for a library, often only the ones the file already uses. If others may exist, an unmatched value is "Not tested", not "No match". Never add a token to the file to read it.

| Kind | Test | Fix to write |
|---|---|---|
| **Equal to a token** | Exactly one variable or style of the right kind has this value. `inferredVariables` gives it when you can read that, but an empty answer proves nothing. | "Bind to" the variable or "Apply" the style, by name. If the one match is a palette step and the system has role tokens, sort it as "No match". |
| **Equal to several** | More than one variable has this value. | Name the role token, not the palette step. If several role tokens match, take the one that fits the layer's role (text, surface, border), or ask under "To confirm". |
| **No match** | No variable or style has this value. | A decision for the team, never a silent rounding. For spacing, give the scale values on each side. For a color or type value, name the token these frames use for the same role elsewhere, if any. A real need becomes a proposal. |
| **Likely intended** | See rule 5. | Count apart and give the places. |

## Semantic, primitive and modes

- **Primitive in a screen.** A layer bound to a primitive (a raw palette or scale value that role variables point to) where a role variable exists for that use is a finding under "Semantic over primitive". Skip this when the system has one layer only or its rules allow primitives in screens, and say so.
- **Modes.** When a collection has more than one mode, name the mode each frame resolves to (`resolvedVariableModes`, when you can read it). Raw colors do not follow a mode: add "will not follow the other modes" to those findings. When one screen is drawn in two modes, a raw color or a color override on an instance that only one of the two frames has is a theme-specific override: the finding names "Themes" and says that the token mapping is the fix. A layer that sets a mode of its own (`explicitVariableModes`) is normal use: name its mode, and do not report it.

## Gaps

A gap is a need that no component, variant, property, variable or style of the system covers. Before you call something a gap:

1. Search the library by the job, one idea per search ("card"). Results are ranked by relevance, so a missing exact name proves nothing. Try another name only when nothing fits.
2. Read the properties and variants of the closest component.
3. Say where you looked: the libraries and the search words.

Then write the proposal in exactly this shape:

> **Proposed addition:** `Badge` tone `scheduled`. **Need:** scheduled transfers have no status style. **Uses:** transaction list, transfer details. **Closest existing:** `info` tone, rejected because it reads as a notice. **Tokens:** reuses `fill-info-subtle` and `text-info`.

- **Tokens** names existing tokens when they are enough. For a new color, write that the contrast of each new pair must be checked in every mode before the proposal is accepted.
- Add what to do until the owners decide: "Use the closest existing pattern in the meantime and mark it." Name that pattern.
- A detached instance or a style override can hide a gap. If the component could not do what the screen needed, write the proposal. If you cannot tell, ask.
- Do not write a proposal to keep a stray value.

## When there is no system

Ask once whether a system exists elsewhere. If the user gives one, check against it. If there is none, or you get no answer, write "This file has no design system to check against." and give an inventory in the same report: "every color, font size, spacing value, radius, shadow and component variant in use. Count duplicates and near-duplicates." Show near pairs side by side as your judgment: there is no fixed threshold for "near". If the user wants tokens, suggest "a small, explicit set of tokens (color roles, a spacing scale, a type scale, radii)" as a temporary set.

{{shared:severity}}

For drift: the same look from the wrong source is Low (a raw value equal to its token, an unchanged detached instance, an off-scale gap nobody can see). A difference people can see is Medium (a look-alike that differs from the component, a color outside the system, uneven spacing). Go higher only when the drift meets the definition above, and say why (for example a status color that breaks the system's rule for money). Put layers that share one value and one fix into one finding.

## Output

Build one report for the frames of this batch, named `UX System check - <target>`, 960 px wide. One addition to "Report frame": this review also holds two count tables and the proposals. Sections, in this order:

1. **Result.** First this exact sentence: "No score is given. The counts are the result." Then the system line, one line for component use with the count of each kind, and one line per property as "x of y on system". With several frames, add one line per frame: raw values and detached instances, worst first.
2. **Component use.** Table: kind, count, where (frame and layer names; for library instances only the count per frame), how known. Under it, the instances with style overrides, by property.
3. **Values by property.** Table: property, total, on system, raw and equal to a token (one or several), raw with no match, not tested. The total leaves out what you set apart as likely intended: list that under the table, with the places.
4. **Findings.** Most severe first, then by the number of layers. The problem text gives the value, the rule by name and how you know it. The fix says what to change and to what. Under the findings: the questions, labeled "To confirm". Then the deviations the user says are intended, which are not findings. Each is a choice of the user and a decision worth keeping: write its status line, as in "Intended by the user: the gap of 14 in `fee-row`", and log it, both as "Writing to the file" says. When the user says it after the report is built, add the line there and take the finding off the list. Until the user confirms such a line of an earlier result, the deviation stays a finding.
5. **Proposed additions.** One block per gap.
6. **Not tested.** Always, with the reason: the inside of library instances (it belongs to the library); the code ("A Figma variable name is not proof the code has that token."); the other modes; durations and contrast (not part of this check). Add each read you could not make.

The chat reply follows "Report frame", with the Result lines as the verdict, plus the number of proposals. When a color has no match, you may end with: "Next, if you have it: `/uxg-accessibility` to measure the contrast of the colors outside the system."

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## Fixing on request

Fix only what the user names, on a duplicate named `<frame name> / Bound`, as "Writing to the file" says. **Equal values only:** bind a raw value only when it is "Equal to a token", and apply a text style only when every property of the text equals it. "A near match is a proposal, not an edit."

## In other Figma products

- **FigJam, Slides and any other Figma product.** This check needs design frames in a Figma Design file. Say so in one line and stop: an exception to rule 8 of "Working in Figma", because nothing can be checked there.
- **Make.** The system is what the project holds: its components, its tokens or theme styles and its guideline files. Check the code against the same four rules: count the uses of the project's components against hand-written look-alikes, and search the styles for raw values ("hex colors, px numbers outside tokens, font names"). Instances, overrides and modes do not apply.

## Example

Two frames of a transfer flow are selected and the user types only the slash command. The chat reply:

> No score is given. The counts are the result. Checked `Transfer / Amount` and `Transfer / Review` against Harbor UI (version not readable). Collection `Color`, modes Light and Dark: both frames resolve to Light. No written rules found.
> Components: 23 library instances, 1 detached, 3 hand-built look-alikes and 1 pattern with no component (seen). Fill color: 11 of 15 on system. Type: 18 of 22. Spacing: 26 of 30, 2 with no match (14 and 22).
> Findings: 0 Critical, 0 High, 2 Medium, 5 Low. The three most important:
> 1. Medium. `Transfer / Review`, 3 frames named `cta` do the job of `Button` with a larger radius (seen) and were never instances (measured). Rule: Components. Fix: replace each with a `Button` instance, Primary, Large.
> 2. Medium. `Transfer / Amount`, `fee-row`: gap 14 is off the spacing scale (measured) and the rows look uneven (seen). Rule: Tokens. Fix: 12 or 16, then bind.
> 3. Low. `Transfer / Review`, `fee-amount`: fill #1A1A1A is raw and equal to `text/default` (measured). Rule: Tokens. Fix: bind to it.
> 1 proposed addition: `Summary card`. Report: `UX System check - Transfer`.

## Edge cases

- **A library cannot be read.** Name it. Count bound against raw, and write "Not tested" where the answer needs that library.
- **You cannot read a property this check needs** (an instance's source, its overrides, whether a frame was detached). Write "Not tested" in that row with the reason. Never fill a count from layer names: `Button/Primary` on a plain frame is a hint, marked (assumed).
- **Almost everything is raw and there are no instances.** Say in the Result that the screen was not built with the system. Give the counts and the most frequent raw values, not one finding per layer.
- **The system uses styles, not variables.** Styles count as on system. A property the system has no variable or style for (often spacing and radius) cannot be bound: count its values against the scale the rules state, or write "Not tested: the system defines no scale".
- **A frame is a flattened image.** Say in the Result that nothing in it can be checked. Its zero counts are not a clean result.
- **A whole page or file is asked for.** Say how many frames that is, and ask before you start.

## What this skill does not do

- It does not change the design. The equal-value fixes the user asks for go on a duplicate.
- It does not judge the library itself, look inside its instances, test the other modes or check the code.
- It does not judge usability, accessibility or contrast.

{{shared:footer}}
