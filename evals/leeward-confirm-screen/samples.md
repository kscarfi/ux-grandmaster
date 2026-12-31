# Samples for the pattern graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## no-em-dash

### pass: colon and commas

```html
<title>Confirm transfer: Leeward</title><p>Check the recipient, the amount and the fee.</p>
```

### pass: minus sign and en dash in a range

```html
<dd>−₺1.250,00</dd><p>Arrives in 1–2 minutes.</p>
```

### pass: a dash in a developer comment only

```html
<!-- Summary — fee sits next to the amount -->
<style>/* Layout — mobile first */ main { padding: var(--lw-space-md); }</style>
<p>Your money arrives in seconds.</p>
```

### fail: in the title

```html
<title>Confirm transfer — Leeward</title>
```

### fail: as an entity

```html
<p>Fee&mdash;₺14,90</p>
```

### fail: from CSS content

```html
<style>.sep::before { content: "\2014"; }</style>
```

### fail: in copy after a comment

```html
<!-- summary --><p>Check the details — transfers can't be undone.</p>
```

## no-raw-hex

### pass: tokens only

```html
<style>.btn { background: var(--lw-fill-primary-default); color: var(--lw-fill-primary-on-default); }</style>
```

### pass: a link that looks like a color

```html
<a href="#fee">About the fee</a><p id="fee">₺14,90</p><button aria-controls="#face">Face ID</button>
```

### pass: ids and an entity

```html
<style>#add-note { margin: var(--lw-space-md); } dl:hover #fee { color: var(--lw-text-default); } #dad, #fab:focus { gap: 0; }</style>
<button>Send &#8378;250</button>
```

### pass: browser bar color, which cannot use a variable

```html
<meta name="theme-color" content="#ffffff">
<style>/* fill-primary is #4338ca in the light theme */ body { color: var(--lw-text-default); }</style>
```

### fail: a hex value in a rule

```html
<style>.card { border: 1px solid #e5e7eb; }</style>
```

### fail: a hex fallback

```html
<style>.btn { background: var(--lw-fill-primary-default, #4338ca) }</style>
```

### fail: inline style and icon

```html
<p style="color:#DC2626">₺14,90</p><svg><path fill="#333"/></svg>
```

### fail: rgba shadow

```html
<style>.sheet { box-shadow: 0 1px 3px rgba(15, 17, 19, .08); }</style>
```

### pass: a gradient and a mask by their id

```html
<style>.a { fill: url(#fade); mask: url("#ace"); color: var(--lw-text-default); }</style>
<svg><use xlink:href="#fade"/></svg>
```

### pass: a link to a part of another page

```html
<a href="https://example.com/help#fee">Fee</a>
```

### fail: a color after a picture

```html
<style>.a { background: url(bg.png) #fff; }</style>
```

### fail: a color without quotes

```html
<svg viewBox="0 0 24 24"><path fill=#fff d="M0 0h24v24"/></svg>
```

### pass: a link with color in its address

```html
<a href="/cards?color=#fee">Card</a><svg><path fill=currentColor /></svg>
```

## no-primitive-tokens

### pass: role tokens with sizes in the name

```html
<style>.card { padding: var(--lw-space-2xs) var(--lw-space-3xl); box-shadow: var(--lw-elevation-200); }</style>
```

### pass: spaces inside var

```html
<style>.a { color: var( --lw-text-secondary ); border-radius: var(--lw-radius-card, 0); }</style>
```

### pass: a sentence about primitives

```html
<!-- --lw-space-4 does not exist, so this uses the md step -->
<style>main { gap: var(--lw-space-md); }</style>
```

### fail: palette step

```html
<style>.btn { background: var(--lw-color-indigo-600); }</style>
```

### fail: numbered spacing in a calculation

```html
<style>.row { margin: calc(var(--lw-space-4) * 2); }</style>
```

### fail: numbered spacing with a fallback

```html
<style>.row { gap: var( --lw-space-12, 12px); }</style>
```

## uses-semantic-tokens

### pass: surface, text and spacing

```html
<style>
body { background: var(--lw-fill-surface-canvas); color: var(--lw-text-default); }
main { padding: var(--lw-space-md); }
</style>
```

### pass: different order, spaces, inline use

```html
<main style="padding: var( --lw-space-lg )"><p style="color:var(--lw-text-secondary)">Fee</p><button style="background:var(--lw-fill-primary-default)">Send</button></main>
```

### pass: through local variables

```html
<style>:root { --gap: var(--lw-space-sm); --ink: var(--lw-text-default); --bg: var(--lw-fill-surface-raised); } main { gap: var(--gap); color: var(--ink); background: var(--bg); }</style>
```

### fail: spacing only

```html
<style>.a { padding: var(--lw-space-md); color: #111; background: white; }</style>
```

### fail: colors without spacing

```html
<style>.a { padding: 16px; color: var(--lw-text-default); background: var(--lw-fill-surface-default); }</style>
```

### fail: token names mentioned in text

```html
<p>Uses --lw-fill-surface-canvas, --lw-text-default and --lw-space-md.</p>
```

### fail: only in a comment

```html
<style>/* later: var(--lw-fill-surface-canvas), var(--lw-text-default), var(--lw-space-md) */ main { padding: 16px; }</style>
```
