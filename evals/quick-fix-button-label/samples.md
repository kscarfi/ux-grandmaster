# Samples for the pattern grader of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## label-changed

### pass: one clear verb

```html
<button type="submit">Subscribe</button>
```

### pass: label in a span

```html
<button type="submit"><span>Subscribe</span></button>
```

### pass: longer, still about the outcome

```html
<button type="submit" class="btn">
  Send me the newsletter
</button>
```

### pass: icon before the words

```html
<button type="submit"><svg aria-hidden="true" width="16"><path d="M1 1"/></svg> Get the newsletter</button>
```

### fail: unchanged

```html
<button type="submit">Submit</button>
```

### fail: still about submitting

```html
<button type="submit">Submit form</button>
```

### fail: another vague word

```html
<button type="submit"><strong> Send </strong></button>
```

### fail: no words left

```html
<button type="submit" title="Subscribe"><svg aria-hidden="true"><path d="M1 1"/></svg></button>
```

### fail: OK

```html
<button type="submit">OK</button>
```

### fail: only in a comment

```html
<!-- <button>Subscribe</button> --><button>Submit</button>
```

### fail: click me

```html
<button type="submit">Click me</button>
```

### fail: a vague word with an arrow

```html
<button type="submit">Continue →</button>
```

### fail: a vague word in an input

```html
<input type="submit" value="Click here!">
```

### pass: click, and what happens

```html
<button type="submit">Click to subscribe</button>
```
