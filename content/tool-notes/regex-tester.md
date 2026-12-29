runs: device
privacy: The pattern runs in your browser, on your own text. Neither is sent anywhere.

---

## Pieces you need most

| Piece | Meaning | Example |
|---|---|---|
| `\d` `\w` `\s` | a digit, a letter/digit/underscore, a space | `\d{4}` finds 2026 |
| `[^,]+` | everything up to the next comma | splits a simple line |
| `a?` `a*` `a+` | none or one, any number, at least one | `colou?r` |
| `.*?` | as little as possible | `<.*?>` stops at the first `>` |
| `^` `$` | start and end of the text, or of each line with the `m` flag | `^#` |
| `(?<year>…)` | a group with a name | replace with `$<year>` |
| `(?=…)` `(?!…)` | followed by, not followed by | `\d+(?= €)` |

`\w` only knows the letters a to z. For names like *José* use `[\p{L}]+` with the `u` flag.

## A pattern can stop a server

Some patterns look harmless and take forever. We timed `^(a+)+$` on a row of the letter *a* with one `!` at the end, in Node.js 24:

```bars
Time to find out that there is no match, in milliseconds
22 letters | 20 ms
24 letters | 81 ms
26 letters | 309 ms
28 letters | 1,216 ms
```

Every two letters make it four times slower, so 40 letters would take more than an hour. The cause is a repeat inside a repeat: there are countless ways to split the letters between the inner and the outer `+`, and all of them are tried. `^a+$` finds the same thing in 100,000 letters in 0.2 milliseconds.

This matters when the text comes from visitors. This page stops any pattern after one second and says so. If yours is stopped here, don't put it on a server.

## Not every language agrees

This tester uses JavaScript's rules. Python writes named groups as `(?P<year>…)`. Go and RE2 have no `(?=…)` and no `\1`, and in return they can't get stuck like the example above. PHP and Perl need signs around the pattern, as in `/\d+/`.

For checking an email address, keep it simple. The only real proof that an address works is a message that arrives.
