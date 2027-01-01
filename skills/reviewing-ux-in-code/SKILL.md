---
name: reviewing-ux-in-code
description: Finds UX and accessibility problems in an app's code and running UI, with file and line. Use for a UX audit or review of an app, site or pull request on any platform (web, iOS, Android, Flutter, React Native), for "is my app easy to use" or "what's wrong with my UI", or after building a user-facing feature.
license: MIT
metadata:
  author: Kemal Salih Carfi
---

# Reviewing UX in code

Most UX problems are visible in the code before anyone sees the screen: a missing loading state, a button with no label, an error message that shows a stack trace. Find them where they live, with file and line, then confirm them in the running app.

> **Measuring:** this edition has no helper scripts. Measure with a tool you have (a short script you write, a browser or design tool check) and say how each number was produced. Never state a number you did not measure.

## 1. Scope it

Ask at most one question if it is unclear: the whole app, one feature, or the current change (uncommitted edits, or what this branch adds to the main branch)? Default to the current change when there is one, otherwise the main user flows.

Find out who uses the app and for what, from the project's docs, the code, or one question. "A budgeting app for freelancers" changes what matters.

## 2. Scan

Scan the code (a short script, a search, or by reading it). Look for what a scanner would:

- the platforms (web, Apple platforms, Android and its form factors, XR headsets, Flutter, React Native) and their official guidelines;
- candidates: missing labels and names, placeholder labels, click handlers on non-buttons, removed focus outlines, disabled zoom, tiny text, raw errors shown to users, missing loading, error and empty states, destructive actions without confirmation, small touch targets, fixed font sizes, and more.

Every scan finding is a candidate. Open the file, read the context, and keep it only if it is real. Note false positives in one line so the user trusts the rest. A list without an empty state is a problem only when the list can be empty.

If you could read only a part of the code, say so. Never report such a review as a clean result.

## 3. Read the code for what a scanner cannot see

Walk the main user flows through the code (routes, screens, components, form handlers). Open each file on its own, so that the line numbers you see are the ones you report:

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

If the app can run locally, render it and look: screenshots at 320, 360, 768 and 1280 px, an axe-core check. Check the scan's candidates on screen, and look for what code cannot show: visual hierarchy, crowding, alignment, contrast in context. For native apps, use the simulator or emulator screenshots you can take, or ask the user for them.

If nothing can run, say the review is code-only.

## 6. Get fresh eyes

For anything beyond a small change, or when you wrote the code yourself, pass the screenshots and the list of flows (not your conclusions) to the `design-critic` subagent, as in `critiquing-designs`. Merge its findings with yours.

## 7. Report

When the user names a file for the review, save it at that path in the working directory, not next to the code you read.

Open with the verdict in one or two sentences: how good the app, screen or change is, and whether something must be fixed before it ships. When nothing is Critical or High, say plainly that what you checked is in good shape, and do not raise a severity to fill the list. Then lead with the few issues that matter most: developers act on short lists.

> **Top fixes**
> 1. **[High] Payment errors show raw API messages** (`src/checkout/Pay.tsx:88`). Users see "TypeError: failed to fetch" and do not know what to do. Principle: Nielsen heuristic 9. Fix: map errors to plain messages with a retry; log the detail.

Then the full table:

| # | Severity | Issue | Where | Principle or guideline | Fix |
|---|---|---|---|---|---|

- Severity follows `critiquing-designs` (Critical, High, Medium, Low). Map tool levels before judging: axe critical and serious start at High, moderate at Medium, minor at Low. Raise a finding to Critical only when it blocks the main task, risks money, data or safety, or fails WCAG AA on a core flow.
- "Where" is the file and the line number, or the screen and element when found visually. When your number differs from the scan's, open the file before you call the scan wrong.
- Cite the source: a WCAG criterion, a Nielsen heuristic, a platform guideline page, or a named principle. See [references/authorities.md](references/authorities.md).
- Separate standards (WCAG, platform requirements) from recommendations.
- A finding that is true only if something you cannot see works a certain way (the server, a page you were not given) is a question for the team: list it after the table, without a severity. What this code shows, such as a response that is never checked, stays a finding.
- Add **quick wins**: fixes under an hour with visible impact, such as labels, empty states, error copy and focus styles.

## 8. Offer to fix

Offer to apply the fixes, highest severity first, as small separate changes. After fixing, run a scan of the code again and show the before and after counts, and re-take the screenshots. For visual polish beyond fixes, use `improving-ui`.
