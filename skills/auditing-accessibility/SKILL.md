---
name: auditing-accessibility
description: Audits a design or UI against WCAG 2.2 AA with measured evidence. Use when someone asks if it is accessible, for an a11y or WCAG check, color contrast, keyboard or screen reader questions, before handoff, and when colors, tokens, forms or components change.
license: MIT
compatibility: Works without Node.js, but the uxg checks (contrast, axe, screenshots, scans, statistics) need Node.js 20 or later.
metadata:
  author: Kemal Salih Carfi
  project: https://github.com/kscarfi/ux-grandmaster
---

# Auditing accessibility

WCAG 2.2 AA is the floor, not the goal. Every pass and fail in the audit is backed by a measurement or an observation someone can repeat.

> **Running `uxg`:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs" <command>`. If `${CLAUDE_PLUGIN_ROOT}` is not filled in on your platform, the script is `../../scripts/uxg.mjs` from this skill's folder. It is not on the PATH. Below, `uxg <command>` is short for this.

## 1. Decide who audits

Do this before you read the file or measure anything. Look back in the conversation: did you write or change this page, even in an earlier turn?

- **Yes, you designed or built it in this conversation:** do not audit it yourself. Start the `accessibility-auditor` subagent. Give it the files or URL, the brief (who uses it, on which devices), the design system tokens if any, the full `uxg` command with its real path filled in (a subagent does not see this skill), and this task: "Audit against WCAG 2.2 AA. Return the one-line verdict, then pass, fail, not tested or does not apply per criterion, with evidence." The agent's name may carry the plugin's name as a prefix (`ux-grandmaster:accessibility-auditor`).
- **Someone else made it and you have not worked on it:** audit it yourself with the steps below.
- **You are the auditor someone started for this task:** audit it yourself. Never start another auditor.

**You made it and this platform has no subagents?** Run the steps below yourself, and say at the top of the report that the designer audited their own work.

An audit reports. Do not change the page during it; offer the fixes afterwards.

## 2. Measure

Run what can be run. Report the tool, its version and the settings.

| Check | How |
|---|---|
| Color contrast (1.4.3, 1.4.11) | `uxg contrast <fg> <bg>` per pair, or `uxg contrast --tokens <file> --pairs <pairs.json>` for every pair that appears in the UI. Check every theme. One run does that for a CSS file with several themes. When each theme has its own file, or the tokens are JSON, run it once for each theme. |
| Automated rules | `uxg axe <file-or-url>` at 1280 px and again at `--width 360`. Needs `uxg setup` once. |
| Reflow (1.4.10) | `uxg screenshot <file-or-url> --widths 320`: content readable with no sideways scrolling. |

Translucent colors are measured over their real background (`--backdrop`). Never estimate a ratio by eye. If a tool cannot run, or `uxg contrast` lists pairs it could not measure, mark those checks "not tested", not "pass". If the result has a note about a redirect or an error page, it is not about the page you were asked to audit: say so.

## 3. Check by hand what machines miss

Automated tools find only part of the issues. Check these by reading the code and by using the rendered page: tab through it, enlarge the text, open what opens. When you could only read the code, say so in the evidence ("read in the code, not operated"). Browsers add styles of their own: links are underlined and controls show a focus ring until a rule removes them. Call one of these missing only when the page's own CSS, or a reset it loads (Tailwind's removes link underlines), takes it away.

<!-- shared:wcag-checks -->
Large text is 24 px or more, or 18.66 px or more and bold. Large text needs 3:1, other text 4.5:1. Icons, control borders and focus indicators that people need to see also need 3:1.

- **Text alternatives (1.1.1):** an image that informs has an alternative that says the same thing; a decorative image has an empty one. "Image", "chart" or a file name is not an alternative, and tools accept it.
- **Labels (1.3.1, 3.3.2):** every input has a visible label. A placeholder alone fails, even when axe accepts it as a name.
- **Names (4.1.2, 2.5.3):** every icon-only control has an accessible name that says what it does. When a control has visible text, its name contains that text.
- **Personal fields (1.3.5):** fields about the user (name, email, phone, address, birthday, card) have the matching `autocomplete` value.
- **Use of color (1.4.1):** errors, status and links are not signaled by color alone.
- **Errors (3.3.1, 3.3.3):** the error names the field, says what is wrong and how to fix it.
- **Status messages (4.1.3):** a message that appears without moving the focus (an error, "Saved", "3 results") is announced, for example with `role="status"` or `role="alert"`.
- **Keyboard (2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11):** everything works with a keyboard, in a logical order, with a visible focus indicator that is not hidden behind other content. The focus can always leave again: no trap in a widget, an editor or an embed. A dialog that closes with Escape is not a trap.
- **Links (2.4.4):** each link says where it goes, by itself or with its sentence, list item or table cell. "Read more" with nothing around it fails.
- **Bigger text and spacing (1.4.4, 1.4.12):** nothing is cut off or overlaps at 200% text size, or with line height 1.5, paragraph spacing 2, letter spacing 0.12 and word spacing 0.16 times the font size. Look for fixed heights with hidden overflow.
- **Tooltips and popovers (1.4.13):** what appears on hover or focus can be closed without moving the pointer or the focus, for example with Escape (not needed when it covers nothing or reports an input error), stays when the pointer moves onto it, and does not vanish by itself while the pointer or the focus is still there. Closing when they leave is fine. A tooltip that the browser draws from a `title` attribute is exempt.
- **Target size (2.5.8):** targets are at least 24 by 24 CSS px, or have enough space around them.
- **Structure (1.3.1, 2.4.6):** what looks like a heading, list or table is marked up as one, and headings describe their section. One h1 and no skipped levels are good practice, not a success criterion: report them as recommendations, never as a Fail.
- **Motion (2.3.1, 2.2.2):** nothing flashes more than three times a second; moving content can be paused. Respecting reduced-motion settings (2.3.3) is AAA but expected.
- **Dragging (2.5.7) and authentication (3.3.8):** dragging has a single-pointer alternative; login does not require a memory or puzzle test.
- **Help and repeated questions (3.2.6, 3.3.7):** help is in the same place; users are not asked twice for the same data.
- **Money, legal and data (3.3.4):** a payment, a contract or a deletion can be reversed, checked or confirmed before it counts.
- **On every page:** a title that names it (2.4.2), its language (3.1.1), a way past repeated blocks (2.4.1), a reading order that makes sense (1.3.2), no surprise change on focus or input (3.2.1, 3.2.2). On a site also: more than one way to a page, except a step or the result of a process (2.4.5), and the same order and names from page to page (3.2.3, 3.2.4).
- **When the page has them:** audio and video (1.2.1 to 1.2.5, 1.4.2), instructions that rely on shape or place (1.3.3), locked orientation (1.3.4), images of text (1.4.5), single-key shortcuts (2.1.4), time limits (2.2.1), gestures, press cancellation and motion control (2.5.1, 2.5.2, 2.5.4), parts in another language (3.1.2).
<!-- /shared:wcag-checks -->

## 4. Report

Start with the verdict in one line:

- **Does not meet WCAG 2.2 AA:** at least one A or AA criterion fails.
- **No AA failure found in what was tested:** nothing failed. Say in the same line how many of the 55 A and AA criteria were tested or do not apply, and what is left.
- **Not determined:** key checks could not run.

Never write that a page meets, passes or conforms to WCAG. Conformance covers every criterion, on whole pages and complete processes, and an audit like this one does not test them all. People repeat that sentence in contracts.

Then a table:

| Criterion | Result | Evidence | Fix |
|---|---|---|---|
| 1.4.3 Contrast (Minimum) | Fail | `.fee` #a6aab0 on #ffffff is 2.33:1, needs 4.5:1 (`uxg contrast`) | Use a text token that passes, such as … |

- Results are **Pass**, **Fail**, **Not tested** or **Does not apply**. Never mark a criterion as passing because nothing was found when it was not checked.
- List what was not tested and why: screen reader output, real devices, zoom to 400%, user testing with disabled people. Recommend who should test it.
- APCA values are informational; WCAG 2.2 ratios decide pass or fail.

## 5. Gate

Any AA failure on a core flow is a Critical issue: fix it, then measure again. Report the before and after numbers.
