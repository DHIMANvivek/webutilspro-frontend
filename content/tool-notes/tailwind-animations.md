runs: device
privacy: Everything happens in this page. The code is yours to use, without a licence or a mention.

---

## How long should it take?

A good animation is over before anyone notices it. These are starting points that work:

| What moves | Time | Speed curve |
|---|---|---|
| A button reacts to a click | 0.1 to 0.2 s | Slows down |
| A menu or a hint opens | 0.15 to 0.25 s | Slows down |
| A card or a dialog appears | 0.3 to 0.5 s | Slows down |
| Something leaves | Shorter than it came | Speeds up |
| A loading shimmer | 1.5 to 2 s, for ever | Even |

If several things appear one after another, wait 50 to 80 milliseconds between them. Beyond five items, let the rest come together, or people wait for your page to finish dancing.

## Where the code goes

With **Tailwind 4**, it goes into your CSS file, inside `@theme`. With **Tailwind 3**, it goes into `tailwind.config.js`. If your project has no config file, you have version 4. After that, the class works like any other, also with `hover:` or `md:` in front.

## The class is there, but nothing moves

1. **The element is a `span` or a link.** Movement does nothing on inline elements. Add `inline-block`.
2. **The name is put together in code.** Tailwind only finds whole words. `animate-${name}` isn't one, so write out all the class names.
3. **You turned animations off yourself.** The classes start with `motion-safe:`, and that respects the setting in Windows, macOS and phones. Look there first.
4. **It played before you looked.** An element further down starts when the page loads, not when it comes into view. For that you need a few lines of JavaScript that add the class.

## Keep it smooth

Moving, turning, scaling and fading are done by the graphics chip. That's what almost all animations here use. Blur, shadows and moving backgrounds have to be painted again for each frame. One of them is fine. Twenty in a list make a cheap phone stutter.

## Be kind

For some people, movement causes dizziness or migraines. Leave `motion-safe:` in place. And anything that moves for more than five seconds next to text needs a way to stop it. That is part of the [accessibility rules](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html), and it makes the text easier to read for everybody.
