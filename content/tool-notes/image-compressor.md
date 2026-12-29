runs: device
privacy: The picture is made smaller by your own browser and never uploaded.

---

## Why Compress Images?

A phone photo has three to ten megabytes. On a website, that's what your visitors wait for, and pay for on a mobile plan. In an email, five of them hit the limit. Nearly all of those bytes describe details that nobody can see on a screen.

## How much can you take away?

We saved the 24 [Kodak test photos](https://r0k.us/graphics/kodak/) with this tool's settings. They have 768 × 512 pixels, and this is the average:

| Quality | JPG | WebP |
|---:|---:|---:|
| 95% | 163 KB | 144 KB |
| 90% | 114 KB | 99 KB |
| 85% | 91 KB | 75 KB |
| 75% | 67 KB | 49 KB |
| 60% | 50 KB | 41 KB |
| 50% | 43 KB | 36 KB |

The top of the table is where the savings are. From 95 to 85, a JPG loses almost half its weight, and you'd have to zoom in to find a difference. From 60 to 50 you gain little, and skies start to show small squares.

**Start at 75 to 85.** Then drag the yellow line across the picture and look at the hard spots: hair, grass, a blue sky and text. Is WebP really better than JPG at the same quality? [We measured it three ways](/guides/jpeg-webp-avif), and got three answers.

## Image Compression Best Practices

1. **Shrink first.** A photo from a phone is about 4,000 pixels wide. If it's shown 800 wide on your page, 1,600 is enough even for sharp phone screens. That alone removes more than four fifths of the pixels.
2. **Always start from the original.** Every time a JPG is saved again, a bit more is lost. Ten rounds are easy to see.
3. **Don't use JPG for text.** Letters get a grey fog around them. For screenshots take WebP, or PNG.
4. **Give each picture a size in your page.** `width` and `height` in the HTML keep the text from jumping while it loads.

## "The file must be under 200 KB"

Forms for visas, exams and jobs ask for this all the time. Choose *File size* instead of *Quality* and enter the number. The tool looks for the best quality that fits. If even the lowest one is too big, it makes the picture a step smaller and tries again.

Sometimes such a form also wants exact pixels or a certain format. Read that part first, because a WebP is refused by many older websites. JPG always works.

## It didn't get smaller?

Then somebody has compressed it before. Pictures from chat apps and social networks are already small. Saving them again costs quality and gains nothing.
