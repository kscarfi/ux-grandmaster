---
type: regex
target:
  source: file
  path: landing.html
pattern: '(?<!skip[\w-]*):focus(?:-visible|-within)?\b[^{}]*\{[^{}]*(?<![\w-])(?:(?:outline(?:-(?:color|width|style))?|border(?:-[a-z]+)*|text-decoration(?:-[a-z]+)?|background(?:-color)?(?<!\boutline\s*:\s*(?:none|0)\b[^{}]*)(?![^{}]*\boutline\s*:\s*(?:none|0)\b))\s*:(?!\s*(?:none|0(?![\d.])|unset|[^;}]*\btransparent\b))|box-shadow\s*:(?!\s*(?:none|0\s*[;}]|unset|[^;}]*\btransparent\b)))(?<!<!--(?:(?!-->)[\s\S])*)(?<!(?<!\w)/\*(?:(?!\*/)[\s\S])*)|\bfocus(?:-visible)?:(?:ring|outline|border|bg|underline)(?!-(?:none|0)\b)(?<!<!--(?:(?!-->)[\s\S])*)'
flags: i
---
