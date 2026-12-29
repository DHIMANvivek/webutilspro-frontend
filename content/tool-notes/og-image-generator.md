runs: device
privacy: The picture is drawn on your device. Your texts, photos and logo aren't uploaded.

---

## One size for all of them

The picture that shows up when someone shares your link has 1200 × 630 pixels. The two networks with published rules both accept that:

| Network | Its rules |
|---|---|
| Facebook | [Best from 1200 × 630, at least 200 × 200, up to 8 MB](https://developers.facebook.com/docs/sharing/webmasters/images/) |
| LinkedIn | [At least 1200 × 627, up to 5 MB. Below 401 pixels in width it becomes a tiny thumbnail](https://www.linkedin.com/help/linkedin/answer/a521928/making-your-website-shareable-on-linkedin) |

## Draw it for a phone

Nobody sees the picture at full size. If a chat shows it 300 pixels wide, that's a quarter, and a 40-pixel line of text shrinks to 10. So:

- Use few words, and make them big. A title of four to eight words works best.
- Don't repeat the title of the page. Most apps print it right below the picture. A number, a result or a question gives people a reason to click.
- Keep the edges free. Some apps crop to a square, and only the middle survives.

To check, zoom out in your browser until the preview is as wide as your thumb is long. Can you still read it?

## No picture when you share the link?

1. **The address isn't complete.** It has to start with `https://`. `/og-image.png` isn't enough.
2. **A script adds the tags.** Most apps only read the HTML that your server sends. Look with "View page source", not in the inspector.
3. **The picture is out of reach,** behind a login, on a test server or blocked by robots.txt. Open its address in a private window.
4. **It's an SVG.** Use PNG or JPG.

## You changed it, and the old one still shows

The networks keep a copy. Ask for a new one with Facebook's [Sharing Debugger](https://developers.facebook.com/tools/debug/) or LinkedIn's [Post Inspector](https://www.linkedin.com/post-inspector/). For chat apps, give the picture a new name, such as `share-2.png`. Messages that were already sent keep the old one.

## A different picture for every page

Making them by hand is fine for ten pages. For more, choose *Next.js* above. You get a file that draws the card on your server. Put it into the folder of your blog posts, look up the title there, and every post gets its own picture. For other systems, the same idea works with any tool that turns HTML into a picture.
