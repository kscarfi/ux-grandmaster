---
type: regex
target:
  source: file
  path: landing.html
pattern: '(?<!<!--(?:(?!-->)[\s\S])*)<label\b[^>]*\bfor\s*=\s*["'']?([\w:.-]+)[^>]*>(?!\s*</label>)[\s\S]*<input\b(?=[^>]*email)[^>]*\bid\s*=\s*["'']?\1(?![\w:.-])|<input\b(?=[^>]*email)[^>]*\bid\s*=\s*["'']?([\w:.-]+)[\s\S]*(?<!<!--(?:(?!-->)[\s\S])*)<label\b[^>]*\bfor\s*=\s*["'']?\2(?![\w:.-])[^>]*>(?!\s*</label>)|(?<!<!--(?:(?!-->)[\s\S])*)<label\b[^>]*>(?:(?!</label>)[\s\S])*<input\b(?=[^>]*email)|(?<!<!--(?:(?!-->)[\s\S])*)<input\b(?=[^>]*email)[^>]*\baria-label(?:ledby)?\s*=\s*["''][^"'']'
flags: i
---
