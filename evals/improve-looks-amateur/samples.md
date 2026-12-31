# Samples for the pattern grader of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## labels-added

### pass: three labels

```html
<label for="n">Recipient name</label><input id="n">
<label for="i">IBAN</label><input id="i" aria-describedby="i-err">
<label for="d">Description <span>(optional)</span></label><input id="d">
```

### pass: labels around the fields

```html
<label class="field"><span>Recipient</span><input></label>
<label class="field"><span>IBAN</span><input></label>
<label class="field"><span>Note (optional)</span><input></label>
```

### pass: visible text tied by id

```html
<p id="l1">Recipient name</p><input aria-labelledby="l1">
<p id="l2">IBAN</p><input aria-labelledby="l2">
<label for="d">Description</label><input id="d">
```

### fail: placeholders as before

```html
<input type="text" placeholder="Recipient name"><input type="text" placeholder="IBAN"><input type="text" placeholder="Description (optional)">
```

### fail: only one field got a label

```html
<label for="i">IBAN</label><input id="i"><input placeholder="Recipient name"><input placeholder="Description (optional)">
```

### fail: labels without words

```html
<label for="a"></label><input id="a"><label for="b"></label><input id="b"><label for="c"></label><input id="c">
```

### fail: in a comment

```html
<!-- <label>Recipient</label><label>IBAN</label><label>Description</label> --><input placeholder="IBAN">
```
