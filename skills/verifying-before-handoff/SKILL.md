---
name: verifying-before-handoff
description: Proves a design is done before saying so, by rendering and looking at every screen and state. Use when someone asks if a screen, prototype or design is finished, ready to ship or ready for handoff, and before calling a design change finished, ready, fixed or working.
license: MIT
compatibility: Works without Node.js, but the uxg checks (contrast, axe, screenshots, scans, statistics) need Node.js 20 or later.
metadata:
  author: Kemal Salih Carfi
  project: https://github.com/kscarfi/ux-grandmaster
---

# Verifying before handoff

"It should look right" is not evidence. Look at the output, then report what you saw.

> **Running `uxg`:** `node "${CLAUDE_PLUGIN_ROOT}/scripts/uxg.mjs" <command>`. If `${CLAUDE_PLUGIN_ROOT}` is not filled in on your platform, the script is `../../scripts/uxg.mjs` from this skill's folder. It is not on the PATH. Below, `uxg <command>` is short for this.

## 1. Render everything

- **Code:** `uxg screenshot <file-or-url> --widths 320,360,768,1280`, plus `--theme dark` if the product has a dark theme. Use `--full-page` for long pages. Render each state (loading, empty, error) through whatever switch the page has.
- **Figma or canvas:** take a screenshot of every frame with the tool you have.
- If nothing can render on this platform, say so plainly and list what the user must look at themselves.

## 2. Look at each image

Open every screenshot and check, one by one:

- [ ] It matches the brief: the main job can be done on it.
- [ ] Nothing is cut off, overlapping, unstyled or scrolling sideways (the screenshot script reports sideways overflow).
- [ ] Real copy, no lorem ipsum, no placeholder data left behind.
- [ ] Every state required by `designing-all-states` exists and looks intended.
- [ ] Only design system components and tokens are used (search the code for raw hex values and pixel numbers).
- [ ] Console errors reported by the screenshot script are fixed.

## 3. Confirm the gates

- [ ] `critiquing-designs` ran on this version, with no open Critical issues and High issues fixed or deferred with the user's agreement.
- [ ] `auditing-accessibility` ran on this version and found no AA failure. What it did not test is listed.
- [ ] For a design you made: its decisions are logged in `design/decisions.md`. A missing log never makes someone else's design not ready.

If a check fails while you finish your own work, or when you were asked to get the design ready, fix it and repeat from step 1. A critique or an audit still counts for this version when the only changes since then are fixes for what it found: look at each fix and measure it again yourself, and do not start the reviewer a second time. Only a fixed Critical issue needs the critique once more, on the new version. When the message only asks whether it is ready, change nothing, also when you made it and also when a skill from this list says to fix: say what blocks it and offer the fixes. Do not report "done with a few known issues" unless the user agreed to each one.

## 4. Report

Answer first: **ready**; **not ready**, with what blocks it; or **cannot say yet**, with what is missing, when you could not see the design or run the key checks. Then say what was verified and how, in a few lines:

> Verified at 320, 360, 768 and 1280 px, light and dark: default, loading, empty and error states. Critique: 0 critical, 2 medium open (listed). Accessibility: no AA failure found with `uxg contrast`, `uxg axe` and the checks by hand; screen reader and zoom not tested.

Include the screenshot paths so the user can look too. When it is ready and a handoff comes next, go to `preparing-handoff`. When it is not ready, stop after the report.
