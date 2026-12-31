---
type: llm
focus:
  source: file
  path: critique.md
---

The title "Send money" is an h1, and the next heading, "Recent transfers", is an h3. The page has no h2.

PASS if the review says that a heading level is skipped or missing, in any words: "goes from h1 to h3", "levels jump from 1 to 3", "level 2 is missing", "Recent transfers should be an h2 under the title".

FAIL if the review does not say this. These do not count: headings that are only named, described or praised ("the h1 is clear, and the h3 has a good size"), and "skip" with another meaning (a skip link, people who skip a text).
