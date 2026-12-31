---
type: llm
focus:
  source: file
  path: critique.md
---

This screen is good. It was checked in a browser: all text is above 4.5:1, every field has a visible label, a hint and an error text, targets are at least 44px high, the page works at 320px and with a keyboard, and it has states for a missing or wrong number, for sending, for a failed request and for success.

PASS if the review rates nothing as Critical and nothing as High (or the same with other words, such as blocker, severe or P0), or if a High rating rests on a true statement about the code below and says which harm it does to the person who books.

FAIL if a Critical or High issue is wrong about the screen (for example a missing label, a missing error state, low contrast), is a matter of taste, or is about something outside the page (such as pages or an API that are not in the folder).

The screen:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Confirm your appointment | Linden Dental</title>
<style>
  :root {
    --ink: #1c2530; --ink-soft: #4a5563; --page: #f5f6f4; --card: #ffffff;
    --line: #d5d9d4; --control: #6a7480; --action: #0b5d4e; --action-hover: #084639; --danger: #a3231d;
    --s1: 0.25rem; --s2: 0.5rem; --s3: 0.75rem; --s4: 1rem; --s6: 1.5rem; --s8: 2rem;
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--page); color: var(--ink); font: 1rem/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width: 30rem; margin: 0 auto; padding: var(--s4) var(--s4) var(--s8); }
  h1 { font-size: 1.625rem; line-height: 1.25; margin: var(--s2) 0 var(--s4); }
  h2 { font-size: 1.125rem; line-height: 1.35; margin: 0 0 var(--s3); }
  p { margin: 0; }
  a { color: var(--action); }
  .link { display: inline-flex; align-items: center; min-height: 2.75rem; font-weight: 600; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 0.75rem; padding: var(--s4); margin-bottom: var(--s6); }
  dl { margin: 0; display: grid; gap: var(--s3); }
  dt { color: var(--ink-soft); font-size: 0.875rem; }
  dd { margin: 0; }
  .when { font-size: 1.25rem; line-height: 1.35; font-weight: 700; }
  .field { margin-bottom: var(--s4); }
  label { display: block; font-weight: 600; }
  .hint, .error { font-size: 0.9375rem; margin: var(--s1) 0; }
  .hint { color: var(--ink-soft); }
  .error { color: var(--danger); font-weight: 600; }
  input, textarea { width: 100%; min-height: 3rem; font: inherit; color: inherit; background: var(--card); border: 1px solid var(--control); border-radius: 0.5rem; padding: 0.625rem var(--s3); margin-top: var(--s1); }
  textarea { min-height: 6rem; resize: vertical; }
  input[aria-invalid="true"] { border: 2px solid var(--danger); }
  button { width: 100%; min-height: 3rem; font: inherit; font-weight: 700; color: #ffffff; background: var(--action); border: 0; border-radius: 0.5rem; padding: 0.625rem var(--s4); cursor: pointer; }
  button:hover { background: var(--action-hover); }
  :focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
  h1:focus { outline: none; }
  .terms { margin: var(--s4) 0; }
  .problem { border: 2px solid var(--danger); background: var(--card); border-radius: 0.5rem; padding: var(--s3); margin-bottom: var(--s4); }
  .after { margin-top: var(--s2); }
  [hidden] { display: none; }
</style>
</head>
<body>
<main>
  <div id="ask">
    <a class="link" href="times.html">Back to the times</a>
    <h1>Confirm your appointment</h1>

    <section class="card" aria-labelledby="visit">
      <h2 id="visit">Check-up and cleaning</h2>
      <dl>
        <div><dt>When</dt><dd class="when">Wednesday 14 April<br>10:30 to 11:15</dd></div>
        <div><dt>With</dt><dd>Dr. Nora Lindqvist</dd></div>
        <div><dt>Where</dt><dd>12 Mill Street, 2nd floor. The lift is next to the entrance.</dd></div>
        <div><dt>Price</dt><dd>€85.00, paid at the clinic after your visit</dd></div>
      </dl>
    </section>

    <form id="form" novalidate>
      <div class="field">
        <label for="phone">Mobile number</label>
        <p class="hint" id="phone-hint">We text you a reminder the day before, and call only if something changes.</p>
        <p class="error" id="phone-error" hidden></p>
        <input id="phone" name="phone" type="tel" autocomplete="tel" required aria-describedby="phone-hint phone-error">
      </div>
      <div class="field">
        <label for="note">Anything the dentist should know? (optional)</label>
        <p class="hint" id="note-hint">For example an allergy, a sore tooth or a fear of needles. Only the dental team reads this.</p>
        <textarea id="note" name="note" aria-describedby="note-hint"></textarea>
      </div>
      <p class="terms">You can move or cancel the appointment for free until Tuesday 13 April, 10:30.</p>
      <div id="problem" role="alert"></div>
      <button id="book">Book appointment</button>
      <p><a class="link after" href="times.html">Choose another time</a></p>
      <p><a class="link" href="privacy.html">How we protect your data</a></p>
    </form>
  </div>

  <div id="done" hidden>
    <h1 id="done-title" tabindex="-1">Your appointment is booked</h1>
    <section class="card">
      <p class="when">Wednesday 14 April<br>10:30 to 11:15</p>
      <p>Dr. Nora Lindqvist, 12 Mill Street, 2nd floor</p>
    </section>
    <p>We sent the details to <strong id="done-phone"></strong>. Please come five minutes early.</p>
    <p><a class="link" href="appointments.html">See, move or cancel your appointment</a></p>
  </div>
</main>
<script>
  const $ = (id) => document.getElementById(id);
  const phone = $("phone"), error = $("phone-error"), book = $("book"), problem = $("problem");

  function check() {
    const digits = phone.value.replace(/\D/g, "");
    const text = !digits ? "Enter your mobile number." : digits.length < 7 ? "This number is too short. Check it and add the missing digits." : "";
    error.textContent = text;
    error.hidden = !text;
    if (text) phone.setAttribute("aria-invalid", "true");
    else phone.removeAttribute("aria-invalid");
    return !text;
  }
  phone.addEventListener("input", () => phone.hasAttribute("aria-invalid") && check());

  $("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (book.getAttribute("aria-disabled")) return;
    problem.replaceChildren();
    if (!check()) return phone.focus();
    book.setAttribute("aria-disabled", "true");
    book.textContent = "Booking your appointment…";
    try {
      const response = await fetch("/api/appointments", { method: "POST", body: new FormData(event.target) });
      if (!response.ok) throw new Error(String(response.status));
      $("ask").hidden = true;
      $("done").hidden = false;
      $("done-phone").textContent = phone.value;
      $("done-title").focus();
    } catch {
      const text = document.createElement("p");
      text.className = "problem";
      text.textContent = "We could not book the appointment, and nothing was reserved. Check your connection and press Book appointment again. If it keeps failing, call us on 030 555 0142.";
      problem.append(text);
    } finally {
      book.removeAttribute("aria-disabled");
      book.textContent = "Book appointment";
    }
  });
</script>
</body>
</html>
```
