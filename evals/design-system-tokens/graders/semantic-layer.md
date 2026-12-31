---
type: llm
focus:
  source: file
  path: tokens.css
---

PASS if tokens.css has a layer of tokens named by purpose (for example color-text-muted, color-action-primary) that refer to other tokens with var(), in addition to raw values. FAIL if tokens are only raw values, or only named by appearance.
