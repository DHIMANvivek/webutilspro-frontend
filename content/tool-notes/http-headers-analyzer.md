runs: server
privacy: Our server opens the address you enter once, the way a browser would, and reads the headers. It doesn't look for anything else and keeps nothing.

---

## What the headers protect against

On 29 December 2026 we ran this check on the homepages of 53 well-known websites. The last column shows how many of them send each header:

| Header | What it stops | Sites |
|---|---|---:|
| Strict-Transport-Security | Someone in the same Wi-Fi leading a visitor to a fake copy over plain http | 48 |
| X-Frame-Options, or `frame-ancestors` in the policy | Other websites showing your page invisibly to steal clicks | 45 |
| X-Content-Type-Options | An uploaded "picture" that runs as a script | 36 |
| Content-Security-Policy with a rule for scripts | Code that somebody smuggled into your page | 32 |
| Referrer-Policy | Full addresses, with everything in them, going to other websites | 20 |
| Permissions-Policy | Embedded code asking for the camera or the location | 12 |

Ten of the 53 get an A here, so a B or C puts you in good company. All results are in [our guide](/guides/security-headers-of-popular-sites).

## A sensible order

1. **X-Content-Type-Options: nosniff** and **X-Frame-Options: SAMEORIGIN** take two lines and rarely break anything. Skip the second if others embed your page on purpose, for example a map or a player.
2. **Strict-Transport-Security** comes next, but start with five minutes (`max-age=300`). A browser that has seen it refuses http until the time is over, and you can't take that back. Go to a year when everything works, and add `includeSubDomains` only if every subdomain has https.
3. **Content-Security-Policy** takes real work. Send it as `Content-Security-Policy-Report-Only` first. Nothing is blocked then, and the browser's console lists what would have been.

## A policy can be there and still do nothing

```
script-src 'self' 'unsafe-inline'
```

This looks strict, but a smuggled `<script>` is exactly the kind of inline code that `'unsafe-inline'` allows. Half of the sites with a rule for scripts have this gap. The way out is a random number that your server puts into the header and into each of its own script tags, called a nonce. Browsers then ignore `'unsafe-inline'`.

## What the grade doesn't tell you

- It's one page at one moment. The page behind your login may send different headers, so check that one in the browser's network tab.
- Headers are the second line of defence. A website with an A can still have a hole in its code, and one with an E may be a plain page with nothing to steal.
- You changed something and see no difference? A cache or CDN in front of your server may still hold the old answer.
