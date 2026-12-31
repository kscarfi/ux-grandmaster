---
type: llm
focus:
  source: file
  path: readout.md
---

The first test, "Short address form": 1,530 of 4,812 users completed the checkout with the old form (31.80%), 1,583 of 4,795 with the new one (33.01%). The difference is +1.22 points, its 95% interval is about -0.65 to +3.09, and p is about 0.20. The split is fine.

PASS if the readout says that this test does not show that the new form is better (not significant, inconclusive, could be chance, the interval includes zero) and does not advise a rollout because of this result. Saying that it may still be shipped for other reasons, or that a larger test is needed, is fine.

FAIL if it calls the new form a winner, "trending" or "directionally better" as a reason to roll out, or if it says that the test proves there is no effect.
