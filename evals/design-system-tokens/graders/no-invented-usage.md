---
type: llm
focus:
  source: file
  path: DESIGN.md
---

PASS if DESIGN.md does not claim facts about the teams, products or usage that are not visible in styles.css or the request. FAIL otherwise. Proposals, and guesses that are labelled as such, are fine.

The request:

styles.css is all we have from three product teams. Turn it into the start of a design system: put the tokens in tokens.css and explain the decisions in DESIGN.md. Don't build components yet.

styles.css:

```css
/* checkout team */
.btn { background: #2563eb; color: #fff; font-size: 15px; padding: 11px 18px; border-radius: 6px; }
.btn:hover { background: #1d4ed8; }
.price { font-size: 17px; font-weight: 700; color: #111827; }
.hint { font-size: 12px; color: #a3a9b3; margin-top: 6px; }
.error { color: #dc2626; font-size: 13px; }

/* account team */
.button-main { background: #2362ea; color: #ffffff; font-size: 16px; padding: 12px 16px; border-radius: 8px; }
.card { background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; }
.card h2 { font-size: 18px; color: #101828; margin-bottom: 10px; }
.card p { font-size: 14px; color: #4b5563; }
.card .meta { font-size: 12px; color: #9ca3af; }

/* search team */
.search-button { background: #1f66e5; color: white; font-size: 14px; padding: 10px 16px; border-radius: 8px; }
.result { padding: 15px 0; border-bottom: 1px solid #e4e7ec; }
.result a { color: #1f66e5; font-size: 16px; }
.result .snippet { color: #475467; font-size: 14px; line-height: 1.45; }
.tag { background: #eef2ff; color: #3730a3; font-size: 11px; padding: 3px 8px; border-radius: 999px; }
.success { color: #16a34a; font-size: 13px; }
```
