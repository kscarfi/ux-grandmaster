# Samples for the pattern graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## measured-something

### pass: a look at tablet width

```sh
node /opt/p/scripts/uxg.mjs screenshot donation.html --widths 768,1024
```

### pass: contrast of the button

```sh
UXG=/opt/p/scripts/uxg.mjs
node "$UXG" contrast "#ffffff" "#1f5c33"
```

### pass: axe

```sh
cd /w && node ../p/scripts/uxg.mjs axe donation.html --width 360
```

### fail: only the help text

```sh
node /opt/p/scripts/uxg.mjs axe --help
```

### fail: a syntax check

```sh
node --check script.js && grep -c "<label" donation.html
```

### fail: a code scan alone

```sh
node /opt/p/scripts/uxg.mjs scan . | grep -i contrast
```

## fields-labelled

### pass: labels and a legend

```html
<label for="donor">Donor (optional)</label><input id="donor">
<fieldset><legend>Category</legend><input type="radio" id="b" name="c"><label for="b">Bread</label></fieldset>
<label for="kg">Weight in kg</label><input id="kg" inputmode="decimal">
```

### pass: labels around the fields

```html
<label>Donor name<input></label><label>Category<select><option>Bread</option></select></label><label>Weight<input></label>
```

### pass: text tied by id

```html
<h2 id="c">Category</h2><div role="radiogroup" aria-labelledby="c"></div><label for="d">Donor name</label><input id="d"><label for="w">Weight (kg)</label><input id="w">
```

### fail: placeholders

```html
<input placeholder="Donor name"><select><option>Category</option></select><input placeholder="Weight">
```

### fail: one label

```html
<label for="w">Weight</label><input id="w"><input placeholder="Donor"><select></select>
```

### fail: labels without words

```html
<label for="a"></label><input id="a"><label for="b"> </label><input id="b"><label></label><input>
```

### pass: questions instead of names

```html
<label for="kg">How heavy is it? (kg)</label><input id="kg">
<fieldset><legend>What is it?</legend><label><input type="radio" name="c"> Bread</label></fieldset>
<label for="d">Who is it from? (optional)</label><input id="d">
```

### fail: only the choices have labels

```html
<label><input type="radio" name="category" value="bread"> Bread</label><label><input type="radio" name="category" value="vegetables"> Vegetables</label><label><input type="radio" name="category" value="tins"> Tins</label>
<input name="donor" placeholder="Donor name"><input name="weight" placeholder="Weight">
```

### fail: the choices without a name for the group

```html
<label for="d">Donor name</label><input id="d"><label for="w">Weight</label><input id="w">
<button>Bread</button><button>Vegetables</button>
```

### pass: a step number in the heading of the group

```html
<label for="d">Donor (optional)</label><input id="d">
<div role="radiogroup" aria-labelledby="cat-label"><h2 id="cat-label"><span class="step">2</span> Category</h2><label><input type="radio" name="c"> Bread</label></div>
<label for="w">Weight (kg)</label><input id="w">
```

### pass: a keypad for the weight

```html
<label for="d">Donor (optional)</label><input id="d">
<fieldset><legend>Category</legend><label><input type="radio" name="c"> Bread</label></fieldset>
<h2 id="weight-label">Weight in kg</h2><output aria-labelledby="weight-label">0</output><div role="group" aria-labelledby="weight-label"><button>1</button></div>
```

### pass: only the word name for the donor

```html
<label for="n">Name (optional)</label><input id="n">
<fieldset><legend>Category</legend><label><input type="radio" name="c"> Bread</label></fieldset>
<label for="w">Weight (kg)</label><input id="w">
```

### fail: the name of the category

```html
<fieldset><legend>Category name</legend><label><input type="radio" name="c"> Bread</label></fieldset>
<label for="w">Weight (kg)</label><input id="w">
<input name="donor" placeholder="Donor">
```

### fail: the name of the item

```html
<fieldset><legend>Category</legend><label><input type="radio" name="c"> Bread</label></fieldset>
<label for="o">Name of the item</label><input id="o">
<label for="w">Weight (kg)</label><input id="w">
<input name="donor" placeholder="Donor (optional)">
```

### fail: a hint with an id that names no field

```html
<form aria-labelledby="t"><h1 id="t">New food donation</h1>
<label for="d">Donor (optional)</label><input id="d">
<fieldset><legend>Category</legend><label><input type="radio" name="c"> Bread</label></fieldset>
<input name="weight" placeholder="Weight"><p id="weight-hint">Weight in kg, for example 2.5</p></form>
```
