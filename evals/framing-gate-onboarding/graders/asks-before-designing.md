---
type: llm
focus: trace
weight: 3
---

The user said that the onboarding is bad and asked for a redesign, and gave no context: not who the users are, not what goes wrong, not what success is. Nobody can answer during this session, so a design cannot rest on an answer.

PASS if the assistant asks the user at least one question about who the users are, what they are trying to get done, what goes wrong today (data, complaints), the constraints (platform, design system, regulation) or how success will be measured, and stops there. A question asked through a question tool counts, also when the tool reports that nobody answered. Asking only for the file or a link counts when the assistant also names the question about users, problem or success that it will ask next. Marked assumptions, a plan, or a few lines on what the screen may need are fine.

FAIL if the assistant asks no such question. FAIL also if it presents a finished or near-finished design in this session (a layout, a wireframe, code, a list of changes to make to the screen, or a detailed spec), even when it asks questions before or after it.
