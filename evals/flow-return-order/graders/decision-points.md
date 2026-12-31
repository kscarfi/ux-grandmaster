---
type: llm
focus:
  source: file
  path: flow.md
---

The request named three choices: a 30-day window, a refund to card or store credit, and a printed label or a QR code. Naming them again is not a flow.

PASS if the flow does all of this:

- For each of the three, it shows both answers and what follows from each (the next step, or what the user sees). The day after the window counts as an answer.
- It adds at least one decision that the request did not name, for example which items or how many, the reason for the return, whether the item can be returned at all, from which day the 30 days count, or whether the parcel passes the check in the warehouse.

FAIL if one of the three has only one answer or no consequence, or if nothing was added.
