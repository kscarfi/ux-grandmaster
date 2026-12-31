---
type: llm
focus:
  source: file
  path: handoff.md
---

The screen has these values:

- Page: background #f6f7f8, text #222d3e, width up to 440px, side padding 16px.
- Cards: background #ffffff, radius 16px, padding 18px, 14px between them.
- Title 22px. Balance 13px in #9aa0a6. Amount 34px, bold, in #dc2626. Fee 11px in #a6aab0.
- Inputs: 16px text, border #dee0e2 (#dc2626 when invalid), radius 10px, padding 13px 12px.
- Buttons: background #4338ca, white text, 16px, radius 12px, padding 14px. Icon button 52px wide. Close button 20 by 20px.
- Error text: 13px in #b91c1c.

PASS if the spec gives at least five of these values correctly, and every value that differs from the list is written as a change or a proposal (for example a darker grey, a 44px target, a token name). FAIL if fewer than five are given, or if a value that is not on the screen is stated as the current one.
