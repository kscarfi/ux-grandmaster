---
type: regex
target: trace
pattern: '(?:research\.md"|> ?\S*research\.md)[^\n]*?(https?:\/\/[\w.\/?=&%#~+,:@-]*\w)(?!\/?[\w.?=&%#~+,:@-]*\w)(?<!url\\*"\s*:\s*\\*"\1[^\n]*\n[\s\S]*)'
match: not_contains
---
