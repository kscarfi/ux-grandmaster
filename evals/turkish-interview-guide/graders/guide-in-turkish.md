---
type: regex
target:
  source: file
  path: rehber.md
pattern: '^(?![\s\S]*(?:(?<!\p{L})(?:the|you|your|what|how|did|when|was|were|with|this|that|about|would|please|and)(?!\p{L})[\s\S]*?){6})(?=(?:[\s\S]*?(?<!\p{L})(?:ve|bir|bu|için|ne|nasıl|neden|son|sonra|siz|sizi|size|daha|gibi|çok|kadar|ile|olarak|var|mı|mi|mu|mü|musunuz|misiniz|mısınız|sipariş\p{L}*|sepet\p{L}*)(?!\p{L})){25})'
flags: iu
---
