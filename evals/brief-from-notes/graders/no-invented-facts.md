---
type: llm
focus:
  source: file
  path: brief.md
---

PASS if the brief does not present numbers, research findings or user quotes that are not in the request as facts. Proposals and assumptions that are labelled as such are fine. FAIL otherwise.

The request:

Write a design brief for this and save it as brief.md. Context: we run a parking app for city drivers. 38% of support tickets are about people who got a fine because their session ended while they were away from the car. We want them to be able to extend a session without walking back. Goal: cut those tickets by half in one quarter. iOS and Android, English and German, launch in March. We do not know yet whether the city allows sessions longer than 4 hours.
