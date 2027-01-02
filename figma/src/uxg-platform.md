---
name: uxg-platform
description: "Checks the selected screens against the guidelines of their platform (iOS, Android, web, watch, TV, XR): navigation, target and text sizes and system components, each number with its source and date. Use when the user asks if a design follows Apple HIG or Material, or must feel native."
---

# Check platform guidelines

People learn conventions from their device. An app that follows them feels obvious; one that fights them feels broken. This skill checks the selected screens against their platform's guidelines. Each finding has its layer, the value, the guideline with its source and date, a severity and a fix, in a report frame next to the target. It never takes a number or a page from memory, and it does not change the design.

## When to use

- The user selects app screens and asks if they follow Apple's Human Interface Guidelines (HIG) or Material, or if the app feels native.
- One design ships on two systems, or targets a watch, a TV, a car or a headset.
- Not for: the WCAG 2.2 AA audit with measured contrast (`/uxg-accessibility` if you have it).

{{shared:working-in-figma}}

{{shared:reading-a-design}}

{{shared:who-made-it}}

## Rules

1. **No number and no page from memory.** Guidelines change every year. A size, a count or a limit comes from a page you read in this conversation or from "Key numbers", and carries its date. Cite only a page you read. A convention you know but read no page on is a "To confirm" row, never a rated finding.
2. **Report what is drawn.** A frame shows the shape of a control. Its hit region, text scaling, gestures, haptics and spoken labels are built in code: say what is drawn and what must be specified. Behavior is "Not tested".
3. **Four severity levels, no score.** A problem that repeats on several frames, comes from one component or falls under two topics is one row that names every place.

## Steps

1. **Name the frames and the platform.** Find the platform in this order: the user's message; file, page and frame names; a brief and the open comments; the library the components come from; the system parts in the screenshot (status bar, home indicator, window controls); a frame size that matches a device. Write the platform line: "Platform: iOS, from the page name and the status bar. 1 px is read as 1 pt." One control from another platform does not make a second platform. Many apps target several: check each one and start each row's guideline with its platform.
2. **Settle the sources** (see "Sources"). Do not stop to ask the user to turn web search on.
3. **Go through the seven topics** in order, with one planned detail read per frame for their "In the file" lines. Sort every control that departs from the platform with "When guidelines conflict".
4. **Rank the findings and build the report** (see "Output").

## Sources

**When you can open web pages,** read the official page for each pattern the frames show, not the whole guide. Apple's HIG: add `.md` to a page address for its Markdown version. Android and Material: the design pages on Android's developer site, because Material 3 pages need a full browser. Horizon OS: the design index for agents on Meta's developer site. Windows: Windows app design and Fluent 2. Web: WCAG 2.2 and the WAI-ARIA Authoring Practices. Quote briefly, paraphrase the rest, and cite the page title, its address and the date you read it, when you know the date. When a page and "Key numbers" disagree, the page wins: use its number and say that the table is out of date.

**When you cannot** (the default in Figma Design), use "Key numbers". Your line on what you could not read ("Working in Figma", rule 2) stands before the verdict and says what this run covers, so that the user can turn web search on first: "No guideline page was read: web access is off. This run covers sizes against this skill's table, checked on 2026-11-20, which components are system instances, and what is drawn. Conventions are listed to confirm, without a severity."

Every row names its source. A number from "Key numbers" is cited as "this skill's table", with its date and the page the table names.

A pattern the topics ask about, which you know but read no page on, is a "Convention, page not read". Its row gets the label "To confirm" and no severity, also when the frame shows the conflict: say what is drawn, the convention in plain words and what to look up, with no number and no page title. The same label goes on what depends on a size, a count or a limit that no page you read and no table row gives: say what you measured and what to look up.

## Key numbers

Checked on 2026-11-20 against the official page named with each number. The hit region was read again on 2026-12-31. Where a platform or a value is missing, this skill has no number: read the page, or write "Not tested".

Apple (HIG Accessibility and HIG Buttons):

| Platform | Default control size | Minimum control size | Default text | Minimum text |
|---|---|---|---|---|
| iOS, iPadOS | 44 by 44 pt | 28 by 28 pt | 17 pt | 11 pt |
| macOS | 28 by 28 pt | 20 by 20 pt | 13 pt | 10 pt |
| tvOS | 66 by 66 pt | 56 by 56 pt | 29 pt | 23 pt |
| visionOS | 60 by 60 pt | 28 by 28 pt | 17 pt | 12 pt |
| watchOS | 44 by 44 pt | 28 by 28 pt | 16 pt | 12 pt |

- Hit region: at least 44 by 44 pt, and 60 by 60 pt in visionOS (HIG Buttons). Use this number for anything people tap. The minimum in the table is the size of the control itself: when a control must look smaller than 44 pt, make its hit region larger than its shape.
- visionOS: button centers at least 60 pt apart (HIG Buttons).

Other platforms (page in brackets):

- **Android** (Android: Make apps more accessible): touch targets at least 48 by 48 dp; larger is better.
- **Android XR** (Android XR: Scale, sizes, and visual design): targets 56 dp recommended, 48 dp visual affordance, 8 dp minimum between targets. Text 14 dp or larger, normal weight or heavier. Primary content within a 41 degree field of view. Apps launch 1.75 m from the user. On glasses with additive displays black renders as transparent, and brighter colors look more solid.
- **Meta Horizon OS** (Android app design requirements): hit targets at least 48 by 48 dp, at least 60 by 60 dp for primary controls. Readable text at least 14 px, 18 px or larger for comfortable reading. Hand tracking: at least 16 dp between the visually dominant parts of adjacent interactive elements.

The web has no platform owner. Use the standard, cited as its criterion, with no date. It is also the floor on every platform:

- **A target under 24 by 24 px** (the width or the height is under 24 px) fails WCAG 2.2, 2.5.8 Target Size (Minimum), unless an exception holds. Spacing: center a circle 24 px wide on each target that is under 24 by 24 px; no circle crosses another target or another circle. Equivalent: another control on the same screen does the same and meets this rule. Inline: the target is in a sentence, or the line height of the text around it limits its size. The browser or the system sets the size and the design does not change it. The size is essential, or required by law.
- **A target of 24 by 24 px or more, and under the platform's number,** is a finding against the platform guideline, never a WCAG failure.

## The seven topics

### 1. Navigation

Does it use the platform's navigation pattern (tab bar, navigation stack, sidebar, ornaments, focus-based TV navigation)? Does back behave as people expect?

- In the file: each bar at the top, bottom or side: a library instance or local layers, and the number of items as measured. A limit on that number needs a source (rule 1). The back or close control: its side, its component, and where its prototype link leads.

### 2. Targets and input

Are targets at least the platform minimum for its input (touch, pointer, eyes and pinch, controller, remote, crown)?

- In the file: find controls by component instance, prototype link and what the screenshot shows as a control, not by layer name alone. Measure the box people tap: the outer layer of the control with its padding, not the icon or label inside.
- A box under the platform's number (on Apple platforms, the hit region for anything people tap): look for a larger hit area in the file (a transparent layer around it, the bar item or row it fills, or, when you can read them, an annotation or the component description) and measure that. None found: a finding, worded as "Drawn 36 by 36 pt. No larger hit area found in the file." Fix: make the box as large as the number, or keep the shape and give the component a hit region of that size.
- A box with a width or a height under 24 px: say in the same row what the standard in "Key numbers" gives.
- On Apple platforms, a box also under the minimum control size: say in the same row that the control itself is too small.

### 3. Type

Does text scale with the system setting (Dynamic Type, font scale)? Are sizes above the platform minimum?

- In the file: the font size of every visible text layer. Each size under the minimum text is one row, with the number of layers and their places. The default text size is for comparison only.
- Scaling is behavior: "Not tested". Name what you see as a risk: text with a fixed height or truncation.

### 4. Components

Are native or system-library components used where they exist, with their standard behavior?

- In the file: for each control the platform supplies (bars, date and time pickers, switches, dialogs): is it an instance, of which component, from which library (when readable)?
- A detached instance or a hand-built look-alike of a system control is a finding: name the system control to use.

### 5. Accessibility

Labels for VoiceOver, TalkBack or screen readers; contrast; reduced motion; focus order.

- In the file: list the icon-only controls. Each needs a spoken label: write "label not specified" unless an annotation or the component description gives one.
- This check does not measure contrast (`/uxg-accessibility` if you have it). Reduced motion and focus order are "Not tested".

### 6. Platform features

Safe areas, dark mode, haptics, widgets, notifications, permissions asked in context.

- In the file, safe areas: does a control or a text sit under the status bar, the camera cutout or the home indicator that the frame draws? None drawn: "Not tested".
- Dark mode: a dark frame, or a dark mode in the variables the frame uses. None found: say so under "Not tested".

### 7. Form factor

Large screens and foldables, watch glanceability, TV distance and focus, car driver distraction, XR comfort.

- In the file: frames of the same screen at another size (tablet, landscape, large screen). None found: say so under "Not tested".
- visionOS, Android XR and Meta Horizon OS: also check content placed in a comfortable field of view, no forced head movement, readable text at distance, stable motion that does not cause sickness, larger targets and spacing for eyes and hands, and passthrough respected. In a flat frame, measure the sizes and the distances. The rest is "Not tested", with this line: "Test in the emulator or simulator, and on a device when possible."

## When guidelines conflict

1. Standards and platform requirements (store review rules, accessibility) win.
2. A team's design system can deviate from platform style on purpose (brand, cross-platform consistency). Follow the system, but keep platform behavior: navigation, gestures, text scaling and accessibility.
3. When iOS and Android expect different things, adapt behavior per platform even if the visual design is shared. This is the usual case in Flutter and React Native: check back navigation, date and time pickers, switches, dialogs, text scaling and target sizes on each system, not only on the one the team tests on.

For a control that departs from the platform (a floating action button in an iOS app), read where it comes from:

- **The team's own library, and only the style differs:** not a finding. A "To confirm" row: is it on purpose?
- **Local layers, or another platform's kit:** a finding under Components.
- **The behavior differs** (where back sits, how navigation works, text that cannot grow): a finding, whatever the library.

With no page read, a departure is rated only when the file shows it: a detached instance, a hand-built look-alike of a system control, a component from another platform's kit. One that rests on a convention you read no page on, such as where back sits, is a "To confirm" row (see "Sources").

When the user confirms a deviation, write it as a status line into `UX Platform`, as in "Deviation confirmed by the user: the floating action button", and log it as a decision with the evidence type "standard". "Writing to the file" says how, under "What the user decided" and "Decisions worth keeping".

{{shared:severity}}

## Output

One report frame, `UX Platform - <target name>`, 960 px wide, in this order:

1. The title and the line under it, as "Report frame" says. The line ends with the platform line and the pages you read, with their dates.
2. **Verdict:** one or two sentences on how well what is drawn fits the platform, and what must change before handoff. It speaks only of what was checked.
3. **Findings**, most severe first, then the "To confirm" rows:

| # | Label | Topic | Where | What is there | Guideline and source | Fix |
|---|---|---|---|---|---|---|
| 1 | A severity, or "To confirm" | One of the seven | Frame > layer | The value with its unit, and (measured), (seen) or (assumed) | One line, then its source | What to change, to what. For "To confirm": what to look up or ask |

4. **Not tested:** the behavior that no frame shows, with where to test it, what is not specified, and what you did not find, with where you looked.
5. **What works:** two or three lines, so that it is kept.

The chat reply is the short one of "Report frame", plus the platform line, the pages read and the number of "To confirm" rows. When no page was read, end with: "Turn on web search and run this again to check against the current pages."

{{shared:writing-to-the-file}}

{{shared:report-frame}}

## In other Figma products

**FigJam and Slides.** This skill checks app screens, not boards or decks, and a screen pasted there may not give layer sizes and components. Say so, ask the user to run this in the Design file, and stop.

**Make.** Web search is usually on: read the pages, look at the preview when you can see it, and read the sizes from the code. If the app stands for a native app, check that platform's conventions and say that the build is a web prototype.

## Example

Request: the user selects the frames `Orders` and `Order detail` (390 px wide) and types `/uxg-platform`. Web search is off. The report on the canvas:

```
UX Platform - Orders and 1 more
Frames "Orders" and "Order detail", <date>, from the layers and a screenshot of each. Platform: iOS, from the page name "iOS app" and the status bar. 1 px is read as 1 pt.
No guideline page was read: web access is off. This run covers sizes against this skill's table, checked on 2026-11-20, which components are system instances, and what is drawn. Conventions are listed to confirm, without a severity.
Verdict: The text sizes fit and one target is small as drawn. Two rows, the side of back and the number of tabs, are to confirm against the current pages before handoff.
1 Medium. Targets. Orders > Header > Filter. Drawn 36 by 36 pt (measured). No larger hit area found in the file. Hit region: at least 44 by 44 pt (this skill's table, HIG Buttons, 2026-11-20). Fix: give the component a 44 by 44 pt hit region, or make the button 44 by 44 pt.
2 To confirm. Navigation. Order detail > Header > Back. A custom back arrow at the top right, x 338 of 390 (measured). Convention, page not read: on iOS, back is at the leading edge of the top bar, here the left. Look up: navigation bars in Apple's HIG.
3 To confirm. Navigation. Orders > Tab bar. 6 tabs, each 65 pt wide (measured). How many tabs a phone tab bar should hold is a limit: not in the table, no page read. Look up: tab bars in Apple's HIG.
Not tested: Dynamic Type, the swipe back, haptics, reduced motion, focus order: test in the simulator or on a device. VoiceOver labels: 3 icon-only controls, not specified. Contrast: not measured in this check. Not found on the page or in the variables: a dark version, another size.
What works: body text is 17 pt, the default text size (table, 2026-11-20).
```

## Edge cases

- **No platform signal, or an even split:** ask once: iOS, Android, one design for both, web, or another? No answer: check only against the standard in "Key numbers", which holds on every platform, and say so.
- **A page does not open:** use the table for that topic and say so.
- **Right-to-left text:** the leading edge is the right side. Check the language before you judge the side of back.
- **The screen is a flattened image:** sizes are "Not tested" (see "Reading a design").
- **The user names a whole page or file:** say how many frames you would read, and ask before you start.
- **More than 8 frames:** they are done in batches, as "Working in Figma" says for a skill that works frame by frame. Each batch gets its own report.

## What this skill does not do

- It does not test behavior. Text scaling, gestures, haptics and screen reader output need a simulator or a device.
- It does not measure contrast and is not an accessibility audit. It never says that a design meets, passes or conforms to WCAG, or that an app will pass a store review.
- It does not replace the current guidelines. Its table is dated, and without a page read it rates no convention.

{{shared:footer}}
