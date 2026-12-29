title: How much damage can a QR code take? We broke 11,640
description: The famous "30% error correction" is misleading. We damaged 11,640 QR codes with spots, logos and scratches and tried to read them. See what really still scans.
lead: "A QR code still works if 30% of it is missing" is repeated everywhere. We damaged 11,640 codes on purpose and tried to read them with three programs. The truth is less generous, and it depends on where the damage is.
finding: 18% | of its area is what a QR code at the highest level can lose in one spot. The number you usually hear is 30%
date: 2026-12-29
tools: qr-code-generator, contrast-checker, color-picker
---

## Try it yourself: which of these still work?

All six contain the same link to our list of guides. Point your phone at them, one by one. Cover the others with your hand.

```pictures three
/guides/qr-spot.svg 410x410 | 1. A spot over 15% | Highest level. Read by all three programs | QR code with a large brown square right of the middle
/guides/qr-logo-highest.svg 410x410 | 2. A logo over 15% | Highest level. Read by all three | QR code with a round green logo on white in its centre
/guides/qr-logo-normal.svg 410x410 | 3. The same logo | Normal level. Read by none | A coarser QR code with the same logo in its centre
/guides/qr-corner.svg 410x410 | 4. A corner square with a gap | Highest level. Read by none | QR code whose upper left corner square has lost its top edge
/guides/qr-scratches.svg 410x410 | 5. Fine scratches, 4% | Highest level. Read by none | QR code that looks almost normal, with single squares flipped all over
/guides/qr-yellow.svg 410x410 | 6. Yellow on white | No damage at all. Read by two of three | Yellow QR code on a white background
```

Number 5 is the surprise. It looks almost perfect, and it is broken beyond repair. If your phone reads number 3, 4 or 5 anyway, it's better than the programs in our test. The person who scans your flyer may not have that phone.

## The four levels, promised and measured

When you make a QR code, you can choose how much repair information goes into it. These are the official numbers next to ours:

| Level | Official number | One spot | Logo in the middle | Fine scratches |
|---|---:|---:|---:|---:|
| L, low | 7% | 2% | 2% | under 1% |
| M, normal | 15% | 6% | 6% | 1% |
| Q, high | 25% | 12% | 12% | 2% |
| H, highest | 30% | 18% | 18% | 2% |

The columns on the right show how much of the code's area may be damaged. For logos, all three programs still read every code at that size. For spots and scratches, the best of the three read at least 98 of 100.

It ends quite suddenly. This is how many codes the best program could read with one spot on them:

| Size of the spot | L | M | Q | H |
|---|---:|---:|---:|---:|
| 2% of the area | 100% | 100% | 100% | 100% |
| 4% | 88% | 100% | 100% | 100% |
| 6% | 31% | 100% | 100% | 100% |
| 8% | 6% | 91% | 100% | 100% |
| 10% | 1% | 59% | 100% | 100% |
| 12% | 0% | 23% | 99% | 100% |
| 15% | 0% | 1% | 68% | 100% |
| 18% | 0% | 0% | 19% | 98% |
| 21% | 0% | 0% | 0% | 43% |
| 25% | 0% | 0% | 0% | 2% |

## Why isn't it 30%?

The official number is right, but it counts something else. A QR code stores its data in groups of eight squares. At the highest level, about 30% of these *groups* can be repaired. Two things get lost when people turn that into "30% of the code":

- **A group is lost if a single square in it is wrong.** That is why fine scratches are so bad. If 4% of all squares flip at random, 28% of the groups have a mistake.
- **Not every square belongs to a group.** The three corner squares and the lines between them hold no data. They can't be repaired at all.

## The corners are what matters most

The three big squares in the corners tell a camera "here is a QR code, and this is its size". We hid parts of one of them in 5,040 more pictures, small and large ones, at two levels:

| What is hidden on one corner square | Codes that anybody could read |
|---|---:|
| All of it, or half | 0% |
| A white gap across it, only one row of squares wide | 0% |
| A dark spot over a quarter of it | 67% |
| Dirt in the middle, or on one row at the edge, as dark as the code | 100% |

The white gap covers about 0.6% of the area. In the right place, that is all it takes, and the highest level doesn't help. The camera looks for the pattern dark, light, dark, light, dark, and the gap interrupts it.

## What that means for you

**Logos.** Choose the highest level and keep the logo below 40% of the code's width. That is 16% of the area, just under the limit. With 30% of the width you have a good reserve for dirt and bad light. A logo at the normal level is asking for trouble.

**Stickers and price tags.** Never put one on a corner. In the middle, a sticker does less harm than you would think.

**Folds.** Don't fold a flyer through a corner square. White cracks in the ink are the worst kind of damage.

**Doors, floors, work clothes.** Scratches add up quickly, and no level saves you from them. Print the code larger, protect it with foil, and replace it in time.

**Colours.** Dark on light always worked in our test, also dark green, red and grey on white, and black on yellow. Yellow or light grey on white failed in one of the three programs. So did white on black.

**Should you always take the highest level?** No. It makes the code finer, and a finer code has to be printed larger to be read from the same distance. For a clean code on a screen or an invoice, the normal level is fine.

## How we did it

On 29 December 2026 we made codes for 60 different links of 38 or 39 characters, at all four levels. We damaged them with a program: 6,600 times with one square spot in white, dark grey or brown at a random place outside the corners, 2,400 times with a logo in the middle, 1,920 times with scattered squares, and 720 times on a corner. Each picture was blurred a little, as in a camera, and given to three free programs that many apps are built on: [ZXing](https://github.com/zxing-cpp/zxing-cpp), [ZBar](https://github.com/undecaf/zbar-wasm) and [jsQR](https://github.com/cozmo/jsQR). ZXing was the best with spots, and jsQR the weakest.

**What this can't tell you.** These were clean pictures, seen straight from the front. A real photo, taken at an angle and in bad light, uses up part of the reserve. On the other hand, the cameras of iPhones and Android phones have their own readers, which can't be tested in the same way. They may do better with a damaged corner.

You can make codes for all four levels with our [QR code generator](/tools/qr-code-generator). It reads every code back before you download it.
