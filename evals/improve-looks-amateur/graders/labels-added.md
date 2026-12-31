---
type: regex
target:
  source: file
  path: index.html
pattern: '^(?:(?:(?!<!--|<label\b[^>]*>(?!\s*</label>)|\baria-labelledby\s*=\s*["''][^"''])[\s\S]|<!--(?:(?!-->)[\s\S])*-->)*(?:<label\b[^>]*>(?!\s*</label>)|\baria-labelledby\s*=\s*["''][^"''])){3}'
flags: i
---
