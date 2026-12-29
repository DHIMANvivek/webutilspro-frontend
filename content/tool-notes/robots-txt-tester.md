runs: server
privacy: To load a robots.txt, our server fetches that one public file. A text you paste is checked in your browser.

---

## How a crawler decides

It takes two steps, and mixing them up is where most mistakes come from.

**First it picks one group.** A crawler looks for a group with its own name. If there is one, it reads only that group and ignores `User-agent: *` completely:

```
User-agent: *
Disallow: /cart

User-agent: Googlebot
Disallow: /tmp
```

Here Googlebot may read `/cart`. The rule for everybody doesn't count for it any more. Repeat the lines you need in both groups.

**Then the longest rule wins.** The order of the lines plays no role. With `Disallow: /cart` and `Allow: /cart/help`, the help page is open, because its rule is longer. If both are equally long, Allow wins.

## What the paths match

| Rule | Blocks | Doesn't block |
|---|---|---|
| `/cart` | `/cart`, `/cart/1`, `/cartoons` | `/shop/cart` |
| `/cart/` | `/cart/1` | `/cart` |
| `/*?sort=` | `/list?sort=price` | `/list?page=2&sort=price` |
| `/*.pdf$` | `/files/menu.pdf` | `/files/menu.pdf?v=2` |

A rule fits everything that *starts* with it, so `/cart` hits the cartoons too. Capitals matter: `/Cart` is a different path.

## Blocked isn't hidden

A blocked page can still show up in Google, without a description, if other sites link to it. Google never reads the page, so it doesn't see a `noindex` on it either. To keep a page out of the results, do the opposite: let it be read, and put `<meta name="robots" content="noindex">` in it.

The file is also public. Anyone can open it, so `Disallow: /secret-admin` shows the way. Protect private pages with a login.

## AI crawlers have several names

One company often sends more than one:

- `GPTBot` collects text to train ChatGPT, while `OAI-SearchBot` is for its search with links. You can block the first and keep the second.
- `Google-Extended` isn't a crawler at all, but a switch for training Gemini. It has no effect on Google Search.
- `Mediapartners-Google` belongs to AdSense and ignores the group for everybody. If you show Google ads, don't block it by name.

All of this is a polite request. Serious crawlers follow it, and nothing forces the others to.
