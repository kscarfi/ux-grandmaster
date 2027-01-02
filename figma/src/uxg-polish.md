---
name: uxg-polish
description: Polishes the selected screen on a duplicate beside the original, in eight ordered passes through the file's variables and styles, without a redesign, and lists each change with its reason. Use when a screen or a generated design looks off, amateur, crowded, dated or inconsistent, or needs polish.
---

# Polish a screen

The user gets a polished duplicate of the screen beside the original and a list of every change, by pass, with its reason. Most screens that "look off" break a few basic rules: no clear hierarchy, spacing without a system, too many sizes and colors, and missing states. This skill does not redesign: what the screen does stays as it is.

## When to use

- A screen "looks off", "looks amateur", "needs polish", or feels crowded, dated or inconsistent.
- A generated screen looks machine-made: gradients, shadows on every card, many font sizes, pale gray text.
- Not for: a list of problems with no change to the design (`/uxg-critique` if you have it), or a new screen or a rebuild from library components (`/uxg-design` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **Polish, not redesign.** Change how the screen looks, not what it does: "leave wording, steps and fields alone and list what you would change there".
   - You leave alone, and list: real wording; which sections, fields, controls and steps exist, and their order; the layout pattern; navigation; native platform components and system type styles ("polish within the platform's conventions"); states that are not designed.
   - Beyond the values the passes name, you may only remove decoration with no meaning, add a visible label to a field, and replace placeholder text and sample data.
2. **In order.** Do the eight passes in their order, "because later passes depend on earlier ones".
3. **Through the system:** the variables, styles and components of the file and its libraries. Every value you set comes from it: "do not scatter new values". Create or change no variable, style or component: when no value fits, use the closest one and write a proposed addition. In a library instance, change only variants, properties and text. A fault inside the component is a proposal, not an override.
4. **Measured, not guessed.** Values come from the layers, contrast is computed, line length is counted or left unstated. Mark what you report: (measured) for a value read from the layers or computed, (seen) for what the screenshot shows, (assumed) for the rest.
5. **Defaults are not laws.** The spacing scale, body sizes and line length in the passes are recommendations. Only the contrast numbers are requirements.

## Steps

1. **See it first.** Take a screenshot of the target, the "before", and look at it before you read any value. "Note the three things you see first, and whether they are the three most important things on the screen." What is important depends on what the screen is for: find that in the request, attached files, a frame or section with "brief" in its name, the frame and page names or the comments, or state your assumption in one line.
2. **Take the inventory** and read the system (see The inventory).
3. **Check that polish is the right job.** "If the problem is the flow or the structure rather than the surface, say so", and do not polish "a screen that should change". The signs: the main job cannot be done, something important is missing, the complaint is about steps or navigation, or a structure pattern is the main thing wrong. Then make no duplicate, give the three things and your reason, and end with "Next, if you have it: `/uxg-critique` for the structure." If the user still wants the polish, go on and put your reason under Left alone.
4. **Duplicate the frame** as Writing to the file says, named `<original name> / Polished`.
5. **Run the eight passes** on the duplicate. For each change note the layer, the value before and after, and the reason.
6. **Check the content.** Real copy: "No lorem ipsum, no 'Feature 1', no placeholder names." "Realistic data: long names, large and small numbers". "Numbers, dates and currency formatted for the locale." Replace placeholder text and sample data: each replacement is a "Content" row of the Changes table. "Promise only what you know the product does": a text that needs a fact you do not have stays, and is listed.
7. **Look again.** Take a screenshot of the duplicate, the "after", and follow the protocol in Who made it with both screenshots. The brief is what the screen is for. The checks are the eight passes, step 6 and what a change can break: overlap and clipped text. Note again the three things you see first, and measure each pair whose color or background changed. "Fix failures, then render again." Then take the inventory of the duplicate.
8. **Report** as Output says.

## The inventory

For each row return the different values and how many layers have each, and ids only for values that are off the system. Skip the inside of library instances, except for contrast.

| Count | Read from | On the system when |
|---|---|---|
| Font families, sizes, weights. Paragraphs not left-aligned | Text layers and styled runs | A text style is applied (`textStyleId`), or the value is bound to a variable |
| Gaps, paddings, corner radii | Auto layout frames and shapes, or distances between layers | Bound to a variable (`boundVariables`) |
| Fill, stroke and text colors | Solid paints. Gradients apart | Bound to a variable, or a color style (`fillStyleId`, `strokeStyleId`) |
| Shadows and blurs | `effects` | An effect style is applied (`effectStyleId`), or the values are bound to variables |
| Text, icon and control border pairs | Each color on what is drawn behind it | No count: the computed ratio |

Then read the system: variables and styles, local and from libraries (when you have them, `get_variable_defs` for those the target uses and `search_design_system` for the libraries). An empty local list does not mean there are none.

## The eight passes

1. **Hierarchy.** "One primary action per view. Count the filled buttons, icon buttons included: if there is more than one, keep the main action filled and make the others outlined or plain, also a second control for the same action." Find them by variant and in the screenshot, not by layer name. An instance takes its own outlined or plain variant. If it has none, write a proposed addition. A button of plain layers loses its fill and takes a border and a label color of the system. "Make the most important content stronger and everything else quieter: weight and color before size. Secondary text in a softer color that still passes contrast." (Refactoring UI, Wathan and Schoger; Practical UI, Dannaway.)
2. **Spacing.** "Pick a scale (for example multiples of 4 or 8) and use only its values." The scale is the system's spacing variables: set each off-scale gap and padding to a scale value and bind it. "More space between groups than inside them, so grouping is visible without borders. Give content room to breathe."
3. **Typography.** "One or two typefaces, a small type scale, two or three weights." Give every text layer a text style of the system: a size or weight that no style has moves to the style of its role. "Body text at the browser or platform default size or larger (16px in browsers; 17 pt on iOS, HIG Accessibility), line length about 45 to 75 characters (Bringhurst, *The Elements of Typographic Style*), comfortable line height. Left-align body text." (iOS size checked on 2026-11-20.) If the system's body style is smaller, keep it and note it. Count line length per paragraph: its characters divided by its lines (its height divided by its line height, or counted in the screenshot). Outside the range: change the width of the text box.
4. **Color.** "A neutral base, one brand or accent color for actions, and semantic colors only for status (success, warning, error). Never color alone for meaning." List each place where only a color carries a meaning. Bind each raw fill and stroke to the variable of its role, the semantic one (`text/secondary`) before the palette step (`gray/500`). Measure every text, icon and control border pair as Measuring contrast says (WCAG 1.4.3 and 1.4.11). A pair under its number gets the system's color that reaches it. When you change a background, change and measure what sits on it too.
5. **Alignment and consistency.** "Align to a grid or to shared edges. Same component, same look, everywhere: buttons, inputs, cards, radii, shadows." Where elements of one kind differ, set them to the system's value.
6. **Details.** "Fewer borders (use spacing or background instead), consistent icon style and size, real images with consistent treatment, focus and hover states that are visible." Hover and focus: say whether the components in use have those variants.
7. **Forms.** "Every field has a visible label next to it." A placeholder "disappears when people type". For each field, checkbox and switch with no visible label, turn on the component's label or add a text layer in the system's label style, with the placeholder's words, listed as "To confirm".
8. **States.** "Empty, loading and error states designed with the same care." Build no new states: list the loading, empty, error and success states that can occur and that you found nowhere.

## Taste patterns

These patterns make a design look machine-made. "When the team's brand or design system deliberately uses one of these, follow the system and note the exception." A pattern is deliberate when it comes from a library style, variable or component, or the brief asks for it.

| Pattern | On the duplicate |
|---|---|
| Purple-to-blue gradients on everything. Glass cards on a blurred gradient | Pass 4: a solid color of the system, no blur |
| Low-contrast gray text "for elegance". A dark mode of pure black with pure white text | Pass 4: the system's text and surface colors |
| Centered body text in long paragraphs | Pass 3: left-align |
| Huge rounded corners, regardless of the system's radius scale | Pass 5: the system's radii |
| Every element in its own card with a shadow, cards inside cards | Pass 6: no shadow, no fill or stroke on inner cards |
| Emoji used as icons | Pass 6: the library's icon, or list it |
| Decorative blobs, sparkles and abstract 3D shapes. Fake device chrome the product will not ship with: drawn status bars, notches, home indicators | Pass 6: remove |
| Data that is too perfect: round numbers, every name "John Doe", every chart going up | Step 6 |
| A row of three identical feature cards as the default layout | List it: another layout is a redesign |
| Copy: hype words; em dashes as all-purpose punctuation; "Welcome to the future of …" headlines; exclamation marks in system messages; button labels that do not say what happens ("Submit", "OK", "Continue" when a specific verb fits); error messages that blame the user or show a code instead of a fix | List it, with the wording you would use |
| Structure: a feature, a setting or an onboarding carousel added when removing something would solve the problem; a dashboard of every metric with no hierarchy and no question it answers; modals for things that could be inline; a design for the happy path only | List it, and see step 3 |

{{shared:measuring-contrast}}

## Output

On the canvas: the duplicate, and nothing else. In chat, in this order:

1. **Polished:** the duplicate's name, the system used, and what the screen is for, marked (assumed) when no source said it. If you wrote nothing: "Nothing was added to the file. The changes below are proposals."
2. **Seen first** (seen): the three things before and after.
3. **Counts** (measured), before and after: for each inventory row the number of different values and how many are off the system, then the filled buttons, the fields with no visible label, and the lowest text contrast and the lowest icon or border contrast, each with its layer.
4. **Changes** (measured): a table in pass order with the columns Pass, Where, Before, After, Why. One row per kind of change: the layer, or the number of layers and one example. Why names its source: the rule of the pass, a WCAG criterion with the ratio, a taste pattern or a rule of the system, with "recommended" when it rests on a default. Leave out bindings that change no value: the counts show them.
5. **Proposed additions:** "**Proposed addition:** name. **Need:** why. **Uses:** where. **Closest existing:** what the duplicate uses for now, rejected because …"
6. **Left alone:** what you would change in wording, steps, fields and structure, with the layer; what you kept because the system or the brief asks for it; library components that need a change; states that are not designed, and where you looked.
7. **Check:** the self-review sentence from Who made it, then two or three lines on what was checked and what changed in step 7, each marked (measured) or (seen), and the line on how contrast was computed. End with "Not tested:" and a reason per item: on a frame at least other widths, hover, focus and real data.
8. At most one line that starts "Next, if you have it:", for the biggest thing left: `/uxg-states` for the missing states, `/uxg-copy` for the wording, or `/uxg-critique` in a new chat for an independent critique.

{{shared:writing-to-the-file}}

## In other Figma products

**FigJam.** A board holds no screen to polish: say so.

**Slides.** Passes 1 to 5 apply to a duplicate of the slide, with the deck's own styles as the system. Say that the deck now has one more slide.

**Make.** There is no duplicate: make small, reviewable edits in the code, through the project's tokens, and name the files you changed. Before and after are the preview, when you can see it, at the same widths: 320, 360 and 1280 px when you can resize it, otherwise "Not tested at other widths". Hover, focus and states are real there: check them in the preview or in the code, and say which.

## Example

Request: "/uxg-polish" on the generated frame `Settings`, 1440 wide, which uses the library `Core` in part. A good answer adds the duplicate `Settings / Polished` beside it. Parts of its reply:

- **Seen first** (seen). Before: the purple gradient header, three cards with shadows, a centered paragraph. After: the page title, the first group of settings, the filled `Submit` button.
- **Counts** (measured): font sizes 5 to 3 (off the system 2 to 0), spacing values 9 to 4 (off 6 to 0), raw colors 11 to 0, shadows 3 to 0, lowest text contrast 3.03:1 to 6.68:1.

| Pass | Where | Before | After | Why |
|---|---|---|---|---|
| 3 Typography | The intro paragraph | Centered, 148 characters per line | Left-aligned, 59 per line | "Left-align body text." About 45 to 75 characters (Bringhurst), recommended |
| 4 Color | Helper text, 7 layers | #949494, raw, 3.03:1 on #FFFFFF | `text/secondary` #5C5C5C, 6.68:1 | WCAG 1.4.3 needs 4.5:1 |

- **Left alone:** the three identical cards (another layout is a redesign). "Submit": I would write "Save changes". No loading or error state on the page, in the variants or in the prototype.

## Edge cases

- **Chat only, or you cannot write.** Do steps 1 to 3 and work out steps 5 and 6 without writing. Report the changes as proposals, with no "after" in Seen first and Counts and no Check, and say that nobody has looked at the result.
- **No variables and no styles.** Ask once whether a design system exists. If not, or when the system has none for one kind of value, such as spacing, "design with a small, explicit set of tokens (color roles, a spacing scale, a type scale, radii) and say that it is a temporary set". Take the set from the values the screen uses most and list it as raw values, as Writing to the file says.
- **One flat image.** It has no layers: say so, and end with "Next, if you have it: `/uxg-design` to rebuild it from the library."
- **Several frames.** One inventory for all, so that they end on the same scale and styles, and one duplicate per frame. More than 8 go in batches, as Working in Figma says for a skill that works frame by frame, and a later batch keeps the scale and styles of the first. For a whole page or file, say how many frames that is and ask before you start.
- **No auto layout.** Move layers to reach scale values, and say that those distances are not bound.

## What this skill does not do

- It does not redesign, rewrite real copy or build missing states. It lists them.
- It does not create or change variables, styles or library components. It proposes additions.
- It is not a critique or an accessibility audit. Its check is a self-review, and it never says that a design meets, passes or conforms to WCAG.

{{shared:footer}}
