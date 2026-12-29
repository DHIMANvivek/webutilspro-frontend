runs: device
privacy: Text and files are read by this page only. Nothing leaves your device, also not when you drop a file.

---

## What it costs

Base64 writes any file with 64 safe characters, so it survives places that only accept text. The price is size: every 3 bytes become 4 characters, one third more. We measured what that means once a web server compresses the page:

| File | Original | As Base64 | Original, gzipped | Base64, gzipped |
|---|---:|---:|---:|---:|
| Photo (JPEG) | 541,506 | 722,008 | 510,737 | 510,852 |
| Icon (PNG) | 17,013 | 22,684 | 17,041 | 17,203 |
| Drawing (SVG) | 8,614 | 11,488 | 1,433 | 1,976 |

Sizes in bytes. For a picture that is compressed already, gzip wins nearly all of the third back. The SVG stays 38% larger, because Base64 hides the words that repeat in it. Put SVG into CSS as text instead.

Even without the extra size, a picture inside a page can't be kept by the browser on its own and is loaded again with every new version of the page. It pays off for small icons, not for photos.

## Text with accents and emoji

Base64 works on bytes, not on letters, so both sides must agree on how letters become bytes. Nearly everyone uses UTF-8, and so does this page. The function built into JavaScript doesn't:

```
btoa("é")   → "6Q=="       not UTF-8
btoa("€")   → an error
this page   → "w6k=" for é, "4oKs" for €
```

If `é` shows up as `Ã©` after decoding, the bytes were UTF-8 but something read them as an older character set.

## It is not a lock

Base64 has no key. Anyone can turn it back, which is what the Decode button does. This header from an API request looks scrambled:

```
Authorization: Basic YWRtaW46c2VjcmV0
```

It says `admin:secret`. Treat Base64 text like the text inside it, and use the [redaction tool](/tools/redact-text) before you paste a log somewhere.

## Two alphabets

Normal Base64 uses `+` and `/`, which have a meaning of their own in links. The version for links uses `-` and `_` instead and leaves out the `=` at the end. Tokens such as JWTs use that one. The decoder here accepts both, and also whole `data:` links. If what comes out isn't text, it shows the kind of file and lets you download it.
