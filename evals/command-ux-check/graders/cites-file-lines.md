---
type: regex
target:
  source: file
  path: ux-review.md
pattern: '^(?![\s\S]*(?:\b(?:Add)?Expenses?\.tsx[`*"\])]*(?:\([^)\n]*\))?(?::|#L)|(?<=\|\s*lines?\s*\|[\s\S]*\b(?:Add)?Expenses?\.tsx[`*"]*\s*\|\s*)(?=[\d, –-]+\|))(?!(?:[1-9]|[12]\d|3[0-5])(?!\d)(?<!\bAddExpense\.tsx(?:(?!\.tsx)[\s\S])*3[3-5])(?:[-–]L?(?:[1-9]|[12]\d|3[0-5])(?!\d)(?<!\bAddExpense\.tsx(?:(?!\.tsx)[\s\S])*3[3-5]))?(?![\w%]|\.\d|[-–]L?\d|\s*px|\s+(?:issues?|problems?|findings?)\b))\d+(?:[-–]L?\d+)?(?![\w%]|\.\d|[-–]L?\d|\s*px|\s+(?:issues?|problems?|findings?)\b))(?:[\s\S]*?(?:\b(?:Add)?Expenses?\.tsx[`*"\])]*(?:\([^)\n]*\))?(?::|#L)|(?<=\|\s*lines?\s*\|[\s\S]*\b(?:Add)?Expenses?\.tsx[`*"]*\s*\|\s*)(?=[\d, –-]+\|)|(?<=\b(?:Add)?Expenses?\.tsx(?:(?!\.(?:[jt]sx?|css|html|json|md)\b)[\s\S])*)\b(?:lines?|L)\s*(?![\d–-]+\s+(?:of|in)\s+[`*"\[(]*(?:[\w-]+/)*[\w-]+\.\w)|\blines?\s+(?=[\d–-]+(?:(?:,| and) \d+)*\s+(?:of|in)\s+[`*"\[(]*(?:[\w-]+/)*(?:Add)?Expenses?\.tsx)(?!3[3-5]\b[^\n]{0,20}\bAddExpense))(?:[1-9]|[12]\d|3[0-5])(?!\d)(?<!\bAddExpense\.tsx(?:(?!\.tsx)[\s\S])*3[3-5])(?:[-–]L?(?:[1-9]|[12]\d|3[0-5])(?!\d)(?<!\bAddExpense\.tsx(?:(?!\.tsx)[\s\S])*3[3-5]))?(?![\w%]|\.\d|[-–]L?\d|\s*px|\s+(?:issues?|problems?|findings?)\b)){2}'
flags: i
---
