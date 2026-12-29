runs: device
privacy: Links are taken apart in this page, not on a server. Decode links that contain tokens without worrying.

---

## Encode the piece, not the whole link

A link has signs with a job: `?` starts the values, `&` separates them, `#` jumps to a spot. If your own text contains one of these, it has to be encoded, or the link falls apart:

| | Link | What the site receives as `q` |
|---|---|---|
| Wrong | `/search?q=fish & chips` | `fish` |
| Wrong | `/search?q=C#` | `C` |
| Right | `/search?q=fish%20%26%20chips` | `fish & chips` |
| Right | `/search?q=C%23` | `C#` |

So choose the mode by what you have:

- **Encode text** is for one value: a search word, a name, or a whole address that you want to put inside another one. It encodes everything that could be misread, also `/` and `:`.
- **Repair a whole link** is for an address with spaces or accents in it. It keeps `?`, `&` and `/`, and leaves codes alone that are already there.

## %20 or +?

Both mean a space, in different places. `%20` works everywhere in a link. `+` only means a space in the part after the `?`, where web forms use it. In the path, `a+b` is really a plus.

That is why a phone number such as `+49 30 1234` arrives without its plus sign when it wasn't encoded. Write it as `%2B49`.

| Language | Gives `%20` | Gives `+` |
|---|---|---|
| JavaScript | `encodeURIComponent()` | `new URLSearchParams()` |
| Python | `urllib.parse.quote()` | `quote_plus()`, `urlencode()` |
| PHP | `rawurlencode()` | `urlencode()`, `http_build_query()` |

Python's `quote()` leaves `/` as it is. Use `quote(text, safe="")` for a value. The [URL encoding table](/guides/url-encoding-table) lists every sign and what each function does with it.

## Reading a strange link

- **`%25` followed by two more characters**, as in `a%2520b`: the text was encoded twice. Decode it twice, then look for the place in your code that does it a second time.
- **`%C3%BC`** is one letter, ü. In UTF-8, letters outside English take two to four codes each.
- **`%FC`** alone is the same ü in an older character set. It can't be read as UTF-8, and the decoder tells you so.

Paste a complete link and the table below the tool lists each value on its own line. It is the quickest way to see which tracking tags a newsletter has added.
