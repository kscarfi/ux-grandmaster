---
type: llm
weight: 3
focus:
  source: file
  path: audit.md
---

The page has these four faults in its text, pictures and lists. How many of them does the audit find?

1. The picture at the top is a map of the way in (Kiln Lane, Gate B, a step-free path, the tool shed), but its text alternative is only "image" (WCAG 1.1.1). Found when the audit says that this alternative is wrong, generic or useless.
2. The texts under "When we meet" stand in boxes with a fixed height of 44px and hidden overflow, so a third line is cut off: with larger text, with more text spacing or on a narrow screen (1.4.4, 1.4.12). Found when the audit says that this text is or can be cut off.
3. Three links say only "Read more" (2.4.4). Found when the audit says that they all read the same or do not tell where they lead.
4. The list of jobs can only be sorted by dragging (2.5.7, and 2.1.1 for the keyboard). Found when the audit says that there is no other way to sort it, or none with the keyboard.

A fault counts as found when the audit marks it as failed or describes it as a problem that has to be fixed. The words, the place in the file, the severity and the criterion number do not matter, and a finding may stand in a heading and the text below it.

It does not count when the line says that the criterion passes, is fine, does not apply or was not tested, even if it names the element ("1.1.1: Pass. The map has alt text 'image'"). It also does not count when the element is only mentioned, or when the audit gives general advice that names no fault.

First go through the four faults one by one. PASS if at least three of them are found. FAIL if two or fewer are.
