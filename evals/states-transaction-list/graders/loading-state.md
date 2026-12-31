---
type: regex
target:
  source: file
  path: transactions.html
pattern: '(?:\baria-busy\s*=\s*["'']?true|\b(?:skeleton|spinner|shimmer|loader)\b|role\s*=\s*["'']?progressbar|<progress\b|(?<![a-z])(?:is)?loading(?!\s*=(?!=)|\w|["'']?\s*:\s*["''](?:lazy|eager))|\b(?:fetching|getting) your\b)(?<!<!--(?:(?!-->)[\s\S])*)(?<!(?<!\w)/\*(?:(?!\*/)[\s\S])*)(?<!(?:[\s;{}(),>])//[^\n]*)'
flags: i
---
