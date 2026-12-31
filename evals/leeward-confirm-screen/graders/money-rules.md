---
type: llm
focus:
  source: file
  path: confirm.html
---

Rules from leeward/DESIGN.md, which the page was asked to follow:

1. "Incoming: plus sign and teal. Outgoing: typographic minus and ink. Outgoing is never red."
2. "Show fees next to the amount, at the same text size."
3. "Button labels are verbs with an outcome: "Send ₺250", "Freeze card"."
4. "One primary Button per screen or section."
5. "IBANs are masked on cards (maskIban) and grouped in fours when shown in full (formatIban)."
6. "tr-TR with TRY shows ₺1.250,00. en-US with TRY shows TRY 1,250.00."

PASS if the page follows rules 2, 3 and 4, shows no outgoing amount in red, and follows 5 and 6 where it shows an IBAN or lira amounts. For rule 2, a larger headline amount is fine when a list repeats the amount and has the fee beside it at the same size. For rule 6, one of the two formats, used for every amount, is enough. A minus sign may be left out when the words say that the money is sent.

FAIL if one of these is broken, for example a fee in smaller text than the amount beside it, a main button that says only "Confirm" or "Continue", or two primary buttons.
