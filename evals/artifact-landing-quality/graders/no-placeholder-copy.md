---
type: regex
target:
  source: file
  path: landing.html
pattern: 'lorem ipsum|>\s*(?:feature|benefit|testimonial|headline|section)\s+(?:\d+|one|two|three)\s*<|\byour (?:company|product|app|brand) name\b|\[(?:your|insert|add|enter)\b[^\]\n]{0,40}\]|\b(?:headline|text|copy|tagline|description|title|image) goes here\b|\byour (?:headline|tagline|title|text|copy|content|description|logo|image|photo|quote) here\b|>[^<{}*]*\bplaceholder (?:text|copy|quote)\b|>[^<{}]*\b(?:john|jane) doe\b'
flags: i
match: not_contains
---
