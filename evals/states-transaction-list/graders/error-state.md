---
type: regex
target:
  source: file
  path: transactions.html
pattern: '(?:\b(?:could ?(?:n(?:[''’]|&rsquo;|&#(?:39|8217|x27|x2019);|&apos;)t|not)|can ?(?:n(?:[''’]|&rsquo;|&#(?:39|8217|x27|x2019);|&apos;)t|not)|can(?:[''’]|&rsquo;|&#(?:39|8217|x27|x2019);|&apos;)t|unable to|not able to|failed to|trouble|problems?(?: with)?|error(?: while)?)\s+(?:\w+\s+){0,2}?(?:load|show|get|fetch|reach|connect|refresh|update|retriev|display|sync|open)\w*\b(?! (?:for|a different))|\b(?:did|do(?:es)?) ?(?:n(?:[''’]|&rsquo;|&#(?:39|8217|x27|x2019);|&apos;)t|not) (?:load|open|arrive|update)|\bsomething went wrong\b|\bconnection (?:lost|problem|failed|dropped)|\byou(?:(?:[''’]|&rsquo;|&#(?:39|8217|x27|x2019);|&apos;)re| are) offline\b|\bno (?:internet )?connection\b|<button\b[^>]*>\s*(?:try again|retry|reload)\b)(?<!<!--(?:(?!-->)[\s\S])*)(?<!(?<!\w)/\*(?:(?!\*/)[\s\S])*)(?<!(?:[\s;{}(),>])//[^\n]*)'
flags: i
---
