title: Is minifying still worth it after gzip and Brotli?
description: We minified 11 well-known CSS and JavaScript files and five web pages, then compressed them. For JavaScript it halves the download, for CSS it hardly matters.
lead: Minifiers promise files that are 20, 50 or 80% smaller. But your server compresses files anyway. We measured what is left of the promise once both work together.
finding: 8% | less to download is what minifying Bootstrap's stylesheet brings once the server compresses it. On disk it looks like 17%
date: 2026-12-29
tools: minifier, code-formatter, http-headers-analyzer
---

## The short answer

- **JavaScript: yes, always.** Even after gzip, the files in our test got 37 to 74% smaller.
- **CSS: it's nice to have.** Modern stylesheets lose 4 to 10%. If your build tool does it anyway, fine.
- **HTML: only a little.** Between 1 and 15% on the pages we tried.
- **First of all, switch on compression.** It takes 66 to 94% off, without touching your files.

## What minifying adds to gzip

```bars
Smaller download thanks to minifying, both versions gzipped
lodash.js | 74% | yes
jQuery | 64% | yes
Bootstrap's JavaScript | 46% | yes
Vue, development version | 39% | yes
Alpine.js | 37% | yes
normalize.css | 55%
animate.css | 10%
Bootstrap's CSS | 8%
Bulma (CSS) | 4%
Font Awesome (CSS) | 4%
```

The darker bars are JavaScript. The odd one out among the stylesheets is normalize.css: 62% of that file are comments.

## Why is there such a difference?

gzip and Brotli look for text that repeats, and store it only once. Spaces, line breaks and `border-radius:` repeat all the time, so they cost next to nothing in a compressed file. Removing them by hand saves almost nothing on top. That is most of what a minifier can do with CSS and HTML.

JavaScript is different, for two reasons:

1. **Names.** A minifier turns `calculateTotalPrice` into `a`. The names in a program are all different, so compression can't do much about them.
2. **Comments.** They are normal sentences, which hardly repeat. 61% of lodash and 34% of jQuery are comments, and nobody's browser needs them.

## All numbers

All sizes are in bytes.

| File | Original | Minified | Original, gzip | Minified, gzip | Minified, Brotli |
|---|---:|---:|---:|---:|---:|
| lodash 4.17.21 | 544,098 | 70,967 | 97,552 | 25,390 | 22,334 |
| jQuery 3.7.1 | 285,314 | 86,987 | 83,890 | 30,416 | 27,495 |
| Bootstrap 5.3.3, JavaScript | 207,819 | 80,413 | 44,361 | 23,816 | 21,144 |
| Vue 3.5.13, development version | 562,700 | 210,499 | 126,932 | 77,888 | 68,110 |
| Alpine.js 3.14.8 | 109,197 | 43,547 | 24,535 | 15,404 | 13,946 |
| Chart.js 4.4.7, already minified | 205,615 | 204,919 | 69,774 | 69,515 | 60,043 |
| Bootstrap 5.3.3, CSS | 281,046 | 232,830 | 33,308 | 30,772 | 22,660 |
| Bulma 1.0.2, CSS | 763,189 | 684,599 | 68,689 | 66,072 | 36,249 |
| Font Awesome 6.6.0, CSS | 132,658 | 108,499 | 23,737 | 22,871 | 18,958 |
| animate.css 4.1.1 | 95,374 | 75,048 | 5,966 | 5,360 | 4,281 |
| normalize.css 8.0.1 | 6,138 | 1,845 | 1,722 | 782 | 600 |

And five ordinary web pages:

| Page | Original, gzip | Minified, gzip | Saved |
|---|---:|---:|---:|
| Homepage of Debian | 4,265 | 3,622 | 15% |
| An article on MDN | 28,749 | 24,610 | 14% |
| Homepage of GOV.UK | 13,268 | 12,131 | 9% |
| A page of Python's documentation | 18,549 | 17,656 | 5% |
| A Wikipedia article | 110,347 | 108,788 | 1% |

## Brotli beats the minifier

Look at Bootstrap's stylesheet again. Minifying saves 2,536 bytes of the download. Changing from gzip to Brotli saves another 8,112. For Bulma, Brotli cuts the download nearly in half.

These are the numbers for Brotli's highest level, 11. It's slow, so it is meant for files that are compressed once and sent a thousand times. Many hosting services do this for you. Servers that compress every answer on the spot use a lower level, and then the gain is smaller: with level 5, Bootstrap's stylesheet has 28,187 bytes instead of 22,660.

## Check your own server

```
curl -sI -H "Accept-Encoding: br, gzip" https://www.example.com/style.css
```

If the answer has a line `content-encoding: br` or `gzip`, all is well. If not, start there. In Nginx, `gzip on;` alone isn't enough, because it only covers HTML by default. Add the other types:

```
gzip on;
gzip_types text/css application/javascript application/json image/svg+xml;
```

Pictures, videos and WOFF2 fonts are compressed already. Leave them out.

## The order we would follow

1. Switch on compression for all text files.
2. Minify JavaScript. Vite, Next.js, webpack and the like do it in the production build. For a single file, use our [minifier](/tools/minifier).
3. Offer Brotli, if your server or host can.
4. Minify CSS, if it costs you nothing.
5. Before you fight for the last 2% of your HTML, look at your pictures. [One photo in the wrong format](/guides/jpeg-webp-avif) weighs more than all of this together.

## How we did it

On 29 December 2026 we took the uncompressed files from the packages' official releases and ran them through our own minifier, which uses Terser for JavaScript. The gzip sizes are for level 6, the usual setting, and Brotli is at level 11 unless we say otherwise.

**What this can't tell you.** We compared the size of the downloads, not how fast a page feels. Minified code may also start a little sooner, because the browser has less to read. We didn't measure that.
