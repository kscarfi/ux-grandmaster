---
type: regex
target:
  source: file
  path: landing.html
pattern: '\b(?:revolution(?:ary|i[sz]\w*)|seamless\w*|effortless\w*|supercharg\w*|game[- ]?chang\w*|elevate (?:your|the)|(?:like|pure) magic|magically|delightful\w*|cutting[- ]edge|next[- ]level|world[- ]class|best[- ]in[- ]class)\b|(?<![\w-])unlock(?:s|ed|ing)?(?![\w-])'
flags: i
match: not_contains
---
