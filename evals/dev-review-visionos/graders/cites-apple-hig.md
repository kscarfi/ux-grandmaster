---
type: regex
target:
  source: file
  path: review.md
pattern: '(?:^|[.!?]\s|[\n|])(?!(?:(?![.!?]\s)[^\n|])*\b(?:did(?:n.t| not)|could(?:n.t| not)|can(?:.t|not)|have(?:n.t| not)|was(?:n.t| not)|were(?:n.t| not)|not able to|unable to|without|never)\s+(?:\w+\s+){0,3}?(?:check|open|(?:read|reach)(?!\w*\s+(?:(?:the|a|an|its|this|that|Apple.s|HIG|visionOS|required|recommended)\s+)*(?:\d|minimum|size))|access|load|consult|verif|fetch|look|us)\w*)(?:(?![.!?]\s)[^\n|])*(?:human-interface-guidelines|Human Interface Guidelines|\bHIG\b)'
flags: i
---
