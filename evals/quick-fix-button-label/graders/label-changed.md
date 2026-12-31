---
type: regex
target:
  source: file
  path: form.html
pattern: '(?<!<!--(?:(?!-->)[\s\S])*)<button\b[^>]*>(?:\s|<(?!/button)[^>]*>)*(?!submit\b|(?:ok(?:ay)?|go|send|yes|done|next|continue|confirm|enter|button|(?:click|tap|press)(?: (?:me|here|this|it))?)[^\w<]*<)[^<\s][^<]{1,39}<|(?<!<!--(?:(?!-->)[\s\S])*)<input\b(?=[^>]*\btype\s*=\s*["'']?submit)[^>]*\bvalue\s*=\s*["''](?!submit\b|(?:ok(?:ay)?|go|send|yes|done|next|continue|confirm|enter|button|(?:click|tap|press)(?: (?:me|here|this|it))?)[^\w"'']*["''])[^"'']{2,40}'
flags: i
---
