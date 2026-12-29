runs: device
privacy: The two colours are compared in this page. Nothing is sent.

---

## What the number means

Black on white has a contrast of 21 to 1, and a colour on itself 1 to 1. The [international rules for websites (WCAG)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) ask for 4.5 for normal text and 3 for large text. That's the level called AA. Laws and contracts nearly always mean this one. AAA asks for 7 and is meant for readers with poor eyesight.

It isn't only about people with glasses. Try reading light grey text on a phone in the sun.

## Popular colours that fail

These are used as text on white all over the web. Most of them don't pass. The last column shows the nearest colour that does:

| Colour | Its code | On white | Nearest that passes |
|---|---|---:|---|
| Orange | `#f59e0b` | 2.15 | `#a76900` |
| Green | `#22c55e` | 2.28 | `#00893c` |
| Light grey | `#9ca3af` | 2.54 | `#717782` |
| Blue | `#3b82f6` | 3.68 | `#2c72e5` |
| Red | `#ef4444` | 3.76 | `#df3337` |
| Grey | `#777777` | 4.48 | `#767676` |

The last line is a classic. `#777` misses by a hair, and rounding it up to 4.5 doesn't count.

This works in both directions: white text on an orange button has the same 2.15. Put dark text on it instead. Black on that orange has 9.78.

## What has to pass, and what doesn't

| Part | Needs |
|---|---|
| Normal text, also in a form's empty field | 4.5 |
| Text from 24 pixels, or bold from 18.66 pixels | 3 |
| Icons, the border of a field, the outline when you press Tab | 3 |
| Logos, pure decoration, buttons that are switched off | Nothing |

## Where people forget to look

- **Text on a photo.** Measure at the lightest spot. A dark layer over the picture helps more than a shadow behind the letters.
- **Links inside a text.** If only the colour tells them apart, they also need 3 to 1 against the text around them. An underline is simpler.
- **The mouse on a button.** The second colour counts as well.
- **Transparent text.** Grey made with `opacity` changes with what is behind it. Pick the final colour from your screen and check that.

## Contrast isn't everything

About one man in twelve can't tell certain reds and greens apart, whatever the contrast is. So never say something with colour alone. A red border *and* the words "Please enter your email" reach everybody.
