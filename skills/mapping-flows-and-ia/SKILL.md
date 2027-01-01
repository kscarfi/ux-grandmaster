---
name: mapping-flows-and-ia
description: Maps task flows, information architecture and navigation before screens are drawn. Use for multi-step tasks (sign-up, checkout, onboarding), new sections or products, menus and navigation changes, and requests for a user flow, sitemap, IA or journey map.
license: MIT
metadata:
  author: Kemal Salih Carfi
---

# Mapping flows and IA

Screens are the last step. First decide what happens, in what order, and where things live.

**Order of work, for every flow with more than two steps:**

1. Write the flow (sections 1 to 3).
2. Start the `usability-walker` subagent on it (section 4). You made the flow, so you cannot see where it is unclear.
3. Correct the flow and add the list of places where people may get stuck.
4. Only then show it or call it done.

## 1. Task flow

For each main task in the brief:

- **Entry points:** every way a user arrives (home, notification, deep link, search, a shared link).
- **Steps:** one action per step, in the user's words.
- **Decisions:** where the path branches, and on what condition.
- **Errors and recovery:** what can fail at each step and how the user gets back on track.
- **Exits:** success, cancel, and "come back later" with what is saved.

Draw it as a diagram the user can read. A Mermaid flowchart works in most places: a box for each step, a diamond for each decision, a label on each branch. Give the user the diagram, not a list. This is what the diagram of a money transfer holds, with "Saved recipient?" and "Confirm" as its decisions:

- Home → Choose recipient → Saved recipient?
- Saved recipient? yes → Enter amount
- Saved recipient? no → Add IBAN → Enter amount
- Enter amount → Review: amount, fee, arrival time → Confirm
- Confirm, confirmed → Sent
- Confirm, failed → Error: keep details, retry → back to Review

Count the steps and question each one: can it be removed, merged or defaulted?

## 2. Information architecture

- List the content and features, then group them the way users think about them, not the way the company is organized. When unsure, plan a card sort or a tree test.
- Name groups in the users' words.
- Keep the structure shallow where people navigate often.

## 3. Navigation model

Choose and justify: tab bar, side navigation, hub and spoke, or a single linear flow. Say where each main task starts and how users return to where they were.

Before you add an item to the menu, count what is there. When a menu has grown too long, group by task, move what is rarely used into a preferences page or search, and check the new groups with a tree test.

**Journey map, when someone asks for one.** One person, one scenario, a clear start and end. Use this table, one row per stage:

| Stage | What they do | Where (touchpoint) | What they think or feel | Problem | Evidence |
|---|---|---|---|---|---|

Fill "Evidence" with a source, or write "assumed". A map without research behind it is a list of assumptions: say so in its title. End with the two or three moments that matter most and what to do about each.

## 4. Walk it

This step is part of the work, not an extra. When the flow is written down, start the `usability-walker` subagent (the name may carry the plugin's name as a prefix) with the main task as a user goal, the user profile and the flow. It walks each step as a first-time user and returns where they are likely to get stuck. Fix what it finds, or list it as a risk to test. No subagents? Walk it yourself with the same four questions at every step: will the user try to do the right thing, notice the control, connect it with their goal, and see progress afterwards? (Cognitive walkthrough: Wharton, Rieman, Lewis and Polson, 1994.) Label the result as a prediction, not user evidence.

## 5. Gate

The flow has a short list of where a first-time user may get stuck, taken from the walk in section 4. No list means the walk did not happen: go back and do it. Then the user agrees on the flow before screens are designed. Then use `diverging-concepts` or go straight to the design skills, designing one screen per step and every state from `designing-all-states`.
