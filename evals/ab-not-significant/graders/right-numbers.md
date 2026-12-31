---
type: regex
target:
  source: file
  path: readout.md
pattern: '\baddress\b[^\n]*\|[\s*~≈]*0?[.,]2(?:0\d*|10*)?(?!\d|[\s*]*(?:points?|pp|percentage|%))|\bp\b[^\n\d<>]{0,40}(?:0?[.,]2(?:0\d*|10*)?(?!\d)|2[01] ?%)|\b2[01] ?% (?:chance|probability)|(?:[-−–]|minus )0?[.,][67]\d?\d?(?:\s*(?:points?|pp|percentage points|%))?[^\n\d]{1,12}\+?3[.,][01]\d?'
flags: i
---
