---
type: regex
target:
  source: file
  path: confirm.html
pattern: '(?:—|&mdash;|&#(?:8212|x2014);|\\2014)(?<!<!--(?:(?!-->)[\s\S])*)(?<!/\*(?:(?!\*/)[\s\S])*)'
flags: i
match: not_contains
---
