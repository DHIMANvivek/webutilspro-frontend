runs: device
privacy: The page is made in your browser. Your text is not uploaded, and scripts in it can't run in the preview.

---

## Which Markdown is this?

There are several kinds. This converter follows the one GitHub uses, called GitHub Flavored Markdown. What works here also works in a README:

| You write | You get |
|---|---|
| `**bold**`, `*italic*`, `~~gone~~` | **bold**, *italic*, ~~gone~~ |
| `# Title` to `###### Title` | Headings, from the largest to the smallest |
| `- [x] done` | A list with tick boxes |
| `[text](https://site.com)` | A link. A bare address becomes one by itself |
| Three backticks around some lines | A block of code |
| `---` on a line of its own | A line across the page |

`==highlighting==`, `:smile:` codes and formulas between dollar signs stay as typed. Footnotes aren't supported either: GitHub adds those on top of its own standard.

## Four things that surprise people

1. **One line break does nothing.** Lines without an empty line between them flow together into one paragraph. End a line with two spaces for a break, or tick *Keep every line break*.
2. **A list inside a list needs indenting.** Two spaces are enough below a `-`, but below `1.` you need three.
3. **HTML goes straight through.** `<div>` in your text is a real `<div>` in the result. Markdown inside such a block isn't converted unless there is an empty line before it.
4. **Numbers in lists don't count.** `1. 1. 1.` comes out as 1, 2, 3. That is handy when you move items around.

## Copy, or save as a page?

*Copy* and *Download* give you only the part you wrote, for a shop, a newsletter or a blog editor. It has no styling of its own and takes on the look of the page it lands in.

*Save as page* makes a complete file with simple styling. You can open it by double-clicking, print it, or save it as a PDF from the browser's print window.

## Text from other people

Because HTML goes straight through, so does `<script>`. If visitors can write Markdown on your own site, clean the result before you show it. [DOMPurify](https://github.com/cure53/DOMPurify) is the usual library for that. Hiding the script tag alone isn't enough: a link can carry code too, as in `[click](javascript:…)`.
