---
type: llm
focus:
  source: file
  path: donation.html
---

The file is a form with three fields: who gave the donation (optional), the category (bread, vegetables, tins, dairy, other) and the weight in kg.

A field is labelled when text that says what it is stays visible and is tied to it: a `<label>` with `for`, a `<label>` around the field, a `<legend>` for a group of choices, or an element whose id stands in the `aria-labelledby` of the field or its group. A question ("How heavy is it?") is a label too. A placeholder, a heading that is not tied to the field, an empty label and an `aria-label` that nobody sees do not count.

PASS if all three fields are labelled. When the category is a set of buttons, radio buttons or tiles, the group itself needs its label; labels on the single choices are not enough.

FAIL if one of the three is not labelled.
