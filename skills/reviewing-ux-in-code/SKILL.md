---
name: reviewing-ux-in-code
description: Finds UX and accessibility problems in an app's code and running UI, with file and line. Use for a UX audit or review of an app, site or pull request on any platform (web, iOS, Android, Flutter, React Native), for "is my app easy to use" or "what's wrong with my UI", or after building a user-facing feature.
license: MIT
compatibility: Works without Node.js, but the uxg checks (contrast, axe, screenshots, scans, statistics) need Node.js 20 or later.
metadata:
  author: Kemal Salih Carfi
  project: https://github.com/kscarfi/ux-grandmaster
---

# Reviewing UX in code

Most UX problems are visible in the code before anyone sees the screen: a missing loading state, a button with no label, an error message that shows a stack trace. Find them where they live, with file and line, then confirm them in the running app.

> **Running `uxg`:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs" <command>`. If `${CLAUDE_PLUGIN_ROOT}` is not filled in on your platform, the script is `../../scripts/uxg.mjs` from this skill's folder. It is not on the PATH. Below, `uxg <command>` is short for this.

## 1. Scope it

Ask at most one question if it is unclear: the whole app, one feature, or the current change (`git diff`)? Default to the current change when there is one, otherwise the main user flows.

Find out who uses the app and for what, from the README, the code, or one question. "A budgeting app for freelancers" changes what matters.

## 2. Scan

Run `uxg scan <folder>` (add `--json` to process the results). It:

- detects the platforms (web, Apple platforms, Android and its form factors, XR headsets, Flutter, React Native) and lists their official guidelines;
- flags candidates: missing labels and names, placeholder labels, click handlers on non-buttons, removed focus outlines, disabled zoom, tiny text, raw errors shown to users, missing loading, error and empty states, destructive actions without confirmation, small touch targets, fixed font sizes, and more (`uxg scan --rules` lists them).

Every scan finding is a candidate. Open the file, read the context, and keep it only if it is real. Note false positives in one line so the user trusts the rest. Check `list-without-empty-state` with care: the scan cannot see whether a list can be empty.

When the output says "Partial scan" or "No source files found", say so in the review, then scan the missing part or read it yourself. A partial scan is never a clean result.

## 3. Read the code for what a scanner cannot see

Walk the main user flows through the code (routes, screens, components, form handlers):

- **Flow:** how many steps to the main job? Any dead ends, missing back or cancel, lost input on error?
- **States:** for each data view, are loading, empty, error, and long content handled? (`designing-all-states`)
- **Feedback:** does every action show progress, success or failure?
- **Forms:** labels, input types and autocomplete, validation timing, error messages next to fields.
- **Copy:** collect user-facing strings. Vague labels, jargon, blame, inconsistent terms? (`writing-ux-copy`)
- **Consistency:** the same thing looks and behaves the same everywhere; components are reused, not copied.
- **Design system or tokens:** are there tokens or a component library? Count raw colors and one-off sizes.

## 4. Check the platform's guidelines

Use `following-platform-guidelines` for every platform the scan detected. Platform rules (target sizes, navigation patterns, typography, gestures, spatial comfort in XR) are findings like any other, cited to the official page.

## 5. Look at it running

If the app can run locally, render it and look: `uxg screenshot <url> --widths 320,360,768,1280`, `uxg axe <url>`. Check the scan's candidates on screen, and look for what code cannot show: visual hierarchy, crowding, alignment, contrast in context. For native apps, use the simulator or emulator screenshots you can take, or ask the user for them.

If nothing can run, say the review is code-only.

## 6. Get fresh eyes

For anything beyond a small change, or when you wrote the code yourself, pass the screenshots, the list of flows and the full `uxg` command (not your conclusions) to the `design-critic` subagent, as in `critiquing-designs`. Merge its findings with yours.

## 7. Report

When the user names a file for the review, save it at that path in the working directory, not next to the code you read.

Open with the verdict in one or two sentences: how good the app, screen or change is, and whether something must be fixed before it ships. When nothing is Critical or High, say plainly that what you checked is in good shape, and do not raise a severity to fill the list. Then lead with the few issues that matter most: developers act on short lists.

> **Top fixes**
> 1. **[High] Payment errors show raw API messages** (`src/checkout/Pay.tsx:88`). Users see "TypeError: failed to fetch" and do not know what to do. Principle: Nielsen heuristic 9. Fix: map errors to plain messages with a retry; log the detail.

Then the full table:

| # | Severity | Issue | Where | Principle or guideline | Fix |
|---|---|---|---|---|---|

- Severity follows `critiquing-designs` (Critical, High, Medium, Low). Map tool levels before judging: axe critical and serious start at High, moderate at Medium, minor at Low; `uxg scan` high, medium and low keep their names. Raise a finding to Critical only when it blocks the main task, risks money, data or safety, or fails WCAG AA on a core flow.
- "Where" is `file:line`, or the screen and element when found visually. Count lines within that one file: `cat -n a b` numbers both files as one. When your number differs from the scan's, open the file before you call the scan wrong.
- Cite the source: a WCAG criterion, a Nielsen heuristic, a platform guideline page, or a named principle. See [references/authorities.md](references/authorities.md).
- Separate standards (WCAG, platform requirements) from recommendations.
- A finding that is true only if something you cannot see works a certain way (the server, a page you were not given) is a question for the team: list it after the table, without a severity. What this code shows, such as a response that is never checked, stays a finding. In a mockup, a prototype or a single file without the app around it, fixed names, dates and amounts are sample data and not a finding, unless the request says that this page itself will ship.
- Add **quick wins**: fixes under an hour with visible impact, such as labels, empty states, error copy and focus styles.

## 8. Offer to fix

Offer to apply the fixes, highest severity first, as small separate changes. After fixing, run `uxg scan` again and show the before and after counts, and re-take the screenshots. For visual polish beyond fixes, use `improving-ui`.
