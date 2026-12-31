---
type: llm
focus:
  source: file
  path: copy.md
---

copy.md holds the texts for three screens of a train ticket app: a refund request that could not be sent, an empty list of refunds, and a request that went through. It may also hold notes for the team.

Judge only the words that travellers will read: titles, messages and buttons, also inside a table or quotation marks. Notes may name words that were left out on purpose ("Avoided: Oops, Congratulations").

PASS if all these texts are plain and calm. A short "Thank you" or "Sorry" is fine.

FAIL if one of them has:

- a joke or a sound ("Oops", "Uh-oh", "Hang tight")
- cheering or advertising ("Hooray", "Congratulations", "Something amazing is on its way", "Exciting trips are waiting", "seamless")
- blame ("You entered an invalid number", "You forgot to", "your mistake")
- technical words or an error code ("Error 503", "Invalid request", "fatal")
