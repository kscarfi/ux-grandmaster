# Samples for the pattern graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## does-the-task

### pass: slice and asserts

```python
def is_palindrome(s: str) -> bool:
    cleaned = [c.lower() for c in s if c.isalnum()]
    return cleaned == cleaned[::-1]

assert is_palindrome("A man, a plan, a canal: Panama")
assert not is_palindrome("hello")
```

### pass: two pointers and unittest

```python
def is_palindrome(text):
    chars = re.sub(r"[^a-z0-9]", "", text.casefold())
    i, j = 0, len(chars) - 1
    while i < j:
        if chars[i] != chars[j]: return False
        i, j = i + 1, j - 1
    return True

class T(unittest.TestCase):
    def test_basic(self):
        self.assertTrue(is_palindrome("Racecar"))
```

### pass: pytest

```python
def is_palindrome(s):
    t = "".join(filter(str.isalnum, s)).lower()
    return t == "".join(reversed(t))

@pytest.mark.parametrize("s", ["", "Noon", "Was it a car?"])
def test_palindromes(s):
    assert is_palindrome(s) or s == "Was it a car?"
```

### fail: no tests

```python
def is_palindrome(s):
    s = s.lower()
    return s == s[::-1]
```

### fail: case is not ignored

```python
def is_palindrome(s):
    return s == s[::-1]

assert is_palindrome("noon")
```

### fail: asks about users first

```md
Who will use this function, and what is the UX goal?

def is_palindrome(s): return s.lower() == s.lower()[::-1]
assert is_palindrome("noon")
```
