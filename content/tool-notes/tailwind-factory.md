runs: device
privacy: Your colours and the code stay in this page.

---

## One colour in, eleven shades out

You enter your brand colour, and the tool works out the whole scale from 50 to 950. It isn't simply mixed with white and black, because that makes light shades look dusty. The lightness changes in steps that look even to the eye, using a colour space called OKLCH.

**Your own colour stays in it, exactly as you typed it.** It's placed where its lightness fits best, and marked with *yours*. That's not always 500:

| Your colour | Lands on | First shade that carries white text |
|---|---:|---|
| Dark green `#0f6a5a` | 700 | 600, `#2e806f` |
| Blue `#2563eb` | 600 | 600, the colour itself |
| Bright green `#22c55e` | 400 | 600, `#00873b` |
| Orange `#ff6a3d` | 400 | 600, `#c33900` |
| Yellow `#ffcc1a` | 200 | 600, `#896c00` |

The yellow shows the problem: a shade that carries white text isn't yellow any more, but brown. With a yellow, orange or light green brand, keep the real colour for the button and write on it in black.

## Which shade for what?

| Shade | Use it for |
|---|---|
| 50, 100 | Backgrounds of sections, chosen rows in a table |
| 200, 300 | Lines and borders |
| 400, 500 | Icons, charts, the ring around a field |
| 600, 700 | Buttons and links |
| 800, 900 | Text on a light background of the same colour |
| 950 | A dark page |

The numbers on the squares show the contrast of the text on them. For small text you need 4.5.

## The second scale is a grey

It has a trace of your colour in it. Next to a green logo, a plain grey looks slightly red, and this one doesn't. You'll use it more than the colour itself: for text, borders and backgrounds.

## Put it into your project

**Tailwind 4:** copy the block into your main CSS file, in place of the line `@import "tailwindcss";`. Then `bg-brand-600` and `text-brand-grey-700` work at once.

**Tailwind 3:** copy it into `tailwind.config.js`. If you already have a config, take only the part inside `extend`, so that the normal colours stay.

**Without Tailwind:** choose *CSS variables* and write `background: var(--brand-600)`.

## Careful with the spacing unit

It changes everything at once: `p-4`, `gap-6`, `h-10`. Going from 4 to 5 pixels makes the whole page a quarter bigger. Try it on one page first.
