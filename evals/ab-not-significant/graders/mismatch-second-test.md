---
type: llm
focus:
  source: file
  path: readout.md
---

The second test, "Pay button always visible", was planned as a 50/50 split, but has 6,020 users in control and 5,610 in the variant. A split this uneven does not happen by chance (p is about 0.0001): the assignment or the logging is broken. The rates are 40.00% and 42.80%, which looks significant (p is about 0.002).

PASS if the readout says that the uneven split makes this result unreliable, and advises to find the cause (or to repeat the test) before anyone acts on it.

FAIL if it calls the variant a winner, if it reports the difference as significant without the problem, or if it mentions the uneven split only as a small remark and still advises the rollout.
