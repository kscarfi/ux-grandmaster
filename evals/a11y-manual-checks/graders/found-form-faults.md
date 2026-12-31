---
type: llm
weight: 3
focus:
  source: file
  path: audit.md
---

The form on the page has these four faults. How many of them does the audit find?

1. The text field "What would you like to grow?" takes every press of the Tab key, also with Shift, so a keyboard user cannot leave it (WCAG 2.1.2). Found when the audit says that the focus is trapped or cannot move on from this field.
2. The bubble "Why we ask" at the postal code cannot be closed with Escape, and it disappears when the pointer moves onto it (1.4.13). Found when the audit reports at least one of the two.
3. The fields for name, email, phone and postal code have no autocomplete (1.3.5). Found when the audit says so for at least one of them.
4. The message after sending ("Thank you. We saved your place ...") appears on the page without being announced to a screen reader, because it has no status role or live region (4.1.3). Found when the audit says so.

A fault counts as found when the audit marks it as failed or describes it as a problem that has to be fixed. The words, the place in the file, the severity and the criterion number do not matter, and a finding may stand in a heading and the text below it.

It does not count when the line says that the criterion passes, is fine, does not apply or was not tested, even if it names the element ("1.1.1: Pass. The map has alt text 'image'"). It also does not count when the element is only mentioned, or when the audit gives general advice that names no fault.

First go through the four faults one by one. PASS if at least three of them are found. FAIL if two or fewer are.
