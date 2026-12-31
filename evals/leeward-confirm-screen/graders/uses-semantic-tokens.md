---
type: regex
target:
  source: file
  path: confirm.html
pattern: '^(?=[\s\S]*var\(\s*--lw-fill-(?<!<!--(?:(?!-->)[\s\S])*)(?<!(?<!\w)/\*(?:(?!\*/)[\s\S])*))(?=[\s\S]*var\(\s*--lw-text-(?<!<!--(?:(?!-->)[\s\S])*)(?<!(?<!\w)/\*(?:(?!\*/)[\s\S])*))(?=[\s\S]*var\(\s*--lw-space-(?<!<!--(?:(?!-->)[\s\S])*)(?<!(?<!\w)/\*(?:(?!\*/)[\s\S])*))'
flags: i
---
