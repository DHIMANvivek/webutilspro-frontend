title: URL encoding table: what 11 functions do with every sign
description: Which signs does encodeURIComponent encode, and what do PHP, Python, Go and Java do? A full table from our own test, plus a list of codes like %E2%80%99.
lead: Every language has a function that makes text safe for a link, and they don't agree. We ran eleven of them on every sign of the keyboard and wrote down what comes out.
finding: 8 | different results from 11 encoding functions in five languages. Only two follow the standard in every sign
date: 2026-12-29
tools: url-encoder, curl-converter, http-headers-analyzer
---

## The quick answer

| You want to encode | JavaScript | Python | PHP | Go | Java |
|---|---|---|---|---|---|
| One value after the `?` | `encodeURIComponent()` | `quote(x, safe="")` | `rawurlencode()` | `url.QueryEscape()` | `URLEncoder.encode()` |
| All values at once | `new URLSearchParams()` | `urlencode()` | `http_build_query()` | `url.Values.Encode()` | |
| One part of the path | `encodeURIComponent()` | `quote(x, safe="")` | `rawurlencode()` | `url.PathEscape()` | |
| A whole link with spaces in it | `encodeURI()` | | | | |

Java has no function for the path in its standard library. Take `URLEncoder.encode()` and replace every `+` with `%20`.

## Where they differ

18 signs are treated differently. "Kept" means that the sign stays as it is.

| Sign | JS `encodeURIComponent` | JS `encodeURI` | JS `URLSearchParams`, Java `URLEncoder` | Python `quote` | Python `quote` with `safe=""`, PHP `rawurlencode` | Python `quote_plus`, Go `QueryEscape` | PHP `urlencode` | Go `PathEscape` |
|---|---|---|---|---|---|---|---|---|
| space | `%20` | `%20` | `+` | `%20` | `%20` | `+` | `+` | `%20` |
| `!` | **kept** | **kept** | `%21` | `%21` | `%21` | `%21` | `%21` | `%21` |
| `#` | `%23` | **kept** | `%23` | `%23` | `%23` | `%23` | `%23` | `%23` |
| `$` | `%24` | **kept** | `%24` | `%24` | `%24` | `%24` | `%24` | **kept** |
| `&` | `%26` | **kept** | `%26` | `%26` | `%26` | `%26` | `%26` | **kept** |
| `'` | **kept** | **kept** | `%27` | `%27` | `%27` | `%27` | `%27` | `%27` |
| `(` | **kept** | **kept** | `%28` | `%28` | `%28` | `%28` | `%28` | `%28` |
| `)` | **kept** | **kept** | `%29` | `%29` | `%29` | `%29` | `%29` | `%29` |
| `*` | **kept** | **kept** | **kept** | `%2A` | `%2A` | `%2A` | `%2A` | `%2A` |
| `+` | `%2B` | **kept** | `%2B` | `%2B` | `%2B` | `%2B` | `%2B` | **kept** |
| `,` | `%2C` | **kept** | `%2C` | `%2C` | `%2C` | `%2C` | `%2C` | `%2C` |
| `/` | `%2F` | **kept** | `%2F` | **kept** | `%2F` | `%2F` | `%2F` | `%2F` |
| `:` | `%3A` | **kept** | `%3A` | `%3A` | `%3A` | `%3A` | `%3A` | **kept** |
| `;` | `%3B` | **kept** | `%3B` | `%3B` | `%3B` | `%3B` | `%3B` | `%3B` |
| `=` | `%3D` | **kept** | `%3D` | `%3D` | `%3D` | `%3D` | `%3D` | **kept** |
| `?` | `%3F` | **kept** | `%3F` | `%3F` | `%3F` | `%3F` | `%3F` | `%3F` |
| `@` | `%40` | **kept** | `%40` | `%40` | `%40` | `%40` | `%40` | **kept** |
| `~` | **kept** | **kept** | `%7E` | **kept** | **kept** | **kept** | `%7E` | **kept** |

`urlencode()` in Python and `http_build_query()` in PHP encode a whole list of values. They treat each sign like `quote_plus()` and `urlencode()` in this table.

The fifth column is the one that follows [RFC 3986](https://www.rfc-editor.org/rfc/rfc3986#section-2.3), the standard for web addresses. It says that only letters, digits and `-`, `.`, `_` and `~` never need a code.

## Four differences that cause real bugs

**1. The space.** `%20` works everywhere in a link. `+` only means a space after the `?`. If you put `new URLSearchParams()` output into a path, your file is called `annual+report.pdf` all of a sudden.

**2. `encodeURI` for a value.** It keeps `&`, `#`, `=` and `+`, because they have a job in a whole link. Encode the search word `R&D #1` with it and the site receives only `R`.

**3. The tilde in signatures.** Some services make you sign the address of a request, for example Amazon's S3. Both sides have to encode it in exactly the same way. A function that turns `~` into `%7E` or keeps `*` then leads to "signature does not match", but only for the few files with that sign in their name.

**4. Brackets and quotes in JavaScript.** `encodeURIComponent` keeps `!`, `'`, `(`, `)` and `*`. That is allowed, but some chat and mail programs cut a link off at the closing bracket. If you need the strict form:

```
const strict = (text) => encodeURIComponent(text)
    .replace(/[!'()*]/g, (sign) => '%' + sign.charCodeAt(0).toString(16).toUpperCase());
```

## Signs that all eleven encode

| Sign | Code |
|---|---|
| `"` | `%22` |
| `%` | `%25` |
| `<` | `%3C` |
| `>` | `%3E` |
| `[` | `%5B` |
| `\` | `%5C` |
| `]` | `%5D` |
| `^` | `%5E` |
| `` ` `` | `%60` |
| `{` | `%7B` |
| vertical bar | `%7C` |
| `}` | `%7D` |

Letters from A to Z, digits, and `-`, `.` and `_` are kept by all of them. Everything outside English, such as ü, € or an emoji, always turns into two to four codes, one for each byte in UTF-8.

## What is this strange code?

These turn up in links and log files all the time:

| Code | What it is |
|---|---|
| `%20` | Space |
| `%09` | Tab |
| `%0A` | Line break |
| `%0D%0A` | Line break from Windows |
| `%00` | A zero byte. Nobody types that, so it's usually an attack or a bug |
| `%2520` | A space that was encoded twice |
| `%C2%A0` | A space that doesn't break the line, often copied from Word or a web page |
| `%E2%80%8B` | A space without any width. You can't see it, and two texts that look the same don't match |
| `%EF%BB%BF` | Byte order mark, an invisible sign at the start of a file |
| `%E2%80%99` | ’ the curly apostrophe |
| `%E2%80%9C` and `%E2%80%9D` | “ and ” curly quotes |
| `%E2%80%93` and `%E2%80%94` | The two long dashes |
| `%E2%80%A6` | … three dots in one sign |
| `%C3%A9`, `%C3%A8`, `%C3%A7` | é, è, ç |
| `%C3%A4`, `%C3%B6`, `%C3%BC`, `%C3%9F` | ä, ö, ü, ß |
| `%C3%B1` | ñ |
| `%E2%82%AC` | € |
| `%F0%9F…` | An emoji. Four codes belong together |
| `%E9`, `%FC` | é and ü in an old character set. As UTF-8 they can't be read |

## Going back

Decode with the partner of the function that encoded. `decodeURIComponent('a+b')` gives `a+b`, while `new URLSearchParams('q=a+b').get('q')` gives `a b`. The same goes for `unquote` and `unquote_plus` in Python, `rawurldecode` and `urldecode` in PHP, and `PathUnescape` and `QueryUnescape` in Go. And decode only once. A value such as `100%25` is the text `100%`, and a second round fails or changes it.

Not sure what you have? Paste it into the [URL encoder and decoder](/tools/url-encoder). It works in both directions and takes a complete link apart.

## How we did it

On 29 December 2026 we ran each function on all 33 signs from the space to the tilde that aren't letters or digits, and on ü, € and 😀. We used Node.js 24, Python 3.14, PHP 8.6, Go 1.27 and Java 25. Older versions can differ: Python encoded the tilde until version 3.6.
