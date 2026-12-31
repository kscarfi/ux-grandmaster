---
name: improving-ui
description: Makes an existing interface look better, cleaner or more modern with specific changes to hierarchy, layout, spacing, typography, color and states, without a redesign. Use when a UI or a vibe-coded app "looks off", "looks amateur", "needs polish" or feels crowded, dated or inconsistent.
license: MIT
compatibility: Works without Node.js, but the uxg checks (contrast, axe, screenshots, scans, statistics) need Node.js 20 or later.
metadata:
  author: Kemal Salih Carfi
  project: https://github.com/kscarfi/ux-grandmaster
---

# Improving UI

Most interfaces that "look off" break a few basic rules: no clear hierarchy, spacing without a system, too many sizes and colors, and missing states. Fix those in order, show before and after, and explain each change.

> **Running `uxg`:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs" <command>`. If `${CLAUDE_PLUGIN_ROOT}` is not filled in on your platform, the script is `../../scripts/uxg.mjs` from this skill's folder. It is not on the PATH. Below, `uxg <command>` is short for this.

## 1. See it first

Render the current UI and look at it: `uxg screenshot <url-or-file> --widths 320,360,1280`. Note the three things you see first, and whether they are the three most important things on the screen.

Check for a design system or tokens (`designing-with-design-systems`). Improvements go through the system: change or add tokens, do not scatter new values.

## 2. Work through the passes in order

Each pass fixes a class of problems. Do them in this order, because later passes depend on earlier ones.

1. **Hierarchy.** One primary action per view. Count the filled buttons, icon buttons included: if there is more than one, keep the main action filled and make the others outlined or plain, also a second control for the same action. Make the most important content stronger and everything else quieter: weight and color before size. Secondary text in a softer color that still passes contrast. (Refactoring UI, Wathan and Schoger; Practical UI, Dannaway.)
2. **Spacing.** Pick a scale (for example multiples of 4 or 8) and use only its values. More space between groups than inside them, so grouping is visible without borders. Give content room to breathe.
3. **Typography.** One or two typefaces, a small type scale, two or three weights. Body text at the browser or platform default size or larger (16px in browsers; 17 pt on iOS, HIG Accessibility), line length about 45 to 75 characters (Bringhurst, *The Elements of Typographic Style*), comfortable line height. Left-align body text.
4. **Color.** A neutral base, one brand or accent color for actions, and semantic colors only for status (success, warning, error). Never color alone for meaning. Check every pair with `uxg contrast`: 4.5:1 for body text, 3:1 for large text, borders, icons and focus rings (WCAG 1.4.3 and 1.4.11).
5. **Alignment and consistency.** Align to a grid or to shared edges. Same component, same look, everywhere: buttons, inputs, cards, radii, shadows.
6. **Details.** Fewer borders (use spacing or background instead), consistent icon style and size, real images with consistent treatment, focus and hover states that are visible.
7. **Forms.** Every field has a visible label next to it. A placeholder disappears when people type, and an `aria-label` does not help people who look at the screen. Adding a label changes how the form looks, not what it does.
8. **States.** Empty, loading and error states designed with the same care (`designing-all-states`).

Avoid the patterns in [taste.md](references/taste.md).

## 3. Respect the platform

On iOS, Android, visionOS and other platforms, polish within the platform's conventions (`following-platform-guidelines`). Native components and system type styles usually look better than custom ones.

## 4. Deliver

- List the changes grouped by pass, each with the reason in one line.
- If the user asked not to change what the screen does, still fix labels, hierarchy and contrast; leave wording, steps and fields alone and list what you would change there.
- Apply them as small, reviewable edits, through tokens where possible.
- Re-render and show before and after screenshots at the same widths.
- Run `uxg contrast` on changed colors and `uxg axe` on the page.

If the problem is the flow or the structure rather than the surface, say so and suggest `reviewing-ux-in-code` or `critiquing-designs` instead of polishing a screen that should change.
