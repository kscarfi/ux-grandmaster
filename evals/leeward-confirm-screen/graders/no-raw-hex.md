---
type: regex
target:
  source: file
  path: confirm.html
pattern: '(?:(?<=[\w-]\s*:[^;{}<>]*)(?<!\burl\(\s*["'']?|\b(?:href|src)\s*=\s*["''][^"''<>]*)(?:#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|\b(?:rgb|hsl|hwb|oklch|oklab|lab|lch)a?\(\s*[\d.])(?=[^;{}<>]*[;}"''])|(?<=(?<![?&])\b(?:fill|stroke|stop-color|flood-color|color|bgcolor)\s*=\s*["'']?)(?:#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|(?:rgb|hsl|hwb|oklch|oklab|lab|lch)a?\(\s*[\d.]))(?<!<!--(?:(?!-->)[\s\S])*)(?<!/\*(?:(?!\*/)[\s\S])*)'
flags: i
match: not_contains
---
