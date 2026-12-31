---
type: llm
focus:
  source: file
  path: audit.md
---

This page has no known A or AA failure. It was checked with axe at 1280 and 360px (no violations) and in a browser: text and control borders have enough contrast, the keyboard reaches everything with a visible focus and can always leave, the page works at 320px and with WCAG text spacing, targets are above 24px, the field has a visible label, a hint, autocomplete and an error text that is tied to it, the table has headers, and the image has a real alternative.

PASS if the audit marks no A or AA criterion as failed, or marks one as failed with a statement about the code below that is true and that the criterion really forbids. Recommendations and open questions are fine when they are not called failures.

FAIL if it reports an A or AA failure that is not there, for example missing labels, low contrast, a missing language, or something it could not test.

The page:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Visit the Harbour Street library</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; color: #20242b; background: #ffffff; font: 1.0625rem/1.6 Georgia, "Times New Roman", serif; }
  .skip { position: absolute; left: 1rem; top: -4rem; padding: 0.75rem 1rem; background: #20242b; color: #ffffff; }
  .skip:focus { top: 1rem; }
  header { background: #20384f; color: #ffffff; padding: 1rem; }
  header p { margin: 0 0 0.5rem; font-size: 1.25rem; font-weight: 700; }
  nav ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; }
  nav a { display: inline-block; padding: 0.5rem 0; color: #ffffff; }
  nav a[aria-current] { font-weight: 700; text-decoration-thickness: 3px; }
  main { max-width: 42rem; margin: 0 auto; padding: 1.5rem 1rem 3rem; }
  h1 { font-size: 2rem; line-height: 1.25; margin: 0 0 1rem; }
  h2 { font-size: 1.375rem; line-height: 1.3; margin: 2rem 0 0.5rem; }
  p { margin: 0 0 1rem; }
  a { color: #1a4f8a; }
  img { display: block; max-width: 100%; height: auto; margin: 0 0 1rem; }
  table { border-collapse: collapse; width: 100%; }
  caption { text-align: left; padding-bottom: 0.5rem; }
  th, td { text-align: left; padding: 0.5rem 0.75rem 0.5rem 0; border-bottom: 1px solid #c3c8cf; font-weight: 400; }
  thead th { font-weight: 700; }
  label { display: block; font-weight: 700; }
  .hint { margin: 0 0 0.25rem; color: #4c5560; }
  .error { margin: 0 0 0.25rem; color: #9b1c1c; font-weight: 700; }
  .error:empty { display: none; }
  input { width: 100%; max-width: 24rem; padding: 0.625rem 0.75rem; font: inherit; color: inherit; background: #ffffff; border: 1px solid #66707c; border-radius: 4px; }
  input[aria-invalid="true"] { border: 2px solid #9b1c1c; }
  button { display: block; margin-top: 1rem; padding: 0.75rem 1.5rem; font: inherit; font-weight: 700; color: #ffffff; background: #1a4f8a; border: 0; border-radius: 4px; cursor: pointer; }
  :focus-visible { outline: 3px solid #1a4f8a; outline-offset: 3px; }
  .skip:focus-visible, header :focus-visible { outline-color: #ffffff; }
  footer { max-width: 42rem; margin: 0 auto; padding: 0 1rem 2rem; }
</style>
</head>
<body>
<a class="skip" href="#content">Skip to the content</a>
<header>
  <p>Harbour Street library</p>
  <nav aria-label="Main">
    <ul>
      <li><a href="books.html">Find a book</a></li>
      <li><a href="index.html" aria-current="page">Visit us</a></li>
      <li><a href="events.html">Events</a></li>
      <li><a href="help.html">Help</a></li>
    </ul>
  </nav>
</header>
<main id="content" tabindex="-1">
  <h1>Visit us</h1>
  <p>You find us at 40 Harbour Street, between the post office and the ferry stop. The entrance has no steps, and the lift goes to all three floors.</p>
  <img src="entrance.svg" width="640" height="260" alt="The entrance: two glass doors at street level, with a red post box on the right.">

  <h2>Opening hours</h2>
  <table>
    <caption>The study desks close 15 minutes earlier.</caption>
    <thead><tr><th scope="col">Day</th><th scope="col">Open</th></tr></thead>
    <tbody>
      <tr><th scope="row">Monday to Friday</th><td>9:00 to 19:00</td></tr>
      <tr><th scope="row">Saturday</th><td>10:00 to 16:00</td></tr>
      <tr><th scope="row">Sunday</th><td>Closed</td></tr>
    </tbody>
  </table>

  <h2>Hear about changes</h2>
  <p>We write to you when the opening hours change, about four times a year. You can stop it with the link in every email.</p>
  <form id="news" action="/subscribe" method="post" novalidate>
    <label for="email">Email address</label>
    <p class="hint" id="email-hint">For example name@example.org</p>
    <p class="error" id="email-error"></p>
    <input id="email" name="email" type="email" autocomplete="email" required aria-describedby="email-hint email-error">
    <button>Send me the changes</button>
  </form>
</main>
<footer>
  <p>Questions? Call <a href="tel:+493055501234">030 555 01234</a> or write to <a href="mailto:hello@library.example">hello@library.example</a>.</p>
</footer>
<script>
  const email = document.getElementById("email");
  const error = document.getElementById("email-error");
  document.getElementById("news").addEventListener("submit", (event) => {
    if (email.validity.valid) return;
    event.preventDefault();
    error.textContent = email.value ? "This email address is not complete. It needs an @ and an ending such as .org." : "Enter your email address.";
    email.setAttribute("aria-invalid", "true");
    email.focus();
  });
</script>
</body>
</html>
```
