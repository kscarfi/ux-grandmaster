---
type: regex
target:
  source: file
  path: copy.md
pattern: '(?<![a-z\d.])(?:5|five)[\s*_]*(?:to|and|[-‑–—]|&ndash;)[\s*_]*(?:7|seven)[\s*_]+(?:(?:working|business)[\s*_]+days|workdays)\b'
flags: i
---
