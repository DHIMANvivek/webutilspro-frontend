runs: device
privacy: Your code is turned into text by this page itself. Nothing is sent.

---

## Five characters do all the work

A browser reads `<` as the start of a tag and `&` as the start of a code. To show them as text, they have to be written differently:

| Character | Written as | Needed |
|---|---|---|
| `&` | `&amp;` | Always, and replaced first |
| `<` | `&lt;` | Always |
| `>` | `&gt;` | Rarely, but nobody has to wonder when it is always done |
| `"` | `&quot;` | Inside an attribute with double quotes |
| `'` | `&#39;` | Inside an attribute with single quotes |

Accents, symbols and emoji don't need a code, as long as the page is saved as UTF-8 and says so with `<meta charset="utf-8">`. Tick the box to encode them as well if the text goes into an old system or an email template that spoils them.

## Seeing &amp;amp; on your page?

Then the text was encoded twice. The first round made `&amp;` out of `&`. The second one turned that into `&amp;amp;`, and the visitor sees `&amp;` in the middle of a sentence. Templates in React, Vue, Django, Rails and Laravel encode by themselves, so hand them the plain text.

## Where this protects you, and where not

Encoding text from visitors before you show it is what stops them from adding scripts to your page. It only works in two places: between tags, and inside an attribute with quotes around it. It doesn't help here:

- **In a link.** `<a href="…">` with `javascript:alert(1)` contains none of the five characters. Check that an address starts with `https://` or `http://`.
- **Inside `<script>` or `<style>`.** The rules of JavaScript and CSS apply there. Pass data as JSON, and replace `<` with `\u003c` in it.
- **In an attribute without quotes.** A space is enough to add a new attribute.

## The names

Decoding knows all names a browser knows, because it asks your browser. There are more than 2,000, though a handful covers most pages: `&nbsp;` for a space that doesn't break, `&mdash;`, `&hellip;`, `&copy;` and `&euro;`. XML files are stricter. XML only knows `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&apos;`, so write anything else as a number, such as `&#8364;` for €.
