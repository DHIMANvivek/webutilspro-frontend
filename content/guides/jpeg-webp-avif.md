title: JPG, WebP or AVIF? 24 photos, measured three ways
description: We saved 24 photos as JPG, WebP and AVIF and compared their size at the same quality. AVIF won every time. For WebP, the answer depends on how you measure.
lead: "WebP is 30% smaller than JPG" is on thousands of websites. We checked it with 24 photos and three ways to measure quality. One of them turned the result upside down.
finding: 23 to 36% | smaller than JPG is what AVIF photos were at the same quality, by all three measures. For WebP they disagree
date: 2026-12-29
tools: image-compressor, image-converter, og-image-generator
---

## See for yourself

We squeezed one photo of 768 × 512 pixels into 20 KB in each format. That is far too little for a JPG. The pictures show a part of it.

```pictures
/guides/photo-png.webp 320x240 | Original | PNG, 637 KB | A white lighthouse with red-roofed houses under a blue sky with small clouds
/guides/photo-jpg.webp 320x240 | JPG, 20 KB | The sky falls apart into squares, and its colour changes | The same view with visible blocks in the sky and coloured edges
/guides/photo-webp.webp 320x240 | WebP, 20 KB | A smooth sky, but the faint clouds are gone | The same view, smooth, with fewer clouds
/guides/photo-avif.webp 320x240 | AVIF, 20 KB | Closest to the original | The same view, slightly soft, with most of the clouds
```

At this size there is no question who loses. But nobody saves photos like this. The interesting part is what happens at a normal quality.

## Three measures, three answers

"Same quality" sounds simple. A computer has to calculate it, though, and there are several formulas that try to see like a human eye. We took three:

1. **SSIM** compares the brightness of small areas. It's the one behind most claims about WebP.
2. **MS-SSIM** does the same, but also looks at the picture from further away.
3. **PSNR-HVS** weighs each error by how well eyes notice it, and it looks at the colours too.

Then we looked for the WebP and the AVIF that were just as close to the original as a JPG with quality 75. The JPG counts as 100:

```bars
File size at the same quality (JPG with quality 75 = 100)
JPG | 100
WebP, by SSIM | 67
WebP, by MS-SSIM | 88
WebP, by PSNR-HVS | 123
AVIF, by SSIM | 64 | yes
AVIF, by MS-SSIM | 77 | yes
AVIF, by PSNR-HVS | 74 | yes
```

So a WebP is a third smaller, or 12% smaller, or 23% *larger*. The files are the same, only the ruler has changed. The third measure is the only one that looks at colour, and that is WebP's weak side: it stores colours with a smaller range of values than JPG does.

AVIF was smaller every time, whichever measure we used, in each of the 24 photos.

## And at other settings?

Average size compared with a JPG of the quality in the first column:

| JPG quality | WebP, SSIM | WebP, MS-SSIM | AVIF, SSIM | AVIF, MS-SSIM |
|---:|---:|---:|---:|---:|
| 50 | −33% | −15% | −38% | −28% |
| 60 | −33% | −14% | −38% | −27% |
| 75 | −33% | −12% | −36% | −23% |
| 85 | −33% | −11% | −34% | −19% |
| 90 | −31% | −8% | −32% | −18% |

The better the quality you want, the smaller the advantage. By PSNR-HVS, WebP didn't get as close to the original as a JPG with quality 85 in 18 of the 24 photos, not even at quality 95.

## The numbers on the slider are not the same

Quality 75 means something different in each format. If you switch from JPG and want the same result, start here:

| JPG | WebP | AVIF |
|---:|---:|---:|
| 50 | 40 | 47 |
| 60 | 49 | 51 |
| 75 | 68 | 59 |
| 85 | 80 | 69 |
| 90 | 85 | 77 |

These pairs have the same SSIM. If you keep the 85 from your JPG settings for AVIF, you get larger files instead of smaller ones: 94 KB instead of 87 on average.

## Which one should you take?

- **Photos on your website:** AVIF, if your system can make it. Give older browsers a JPG as well. The browser takes the first line it understands:

```
<picture>
    <source srcset="photo.avif" type="image/avif">
    <img src="photo.jpg" width="768" height="512" alt="A lighthouse">
</picture>
```

- **Only one file for everybody:** WebP or a good JPG. WebP is better for skies and soft areas when the file has to be small. JPG opens in every program, also in old ones and in emails.
- **Screenshots and drawings:** Not JPG. A screenshot of our website was 1,959 KB as a PNG and 277 KB as a WebP with quality 85, and the text stayed readable.
- **Your archive:** Keep the original. Every new format starts from it.

AVIF has one price: time. One processor core of our laptop needed 8 thousandths of a second for a JPG, 40 for a WebP and 200 for an AVIF. For a shop with 50,000 pictures of this small size, that's almost three hours.

## What saves more than any format

All of this is about a third. A photo that is 4,000 pixels wide and shown at 800 wastes much more. Shrink it to 1,600 pixels first, and 84% of the pixels are gone, before you have chosen a format. Our [image compressor](/tools/image-compressor) does that and shows before and after side by side. The [converter](/tools/image-converter) changes the format. Both work in your browser, so they write JPG, PNG and WebP. Browsers can show AVIF, but not write it.

## How we did it

On 29 December 2026 we saved each of the 24 [Kodak test photos](https://r0k.us/graphics/kodak/), which are used all over the world to compare picture formats, at 18 quality settings in each format. That makes 1,296 files. JPGs were made with `cjpeg` (progressive), WebP with libwebp at its normal effort (4), and AVIF with `avifenc` at speed 6. We measured the likeness with FFmpeg and compared photo by photo.

**What this can't tell you.** The photos are small and were scanned from film. A modern phone photo has more pixels and less grain. Formulas are not eyes, as this test shows. If a picture is important, look at it yourself.
