---
type: regex
target:
  source: file
  path: confirm.html
pattern: 'var\(\s*--lw-(?:color-[\w-]+|space-\d+)\s*[,)]'
flags: i
match: not_contains
---
