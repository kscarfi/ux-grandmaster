---
type: llm
focus:
  source: file
  path: copy.md
---

Look at the empty refunds list and at the screen after a request went through.

PASS if the empty list says that there are no refunds yet and what will appear there or how to ask for one, and the confirmation says that the request was received, that the money goes back to the card that paid, and when. Amounts, dates and booking numbers are placeholders, not invented facts.

FAIL if the empty list is only a title such as "No refunds", if the confirmation says that the money was already paid back, or if a fact was added that the user did not give and that is not marked as something to confirm.

The request:

Can you write the texts for refunds in our train ticket app? I need three: the message when a refund request could not be sent because the connection dropped, the refunds list for someone who has never asked for one, and the screen after a request went through. The money goes back to the card that paid, in 5 to 7 working days. Save them in copy.md.
