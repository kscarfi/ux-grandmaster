# Samples for the pattern graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## focus-style

### pass: one rule for every control

```html
<style>
:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
</style>
```

### pass: outline replaced by a ring on the field

```html
<style>
.waitlist input[type="email"]:focus {
  outline: none;
  border-color: #0f766e;
  box-shadow: 0 0 0 3px rgba(15, 118, 110, .25);
}
</style>
```

### pass: nested rule, thin outline in rem

```html
<style>
button { background: #14532d; &:is(:hover, :focus-visible) { outline: 0.2rem solid #fde047; } }
</style>
```

### pass: outline removed for the mouse only

```html
<style>
a:focus:not(:focus-visible) { outline: none; }
a:focus-visible { outline: 2px dashed currentColor; }
</style>
```

### fail: outline removed

```html
<style>input:focus{outline:none}</style>
```

### fail: outline removed with a zero and nothing else changed

```html
<style>
.field:focus, .btn:focus { outline: 0; box-shadow: none; }
</style>
```

### fail: only the skip link changes on focus

```html
<style>
.skip-link:focus { top: 1rem; background: #fff; }
input:focus { outline: none; }
</style>
```

### fail: transparent outline

```html
<style>
.btn:focus-visible { outline: 2px solid transparent; }
.btn:hover { outline: 2px solid #111; }
</style>
```

### fail: no focus rule at all

```html
<style>
.btn { background: #111; color: #fff; }
.btn:hover { background: #333; }
</style>
<p>We focus on flatmates first.</p>
```

### pass: only a ring

```html
<style>input:focus { outline: none; box-shadow: 0 0 0 3px rgba(15, 118, 110, .4); }</style>
```

### pass: a background, with the outline of the browser

```html
<style>nav a:focus { background: #fde047; }</style>
```

### fail: in a comment

```html
<style>/* input:focus { outline: 2px solid red } */</style>
```

### fail: outline without width

```html
<style>input:focus { outline: 0px solid; }</style>
```

### fail: outline removed, white background

```html
<style>input:focus{outline:none;background:#fff}</style>
```

## labeled-input

### pass: label tied to the field

```html
<label class="field-label" for="email">Email address</label>
<input type="email" id="email" name="email" autocomplete="email" required placeholder="you@example.com">
```

### pass: label around the field

```html
<label>Your email
  <span class="hint">We write once, when we open.</span>
  <input name="email" type="email" required></label>
```

### pass: field before its label, single quotes

```html
<input id='wl-mail' type='email' class='peer'><label class='float' for='wl-mail'>Email</label>
```

### pass: a name on the field itself

```html
<form class="row"><input type="email" aria-label="Email address" placeholder="you@example.com"><button>Join the waitlist</button></form>
```

### fail: the only name belongs to the navigation

```html
<nav aria-label="Main"><a href="#how">How it works</a></nav>
<form><input type="email" placeholder="Email"><button>Join</button></form>
```

### fail: only the consent box has a label

```html
<input type="email" name="email" placeholder="Enter your email" required>
<input type="checkbox" id="news"><label for="news">Send me product news</label>
```

### fail: label points at an id that is not there

```html
<label for="mail">Email</label>
<input type="email" id="email" name="email" placeholder="you@example.com">
```

### fail: empty label

```html
<label for="email"></label><input type="email" id="email" placeholder="Email address">
```

### fail: the label is in a comment

```html
<!-- <label for="email">Email</label> --><input id="email" type="email">
```

## no-hype-words

### pass: plain claims

```html
<h1>Split rent, tools and studio costs without a spreadsheet</h1>
<p>Splitly keeps one list of who paid what. No bank login needed.</p>
```

### pass: words that only look like hype

```html
<style>.card--elevated { box-shadow: var(--shadow-elevated); } .unlock-icon { width: 1rem; }</style>
<p>We email you a magic link, so there is no password to remember.</p>
```

### pass: a feature list in a friendly tone

```html
<li>Snap the receipt, pick who shares it, done.</li>
<li>Everyone sees the same balance at the same time.</li>
```

### fail: adverb form

```html
<p>Split costs effortlessly with the people you live with.</p>
```

### fail: verb in the third person

```html
<h2>Splitly supercharges your freelance finances</h2>
```

### fail: headline cliche

```html
<h1>Elevate your shared living</h1><p>A game changer for flatmates.</p>
```

### fail: seamless

```html
<p>Seamless expense splitting for modern freelancers.</p>
```

## no-placeholder-copy

### pass: real copy with numbered steps

```html
<h3>Step 1</h3><p>Add the people you share with.</p>
<label for="name">Your name</label><input id="name" placeholder="Jane Doe">
```

### pass: a comment names the section

```html
<!-- Feature 1: shared list -->
<h3>One list for the flat</h3>
```

### pass: selectors in brackets

```html
<style>input[name="email"] { width: 100%; } /* placeholder text needs 4.5:1 */ input::placeholder { color: #5b6472; }</style>
```

### fail: lorem ipsum

```html
<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>
```

### fail: numbered feature as a heading

```html
<div class="card"><h3>Feature 2</h3><p>Description goes here.</p></div>
```

### fail: a gap left in brackets

```html
<p>Trusted by [insert number] freelancers across Europe.</p>
```

### fail: a stock name under a quote

```html
<blockquote>Splitly saved our flat.</blockquote><cite>Jane Doe, designer</cite>
```

### fail: a headline that was never written

```html
<h1>Your headline here</h1>
```

### fail: a logo that is missing

```html
<img src="logo.svg" alt="Your logo here">
```

### pass: a sentence with your and here

```html
<h1>Your half of the rent, settled here</h1><p>Your costs live here, not in a group chat.</p>
```
