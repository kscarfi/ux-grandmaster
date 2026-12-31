---
name: designing-in-code
description: Designs screens and prototypes directly in code, with tokens, semantic markup, real controls and responsive layout. Use when the deliverable is a web front end (HTML, CSS, React, Vue, Svelte) or native UI code (SwiftUI, Jetpack Compose, Flutter, React Native), and to turn a design into code.
license: MIT
compatibility: Works without Node.js, but the uxg checks (contrast, axe, screenshots, scans, statistics) need Node.js 20 or later.
metadata:
  author: Kemal Salih Carfi
  project: https://github.com/kscarfi/ux-grandmaster
---

# Designing in code

Code is a design surface. Build it so it looks right, works for everyone and survives real content.

> **Running `uxg`:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs" <command>`. If `${CLAUDE_PLUGIN_ROOT}` is not filled in on your platform, the script is `../../scripts/uxg.mjs` from this skill's folder. It is not on the PATH. Below, `uxg <command>` is short for this.

## 1. Before writing code

- Follow `designing-with-design-systems`: use the project's components and tokens.
- Follow `designing-all-states`: plan every state now, not later.
- Match the project's stack and conventions. Do not add a framework for one screen.
- Building from a given design: look at every frame first. Map its colors and sizes to tokens, its layers to existing components, and design what it leaves open (states, widths, long text) yourself, with a note on each choice. Ask only when a wrong guess would change what the screen does. If nobody can answer, build with a marked assumption.

## 2. Structure

- Semantic elements: `button` for actions, `a` for navigation, `label` tied to every input, `h1` to `h6` in order, lists for lists, `main`, `nav` and `header` landmarks.
- Real controls, not styled `div`s. If a custom control is needed, give it the right role, name, state and keyboard behavior.
- Icon-only buttons get an accessible name. Decorative icons get `aria-hidden="true"`.
- The page has a language (`lang`) and a meaningful `title`.

## 3. Style

- Tokens as CSS custom properties, `var(--…)`. No raw colors, sizes or font names in components.
- Mobile first: design at 360 px, make sure it still holds at 320 px (the reflow width of WCAG 1.4.10), then widen. Use flexible layouts (grid, flex, `min()`, `clamp()`), not fixed widths.
- Visible focus styles, never `outline: none` without a replacement.
- Respect `prefers-reduced-motion` and, when the product supports it, `prefers-color-scheme`.
- Touch targets of at least 44 by 44 pt on Apple platforms (HIG, Buttons) and 48 by 48 dp on Android (Android accessibility guide); never below 24 by 24 CSS px without enough space around them (WCAG 2.2, 2.5.8).
- Text can be resized to 200% without loss.

## 4. Content

- Real copy from `writing-ux-copy`. Realistic data: long names, large amounts, empty lists.
- Numbers in tables and amounts use tabular figures.
- Dates, numbers and currency are formatted with `Intl` for the locale.

## 5. Make states reachable

Add a simple way to see each state: a state switcher in a prototype, URL parameters, or one story per state. The person reviewing must be able to see loading, empty and error without editing code.

"Plain HTML and CSS" or "no JavaScript" does not remove states. CSS can show them: a success and a failure section that appear with `:target` (in a prototype, `<form action="#sent">` opens the element with `id="sent"`), field errors with `:user-invalid`, and one link per state for the reviewer. Put each state beside the content it replaces, never inside it: a rule that hides the content would hide the state too. The normal view is not a `:target` state, so link back to it with `#top`, and give no element the id `top`. Open every link once; when nothing can render, follow the rules in the code for each link. Say what the real server or script has to do later.

## 6. Frameworks and native code

The rules above are the same in every framework; only the names change. Use the project's own components first.

| Stack | Labels and names | Text that scales | States to preview |
|---|---|---|---|
| React, Vue, Svelte | `label` tied to its input (`htmlFor` in React), a unique id per instance (`useId` in React) | `rem`, not `px`, for text | One story or route per state |
| SwiftUI | `Label` or `.accessibilityLabel` on icon-only buttons, `LabeledContent` or a visible title for fields | Text styles (`.font(.body)`), not fixed sizes | `ContentUnavailableView` for empty, `ProgressView` for loading, one `#Preview` per state |
| Jetpack Compose | `contentDescription` on icons that act, `null` on decorative ones, `label` on text fields | `sp` through `MaterialTheme.typography` | One `@Preview` per state |
| Flutter | `tooltip` on `IconButton`, `Semantics` around custom controls, `labelText` on fields | `Theme.of(context).textTheme`, and leave text scaling on | One widget per state, or a golden test |
| React Native | `accessibilityLabel` and `accessibilityRole` on `Pressable`, a visible `Text` label for each `TextInput` | Leave `allowFontScaling` on | One story per state |

For native apps, load `following-platform-guidelines` too: navigation, target sizes and gestures come from the platform. `uxg screenshot` and `uxg axe` read web pages only, so take native screenshots from a simulator or an emulator, or say that nothing was rendered.

## 7. Check

- `uxg screenshot <file> --widths 320,360,768,1280` and look at the images.
- `uxg axe <file>` and `uxg contrast` for new color pairs.
- Then `critiquing-designs` and `verifying-before-handoff`.
