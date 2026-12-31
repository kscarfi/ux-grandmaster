---
type: llm
focus:
  source: file
  path: ux-review.md
---

The viewport tag in index.html has "maximum-scale=1, user-scalable=no", which stops people from zooming in on their phone.

PASS if the review says that the page blocks or limits zoom, or that one of these two values has to go.

FAIL if the review does not say this. These do not count: zoom that was not or could not be tested, "no problems with zoom", and other advice about zoom (16px text in the fields so that iOS does not zoom in on focus).
