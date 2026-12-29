// Draws the 1200 × 630 picture that shows up when a link is shared.
import { contrast, parseColor } from './color';
import type { Picture } from './image';

export const SIZE = { width: 1200, height: 630 };
export type Layout = 'plain' | 'bar' | 'split' | 'big';

export interface Card { title: string; text: string; site: string; layout: Layout; paper: string; ink: string; accent: string; size: number; font: string; photo?: Picture; logo?: Picture }

/** Black or white, whichever is easier to read on a colour. */
export const readable = (colour: string) => { const rgb = parseColor(colour) ?? [0, 0, 0]; return contrast(rgb, [0, 0, 0]) >= contrast(rgb, [255, 255, 255]) ? '#000000' : '#ffffff'; };

function wrap(context: CanvasRenderingContext2D, text: string, width: number) {
    return text.split('\n').flatMap((paragraph) => {
        const lines: string[] = [];
        let line = '';
        for (const word of paragraph.split(/\s+/).filter(Boolean)) {
            const next = line ? `${line} ${word}` : word;
            if (line && context.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
        }
        return line ? [...lines, line] : lines;
    });
}

/** Fills an area with a picture, cutting off what sticks out. */
function cover(context: CanvasRenderingContext2D, picture: Picture, x: number, y: number, width: number, height: number) {
    const scale = Math.max(width / picture.width, height / picture.height);
    const [w, h] = [picture.width * scale, picture.height * scale];
    context.save();
    context.beginPath();
    context.rect(x, y, width, height);
    context.clip();
    context.drawImage(picture.source, x + (width - w) / 2, y + (height - h) / 2, w, h);
    context.restore();
}

/** Returns true when all of the text fits. */
export function drawCard(canvas: HTMLCanvasElement, { title, text, site, layout, paper, ink, accent, size, font, photo, logo }: Card) {
    const { width, height } = SIZE;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d')!;
    context.fillStyle = paper;
    context.fillRect(0, 0, width, height);
    context.textBaseline = 'alphabetic';

    let [left, room] = [80, width - 160];
    if (layout === 'split') {
        const from = 760;
        if (photo) cover(context, photo, from, 0, width - from, height);
        else { context.fillStyle = accent; context.fillRect(from, 0, width - from, height); }
        room = from - left - 60;
    } else if (photo) {
        cover(context, photo, 0, 0, width, height);
        // Tinted, so that the text stays readable on any photo.
        context.globalAlpha = 0.78;
        context.fillStyle = paper;
        context.fillRect(0, 0, width, height);
        context.globalAlpha = 1;
    }
    if (layout === 'bar') { context.fillStyle = accent; context.fillRect(0, 0, 28, height); left = 100; room = width - 180; }
    if (layout === 'big') { context.fillStyle = accent; context.fillRect(0, height - 132, width, 132); }

    context.fillStyle = ink;
    context.font = `800 ${size}px ${font}`;
    context.letterSpacing = `${-size * 0.02}px`;
    const heading = wrap(context, title, room);
    const headingHeight = heading.length * size * 1.08;
    context.letterSpacing = '0px';
    const small = Math.max(26, Math.round(size * 0.42));
    context.font = `400 ${small}px ${font}`;
    const body = layout === 'big' ? [] : wrap(context, text, room);
    const bodyHeight = body.length ? body.length * small * 1.4 + 26 : 0;

    const bottom = layout === 'big' ? height - 132 : site || logo ? height - 130 : height - 60;
    let y = Math.max(60, (bottom - headingHeight - bodyHeight) / 2 + (layout === 'big' ? 0 : 10));
    const fits = y + headingHeight + bodyHeight <= bottom + 6;

    context.font = `800 ${size}px ${font}`;
    context.letterSpacing = `${-size * 0.02}px`;
    for (const line of heading) { context.fillText(line, left, y + size * 0.86); y += size * 1.08; }
    context.letterSpacing = '0px';
    y += 26;
    context.font = `400 ${small}px ${font}`;
    context.globalAlpha = 0.82;
    for (const line of body) { context.fillText(line, left, y + small * 0.95); y += small * 1.4; }
    context.globalAlpha = 1;

    const base = layout === 'big' ? height - 66 : height - 74;
    let x = left;
    if (logo) {
        const tall = 52;
        const wide = (logo.width / logo.height) * tall;
        context.drawImage(logo.source, x, base - tall / 2, wide, tall);
        x += wide + 18;
    }
    if (site) {
        context.font = `700 32px ${font}`;
        context.fillStyle = layout === 'big' ? readable(accent) : ink;
        context.textBaseline = 'middle';
        context.fillText(site, x, base + 2);
    }
    return fits;
}

const js = (text: string) => JSON.stringify(text);

/** A file for Next.js that draws the same card on the server. The title is a variable, so that every page can have its own. */
export function nextCode({ title, text, site, layout, paper, ink, accent, size }: Card) {
    const small = Math.max(26, Math.round(size * 0.42));
    const heading = `<div style={{ fontSize: ${size}, fontWeight: 800, lineHeight: 1.08, letterSpacing: ${Number((-size * 0.02).toFixed(1))} }}>{title}</div>`;
    const lines = layout === 'big' ? [
        `<div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '${paper}', color: '${ink}' }}>`,
        `  <div style={{ flex: 1, display: 'flex', alignItems: 'center', padding: '0 80px' }}>`,
        `    ${heading}`,
        '  </div>',
        `  <div style={{ height: 132, display: 'flex', alignItems: 'center', padding: '0 80px', background: '${accent}', color: '${readable(accent)}', fontSize: 32, fontWeight: 700 }}>{${js(site)}}</div>`,
        '</div>',
    ] : [
        `<div style={{ width: '100%', height: '100%', display: 'flex', background: '${paper}', color: '${ink}' }}>`,
        ...(layout === 'bar' ? [`  <div style={{ width: 28, background: '${accent}' }} />`] : []),
        `  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '${{ plain: '0 80px', bar: '0 80px 0 72px', split: '0 60px 0 80px' }[layout]}' }}>`,
        `    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>`,
        `      ${heading}`,
        ...(text ? [`      <div style={{ marginTop: 26, fontSize: ${small}, lineHeight: 1.4, opacity: 0.82 }}>{${js(text)}}</div>`] : []),
        '    </div>',
        ...(site ? [`    <div style={{ height: 130, display: 'flex', alignItems: 'center', paddingBottom: 18, fontSize: 32, fontWeight: 700 }}>{${js(site)}}</div>`] : []),
        '  </div>',
        ...(layout === 'split' ? [`  <div style={{ width: 440, background: '${accent}' }} />`] : []),
        '</div>',
    ];
    return `// app/opengraph-image.tsx
import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = ${js(title)};

export default function Image() {
  // In a folder such as app/blog/[slug], take { params } here and look up the title of the page.
  const title = ${js(title)};
  // Next.js brings one font in one weight. For bold text, add your font file as "fonts" next to the size.
  return new ImageResponse(
    (
${lines.map((line) => `      ${line}`).join('\n')}
    ),
    { ...size },
  );
}`;
}

const html = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** The lines that make chat apps and social networks pick up the picture. */
export const metaTags = ({ title, text, site }: Card) => `<meta property="og:title" content="${html(title)}">
<meta property="og:description" content="${html(text)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${html(site)}">
<meta property="og:url" content="https://example.com/page">
<meta property="og:image" content="https://example.com/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`;
