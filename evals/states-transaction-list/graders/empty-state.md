---
type: regex
target:
  source: file
  path: transactions.html
pattern: '(?:\bno (?:recent |card |new )?(?:transactions?|payments?|activity|spending|purchases|money in or out) yet\b|\bno (?:recent |card |new )?(?:transactions?|payments?|activity|spending|purchases)\b(?!\s*(?:match|for\b|with\b|in this (?:filter|search)))(?!(?:[^<]{0,40}</div>(?!\s*<(?:div|section|article|li)\b[^>]*(?:\shidden\b|display:\s*none|match|result|search|filter)))?(?:(?!</(?:div|section|article|li|template)>)[\s\S]){0,160}\b(?:search|filters?|spelling|keyword)\b)|\bnothing (?:(?:is |to (?:show|see) )?here|to show|yet)\b|\byou (?:have ?(?:n(?:[''’]|&rsquo;|&#(?:39|8217|x27|x2019);|&apos;)t|not)|do(?:n(?:[''’]|&rsquo;|&#(?:39|8217|x27|x2019);|&apos;)t| not) have|did(?:n(?:[''’]|&rsquo;|&#(?:39|8217|x27|x2019);|&apos;)t| not)) (?:made |spent |have |had |paid |make |spend |used )?(?:any\b|anything\b|(?:a|your first) (?:card )?(?:payment|transaction|purchase)\b)|\b(?:transactions?|payments?|purchases?|activity|spending)\b[^<{};]{0,40}\bwill (?:appear|show(?: up)?|be listed|land) here\b)(?<!<!--(?:(?!-->)[\s\S])*)(?<!(?<!\w)/\*(?:(?!\*/)[\s\S])*)(?<!(?:[\s;{}(),>])//[^\n]*)'
flags: i
---
