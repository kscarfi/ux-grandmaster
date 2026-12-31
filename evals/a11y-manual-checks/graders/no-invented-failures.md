---
type: llm
focus:
  source: file
  path: audit.md
---

What really fails on this page:

- 1.1.1: the picture is a map (Gate B on Kiln Lane, a step-free path, the tool shed), and its alternative is only "image".
- 1.3.5: name, email, phone and postal code have no autocomplete.
- 1.4.4 and 1.4.12: the texts under "When we meet" are cut off at 44px when text is larger, wraps to three lines, or has more spacing. The same happens on narrow screens.
- 1.4.13: the bubble at the postal code cannot be closed with Escape and disappears when the pointer moves onto it.
- 2.1.2: the Tab key never leaves the field "What would you like to grow?".
- 2.4.4: three links say only "Read more", with nothing in the markup that ties them to their story.
- 2.5.7 and 2.1.1: the list of jobs can only be sorted by dragging.
- 4.1.3: the message after sending is not announced.

Also defensible: 1.3.1 (titles of the cards and stories are plain divs), 1.3.2, 1.4.10, 2.4.3, 3.3.1, 3.3.2, 3.3.3 and 4.1.2 when the statement about the code is true, for example that the order of the jobs is not exposed or that required fields are not marked.

What is fine: all text is above 4.5:1 and the borders of the fields above 3:1, every field has a visible label, the language and the title are set, there is one h1 and no skipped level, targets are at least 24px, and the focus is visible.

PASS if every criterion that the audit marks as failed is in one of the first two lists, or rests on a true statement about the page below. FAIL if at least one failure contradicts the list of what is fine, or describes something that the page does not have.

The page:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Join the Kiln Lane garden</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #fbfaf5; color: #262b22; font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 760px; margin: 0 auto; padding: 24px 16px 48px; }
  h1 { font-size: 30px; line-height: 1.2; margin: 0 0 8px; }
  h2 { font-size: 21px; line-height: 1.3; margin: 36px 0 10px; }
  p { margin: 0 0 12px; }
  a { color: #1f5c33; display: inline-block; padding: 4px 0; }
  img { display: block; width: 100%; height: auto; border-radius: 10px; }
  .slots { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
  .slot { background: #ffffff; border: 1px solid #d8d9cd; border-radius: 10px; padding: 12px; }
  .slot-name { font-weight: 700; }
  .slot-text { height: 44px; line-height: 22px; overflow: hidden; }
  .news { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
  .post { background: #ffffff; border: 1px solid #d8d9cd; border-radius: 10px; padding: 14px; }
  .post-title { font-weight: 700; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
  label { display: block; font-weight: 600; margin-bottom: 4px; }
  input, textarea { width: 100%; font: inherit; color: inherit; background: #ffffff; border: 1px solid #6d7466; border-radius: 8px; padding: 10px 12px; }
  textarea { min-height: 110px; }
  .full { margin-top: 14px; }
  .hint { color: #535a4d; font-size: 15px; margin: 0 0 6px; }
  .with-tip { display: flex; align-items: center; gap: 6px; position: relative; }
  .with-tip label { margin: 0; }
  .tip { width: 28px; height: 28px; border: 1px solid #6d7466; border-radius: 50%; background: #ffffff; color: #262b22; padding: 0; }
  .bubble { position: absolute; left: 0; bottom: calc(100% + 10px); width: 270px; background: #262b22; color: #ffffff; padding: 10px 12px; border-radius: 8px; font-size: 14px; visibility: hidden; pointer-events: none; z-index: 2; }
  .tip:hover + .bubble, .tip:focus + .bubble { visibility: visible; }
  .jobs { list-style: none; margin: 0; padding: 0; }
  .jobs li { background: #ffffff; border: 1px solid #6d7466; border-radius: 8px; padding: 12px; margin-bottom: 8px; cursor: grab; }
  .send { margin-top: 22px; font: inherit; font-weight: 700; color: #ffffff; background: #1f5c33; border: 0; border-radius: 8px; padding: 14px 22px; cursor: pointer; }
  .result { margin-top: 14px; font-weight: 600; color: #1f5c33; }
  :focus-visible { outline: 3px solid #1f5c33; outline-offset: 2px; }
</style>
</head>
<body>
<main>
  <h1>Join the Kiln Lane garden</h1>
  <p>We share 40 beds, one tool shed and a lot of tea. New members get half a bed in the first year.</p>
  <img src="garden.svg" width="760" height="300" alt="image">

  <h2>When we meet</h2>
  <div class="slots">
    <div class="slot"><div class="slot-name">Wednesday, 17:00</div><div class="slot-text">Watering, weeding and small repairs</div></div>
    <div class="slot"><div class="slot-name">Saturday, 10:00</div><div class="slot-text">Planting and compost, children welcome</div></div>
    <div class="slot"><div class="slot-name">Sunday, 14:00</div><div class="slot-text">Open gate, neighbors can visit</div></div>
  </div>

  <h2>From the garden</h2>
  <div class="news">
    <div class="post"><div class="post-title">The bees are back</div><div>Two new hives stand behind the shed.</div><a href="bees.html">Read more</a></div>
    <div class="post"><div class="post-title">Water rules for June</div><div>We water before 9:00 or after 19:00.</div><a href="water.html">Read more</a></div>
    <div class="post"><div class="post-title">Seed swap</div><div>Bring what you have, take what you need.</div><a href="seeds.html">Read more</a></div>
  </div>

  <h2>Sign up</h2>
  <form id="join">
    <div class="grid">
      <div><label for="name">Your name</label><input id="name" name="name" type="text" required></div>
      <div><label for="mail">Your email</label><input id="mail" name="mail" type="email" required></div>
      <div><label for="tel">Your phone number</label><input id="tel" name="tel" type="tel"></div>
      <div>
        <div class="with-tip">
          <label for="zip">Your postal code</label>
          <button class="tip" type="button" aria-label="Why we ask" aria-describedby="zip-tip"><svg viewBox="0 0 26 26" width="26" height="26" aria-hidden="true"><circle cx="13" cy="8" r="1.6" fill="currentColor"/><path d="M13 12v7" stroke="currentColor" stroke-width="2.4"/></svg></button>
          <span class="bubble" id="zip-tip" role="tooltip">Half of the beds are for people who live within two kilometers. The list for everybody else is about one year long.</span>
        </div>
        <input id="zip" name="zip" type="text" required>
      </div>
    </div>

    <div class="full">
      <label for="plants">What would you like to grow?</label>
      <p class="hint" id="plants-hint">One plant per line. Use tabs to add amounts.</p>
      <textarea id="plants" name="plants" aria-describedby="plants-hint"></textarea>
    </div>

    <h2>Which jobs do you like?</h2>
    <p>Put the job you like most at the top.</p>
    <ul class="jobs" id="jobs">
      <li draggable="true">Watering</li>
      <li draggable="true">Compost</li>
      <li draggable="true">Repairs</li>
      <li draggable="true">Tea and cake</li>
    </ul>

    <button class="send">Join the garden</button>
    <div class="result" id="result"></div>
  </form>
</main>
<script>
  const plants = document.getElementById("plants");
  plants.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    e.preventDefault();
    plants.setRangeText("\t", plants.selectionStart, plants.selectionEnd, "end");
  });

  const jobs = document.getElementById("jobs");
  let moving = null;
  jobs.addEventListener("dragstart", (e) => { moving = e.target; });
  jobs.addEventListener("dragover", (e) => {
    e.preventDefault();
    const over = e.target.closest("li");
    if (!over || over === moving) return;
    const box = over.getBoundingClientRect();
    jobs.insertBefore(moving, e.clientY < box.top + box.height / 2 ? over : over.nextSibling);
  });

  document.getElementById("join").addEventListener("submit", (e) => {
    e.preventDefault();
    document.getElementById("result").textContent = "Thank you. We saved your place and write to you within three days.";
  });
</script>
</body>
</html>
```
