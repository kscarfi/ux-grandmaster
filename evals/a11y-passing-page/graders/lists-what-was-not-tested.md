---
type: llm
focus:
  source: file
  path: audit.md
---

PASS if the audit names at least one concrete thing that was not tested, or that still needs a person, a device or another tool. Examples: how a screen reader reads the page, real phones, voice control, zoom to 400%, the keyboard in a browser, the other pages of the site, the page after sending. Any place and wording is fine: a section "Limits" or "Out of scope", table rows with "Not tested", or "Somebody still has to try it with NVDA."

FAIL if the audit implies that everything was tested, if it lists only what was tested, or if it stays vague ("some criteria were not tested") and names nothing.
