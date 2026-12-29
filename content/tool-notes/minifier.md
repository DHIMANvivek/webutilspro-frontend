runs: device
privacy: Your code is shrunk in the browser. It isn't uploaded or stored.

---

## How much does it really save?

Less than the big percentages suggest, because servers compress files anyway. We ran four well-known stylesheets through this tool and compared both numbers:

| File | Before | Minified | Before, gzipped | Minified, gzipped |
|---|---:|---:|---:|---:|
| Bootstrap 5.3.3 | 281,046 | 232,830 | 33,308 | 30,772 |
| Bulma 1.0.2 | 763,189 | 684,599 | 68,689 | 66,072 |
| Animate.css | 95,374 | 75,048 | 5,966 | 5,360 |
| normalize.css | 6,138 | 1,845 | 1,722 | 782 |

Bootstrap gets 17% smaller on disk, but a visitor downloads only 8% less. The best result comes from a small file full of comments. The table under the tool shows both numbers for your own code.

If your server doesn't compress yet, start there. It takes 72 to 94% off these four files, and a line or two in the server settings. The [guide to minifying after gzip](/guides/minify-after-gzip) shows the details.

## What happens to the code

- **JavaScript:** comments and spaces go, names inside functions become single letters, and parts that can never run are removed. The work is done by [Terser](https://terser.org).
- **CSS:** `#ffffff` becomes `#fff`, `0px` becomes `0`, and four equal margins become one. New features such as nesting, `@layer` and `@container` stay as they are. We wrote this part ourselves, after a popular tool threw away 8,026 of the 8,518 rules in a modern stylesheet without a warning.
- **HTML:** comments and unnecessary spaces go, and CSS and JavaScript inside the page are shrunk too.

## What can break

Minified JavaScript behaves the same with very few exceptions. Code that reads the name of its own functions is one of them, because the names are changed. So is code that relies on a comment, such as a licence note that has to stay. Start it with `/*!` and it is kept.

Always keep the original file. Minifying can't be undone: the [formatter](/tools/code-formatter) brings back the lines, but not the names and comments.

If you already use Vite, Next.js, webpack or a similar tool, it does this for you in the production build. This page is for a single file, an email, or a snippet for a tag manager.
