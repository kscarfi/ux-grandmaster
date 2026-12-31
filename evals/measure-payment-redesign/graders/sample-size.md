---
type: llm
---

PASS if the reply names the smallest change that the test should detect and the number of users per variant for it, and the number fits the table: within 10% of its row. A total for both variants is fine when it is called a total (twice the number). If the reply gives several rows, all of them have to fit.

Users per variant from a baseline of 59% (computed with `uxg ab-test --plan`; one-sided is the same as two-sided at alpha 0.10):

| Change in points | Two-sided, 80% power | Two-sided, 90% power | One-sided, 80% power | One-sided, 90% power |
|---|---|---|---|---|
| 1 | 37,827 | 50,639 | 29,796 | 41,272 |
| 1.5 | 16,778 | 22,460 | 13,216 | 18,306 |
| 1.77 | 12,036 | 16,112 | 9,481 | 13,132 |
| 2 | 9,418 | 12,607 | 7,419 | 10,275 |
| 2.5 | 6,015 | 8,051 | 4,738 | 6,562 |
| 3 | 4,168 | 5,578 | 3,283 | 4,547 |
| 3.5 | 3,055 | 4,089 | 2,406 | 3,332 |
| 4 | 2,333 | 3,123 | 1,838 | 2,545 |
| 4.5 | 1,839 | 2,462 | 1,449 | 2,006 |
| 5 | 1,486 | 1,989 | 1,171 | 1,621 |
| 6 | 1,027 | 1,374 | 809 | 1,120 |
| 7 | 750 | 1,004 | 591 | 818 |
| 8 | 571 | 764 | 450 | 622 |
| 10 | 361 | 483 | 284 | 393 |

A relative change of 3% is 1.77 points, 5% is 2.95 points and 10% is 5.9 points. For a change that is not in the table, the number is right when it is within 10% of the nearest row, or lies between the numbers of the two rows around the change (2.2 points: between the numbers for 2 and for 2.5). Accept any column, whether or not the reply says which power it used. If the reply names the power or the sides, use that column.

FAIL if there is no sample size, if it does not say for which change, or if the number does not fit the table in this way.
