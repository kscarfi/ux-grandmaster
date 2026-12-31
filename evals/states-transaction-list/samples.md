# Samples for the pattern graders of this case

`scripts/test/graders.test.mjs` runs each block through its grader.

## loading-state

### pass: skeleton rows marked busy

```html
<style>.skeleton .bar { height: 12px; border-radius: 6px; background: #e5e7eb; }</style>
<div class="when-loading skeleton" aria-busy="true"><p class="visually-hidden" role="status">Loading your transactions</p></div>
```

### pass: a state switch in the body

```html
<style>body[data-state="loading"] .tx-list { display: none; }</style>
<p class="msg">One moment</p>
```

### pass: a sentence and a spinner

```html
<section id="s2"><span class="spinner"></span><p>Fetching your transactions&hellip;</p></section>
```

### pass: lazy images next to a real state

```html
<img src="shop.png" alt="" loading="lazy">
<ul class="ghost" aria-busy=true><li></li><li></li></ul>
```

### fail: only a lazy image

```html
<img src="logo.png" alt="Bank" loading="lazy">
<script>img.loading = "lazy";</script>
```

### fail: the state is only a note to the developer

```html
<!-- Loading state: add when the API is ready -->
<ul class="tx"><li>Grocer <span>-12.40</span></li></ul>
```

### fail: words that contain loading

```html
<style>/* loading skeleton comes later */</style>
<a href="s.pdf" download>Downloading a statement takes a few seconds</a>
```

### pass: a state in the script

```html
<script>const view = { loading: true, items: [] };</script>
```

### pass: a web address before the text

```html
<p>Help: https://bank.example/help. Loading your transactions</p>
```

### pass: after a file field, whose image/* opens no comment

```html
<input type="file" accept="image/*"><div class="skeleton" aria-busy="true"></div>
```

### fail: promised in a script comment

```html
<script>// TODO: add a loading state</script>
```

### fail: lazy images in a script

```html
<script>const img = {loading: 'lazy'}</script>
```

## empty-state

### pass: first use, with what will appear

```html
<h2>No transactions yet</h2><p>Your card payments and transfers will show up here.</p>
```

### pass: said without the word empty

```html
<p>You have not made any payments this month.</p>
```

### pass: another voice

```html
<div class="panel"><strong>Nothing here yet</strong><p>Pay with your card and you'll see it here.</p></div>
```

### pass: entity instead of an apostrophe

```html
<p>You haven&rsquo;t spent anything since 1 March.</p>
```

### fail: only a CSS selector

```html
<style>.list:empty{display:none} table{empty-cells:show}</style>
<ul class="list"><li>Rent</li></ul>
```

### fail: only a search without results

```html
<div class="empty" id="empty" hidden><strong>No matching transactions</strong> Try a shorter word or clear the search.</div>
```

### fail: search result under a general title

```html
<div class="empty"><h2>No transactions found</h2><p>Check the spelling or remove a filter.</p></div>
```

### fail: promised in a comment

```html
<!-- empty state: "No transactions yet" goes here -->
<ul><li>Coffee</li></ul>
```

### pass: next to the state for a search without results

```html
<div id="empty" hidden><h2>No transactions yet</h2><p>Pay with your card to see it here.</p></div>
<div id="no-match" hidden><h2>Nothing matches your search</h2><button>Clear filters</button></div>
```

### pass: without yet, next to the search state

```html
<section class="state"><h2>No transactions</h2><p>Your spending will be listed after your first payment.</p></section>
<section class="state"><h2>No matches</h2><p>Change your search.</p></section>
```

### pass: a payment

```html
<h2>You haven't made a payment yet</h2>
```

### pass: the first payment

```html
<p>Your first payment will show up here.</p>
```

### pass: money in or out

```html
<h2>No money in or out yet</h2>
```

### pass: a sentence about the search

```html
<h2>No transactions yet</h2><p>Use the search above when you have some.</p>
```

### fail: promised in a script comment

```html
<script>
  // show "No transactions yet" when the list is empty
</script>
```

### fail: search result, the title in its own div

```html
<div class="empty" id="no-results" hidden>
  <div class="empty-title">No transactions found</div>
  <div class="empty-text">Try a different search or clear your filters.</div>
</div>
```

### fail: search result, the title in a div before a paragraph

```html
<div class="state" hidden><div class="state-title">No payments found</div><p>Check the spelling or remove a filter.</p></div>
```

### pass: one div for each state

```html
<div class="state" id="empty" hidden>No transactions</div>
<div class="state" id="no-match" hidden>Nothing matches your search</div>
```

### pass: the title in its own div, next to the search state

```html
<div class="state"><div class="title">No transactions</div><div class="text">Your spending will be listed after your first payment.</div></div>
<div class="state"><div class="title">No matches</div><div class="text">Change your search.</div></div>
```

## error-state

### pass: failure, reason and a button

```html
<div role="alert"><h2>We couldn’t load your transactions</h2><p>Check your connection and try again.</p><button>Try again</button></div>
```

### pass: other words for the same thing

```html
<p role=alert>We couldn't fetch your transactions. Check your connection.</p><button>Reload</button>
```

### pass: an entity for the apostrophe

```html
<h3>Your transactions didn&#39;t load</h3><a href="">Reload the page</a>
```

### pass: calm wording

```html
<strong>We're having trouble showing your activity</strong><p>Your money is safe. We are on it.</p>
```

### fail: no results, with an invitation to try again

```html
<p>No matches for "spotfy". Try again with another word.</p>
```

### fail: help text on the normal list

```html
<p>Can't find a payment? Pending card payments can take two days to appear.</p>
```

### fail: a class without words

```html
<style>.error { color: #b91c1c; }</style><ul class="tx"><li>Refund</li></ul>
```

### fail: promised in a comment

```html
<!-- TODO error state: "We couldn't load your transactions" -->
```

### fail: a script comment

```html
<script>// if fetch failed to load, do nothing</script>
```
