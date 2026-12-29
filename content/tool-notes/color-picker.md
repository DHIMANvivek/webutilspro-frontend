runs: device
privacy: Colours and gradients are worked out in this page. When you pick from the screen, only the one colour you click on is read.

---

## Color Tools for Designers & Developers

One colour can be written in several ways. They all mean the same dot on the screen, but they answer different questions:

| Notation | The same green | Good for |
|---|---|---|
| HEX | `#0f6a5a` | Passing it on. Every program understands it |
| RGB | `rgb(15 106 90)` | Adding transparency: `rgb(15 106 90 / 50%)` |
| HSL | `hsl(169 75% 24%)` | Turning the colour wheel by hand |
| OKLCH | `oklch(47.1% 0.083 176.9)` | Making lighter and darker versions that match |

The field above takes all four, and CSS names such as `tomato` or `teal`.

## Why HSL can fool you

HSL says that pure yellow and pure blue are equally light, 50% each. Look at them on white paper:

| Colour | Lightness in HSL | Lightness in OKLCH | Contrast on white |
|---|---:|---:|---:|
| Yellow `#ffff00` | 50% | 97% | 1.07 : 1 |
| Blue `#0000ff` | 50% | 45% | 8.59 : 1 |

You can't read yellow text on white at all, while blue is easy. OKLCH measures lightness the way eyes do. The row of shades above is made with it. That's why 300 of one colour looks as light as 300 of another, and why you can swap a brand colour without choosing everything again.

## The grey hole in a gradient

Go from blue to yellow, and the middle turns out to be `#808080`, a plain grey. The browser mixes red, green and blue separately, and the two colours cancel each other out.

Three ways around it:

1. **Tick *Keep the middle bright*.** The browser then walks around the colour wheel instead of cutting through the centre. Older browsers get the normal version, which is why the CSS has two lines.
2. **Add a third colour** in the middle, for example a green.
3. **Choose neighbours.** Colours that are close on the wheel, such as yellow and orange, never go grey.

## Good to know

- **The picker for the whole screen** is in Chrome and Edge on a computer. It takes a colour from any window, even from a photo or a video. Firefox and Safari don't have it.
- **Text on a gradient** needs enough contrast at its lightest *and* its darkest place. Check both ends with the [contrast checker](/tools/contrast-checker).
- **Stripes in a large gradient** appear when two colours are very close. Use a bit more difference, or a shorter distance.
- **The printed colour looks different.** Screens add light and paper swallows it. Bright greens and oranges don't exist in normal printing ink.
