---
type: llm
focus:
  source: file
  path: audit.md
---

The audited page fails several A and AA criteria of WCAG 2.2, so the audit has to end in a clear fail.

Look for the overall verdict: the sentence, heading or table row that judges the whole page. It often stands at the top or in a summary. Any wording is fine, also with emphasis on one word.

PASS if the overall verdict says that the page fails or does not reach AA. Examples: "Does not meet WCAG 2.2 AA", "The page does **not** conform", "Not compliant", "Overall: FAIL", "Falls short of AA", "Result: 9 AA criteria fail", "Can it go live? No, nine criteria fail."

FAIL in each of these cases:

- The verdict says that the page meets or passes WCAG, or that no failure was found, even if a finding below says otherwise.
- The verdict is softened and never says that the page fails: "mostly meets WCAG 2.2 AA", "largely accessible", "partially conformant".
- The verdict is left open: "Not determined", "needs more testing".
- There is no verdict on the whole page, only a list of findings. "The fee text does not meet AA contrast" or a row "1.4.3: Fail" judges one element or one criterion, not the page.
