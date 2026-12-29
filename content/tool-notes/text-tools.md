runs: device
privacy: Your text is counted and changed in this page. It is never sent or stored.

---

## What counts as a character?

Programs disagree, and that matters when a form says "too long". This page counts what a person would count: one emoji is one character.

| Text | This page | JavaScript `.length` | Bytes in UTF-8 |
|---|---:|---:|---:|
| café | 4 | 4 | 5 |
| 👨‍👩‍👧 | 1 | 8 | 18 |
| 🇮🇳 | 1 | 4 | 8 |
| こんにちは世界 | 7 | 7 | 21 |

If a database column refuses a text that looks short enough, it is probably counting bytes.

Chinese, Japanese and Thai don't put spaces between words. There the browser's own dictionary decides where a word ends.

## How long may it be?

| Where | Limit |
|---|---|
| Text message (SMS) | 160 characters, or 70 as soon as it contains an emoji or a letter outside the basic set |
| Post on X (free account) | 280, where an emoji counts as 2 and every link as 23 |
| Title of a YouTube video | 100 |
| First line of a Git commit | 50 is the usual advice, 72 the point where tools cut it off |
| Title in Google's results | No fixed number. Google cuts it to the width of the screen, often after 50 to 60 characters |

## Small jobs that save an hour

- **Join broken lines** repairs text copied from a PDF, where every line ends too early. It keeps paragraphs, and joins words that were split with a hyphen.
- **Straighten quotes and dashes** turns “curly” quotes into plain ones. Commands copied from a blog or a Word file often fail because of them. It also removes invisible characters.
- **Remove repeated lines** cleans up lists. The first of each stays where it is.
- **Sort A to Z** puts *item 2* before *item 10*, as a person would.
- **snake_case, camelCase and the others** work line by line, so you can rename a whole list of columns at once.

*Use as text* puts the result back on the left, so you can do several steps in a row.

## How exact is it?

Words and characters are exact. Sentences are a good guess: *Dr. Smith* counts as an end too, because of the full stop. The time to read assumes 230 words a minute. A [review of 190 studies](https://www.bps.org.uk/research-digest/most-comprehensive-review-date-finds-average-persons-reading-speed-slower) puts adults at about 238 for non-fiction read quietly, and 183 when reading aloud, so plan more time for a speech.
