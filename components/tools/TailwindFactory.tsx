'use client';

import { useMemo, useState } from 'react';
import { contrast, oklchToRgb, rgbToOklch, shades, toHex, type Rgb } from '@/lib/color';
import { copyText } from '@/lib/browser';
import ColorField from '@/components/bench/ColorField';
import { Choice, CopyButton, RangeField, TextField } from '@/components/bench/controls';

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [17, 24, 39];
/** The sizes Tailwind 3 has by default, in units. Tailwind 4 works them out by itself. */
const SPACES = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96];
const CORNERS: [string, number][] = [['sm', 0.5], ['md', 0.75], ['lg', 1], ['xl', 1.5], ['2xl', 2]];

type Scale = ReturnType<typeof shades>;
const rem = (value: number) => `${Number(value.toFixed(4))}rem`;

/** A grey with a trace of the main colour in it, so that both look related. */
const greyFrom = (color: Rgb) => { const [, chroma, hue] = rgbToOklch(color); return shades(oklchToRgb(0.55, Math.min(0.018, chroma), hue)); };

const EXPORTS: [string, string, (names: [string, Scale][], radius: number, unit: number) => string][] = [
    ['v4', 'Tailwind 4', (names, radius, unit) => `@import "tailwindcss";

@theme {
${names.map(([name, scale]) => scale.map(({ step, rgb }) => `  --color-${name}-${step}: ${toHex(rgb)};`).join('\n')).join('\n\n')}

${CORNERS.map(([size, factor]) => `  --radius-${size}: ${rem(radius * factor)};`).join('\n')}

  --spacing: ${rem(unit / 16)};
}`],
    ['v3', 'Tailwind 3', (names, radius, unit) => `// tailwind.config.js
module.exports = {
  content: ['./src/**/*.{html,js,jsx,ts,tsx,vue,svelte}'],
  theme: {
    extend: {
      colors: {
${names.map(([name, scale]) => `        '${name}': {\n${scale.map(({ step, rgb }) => `          ${step}: '${toHex(rgb)}',`).join('\n')}\n        },`).join('\n')}
      },
      borderRadius: {
${CORNERS.map(([size, factor]) => `        '${size}': '${rem(radius * factor)}',`).join('\n')}
      },${unit === 4 ? '' : `
      spacing: {
${SPACES.map((space) => `        '${space}': '${rem((space * unit) / 16)}',`).join('\n')}
      },`}
    },
  },
};`],
    ['css', 'CSS variables', (names, radius, unit) => `:root {
${names.map(([name, scale]) => scale.map(({ step, rgb }) => `  --${name}-${step}: ${toHex(rgb)};`).join('\n')).join('\n\n')}

${CORNERS.map(([size, factor]) => `  --radius-${size}: ${rem(radius * factor)};`).join('\n')}

  --space: ${rem(unit / 16)};
}`],
];

export default function TailwindFactory() {
    const [colour, setColour] = useState<Rgb>([15, 106, 90]);
    const [name, setName] = useState('brand');
    const [radius, setRadius] = useState(8);
    const [unit, setUnit] = useState(4);
    const [target, setTarget] = useState('v4');
    const [copied, setCopied] = useState('');

    const scale = useMemo(() => shades(colour), [colour]);
    const greys = useMemo(() => greyFrom(colour), [colour]);
    const safe = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand';
    const code = EXPORTS.find(([id]) => id === target)![2]([[safe, scale], [`${safe}-grey`, greys]], radius / 16, unit);

    const at = (list: Scale, step: number) => toHex(list.find((item) => item.step === step)!.rgb);
    // The lightest shade from 500 on that carries white text, for buttons.
    const solid = scale.find(({ step, rgb }) => step >= 500 && contrast(rgb, WHITE) >= 4.5) ?? scale[8];
    const copy = async (hex: string) => { await copyText(hex); setCopied(hex); setTimeout(() => setCopied(''), 1400); };

    return (
        <div className="space-y-4">
            <div className="wup-sheet p-5 md:p-6">
                <div className="grid items-start gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
                    <ColorField label="Your colour" value={colour} onChange={setColour} paste />
                    <TextField label="Its name in the code" onSheet mono value={name} onChange={setName} />
                    <RangeField label="Corners" onSheet value={radius} onChange={setRadius} min={0} max={24} unit=" px" />
                    <RangeField label="Spacing unit" onSheet value={unit} onChange={setUnit} min={3} max={6} step={0.25} unit=" px" />
                </div>
                {([[safe, scale], [`${safe}-grey`, greys]] as const).map(([title, list]) => (
                    <section key={title} className="mt-6">
                        <h2 className="font-display text-lg font-bold">{title}</h2>
                        <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6 lg:grid-cols-11">
                            {list.map(({ step, rgb, isBase }) => {
                                const hex = toHex(rgb);
                                const [onWhite, onBlack] = [contrast(rgb, WHITE), contrast(rgb, BLACK)];
                                const text = onWhite >= onBlack ? '#ffffff' : '#111827';
                                return (
                                    <button key={step} type="button" onClick={() => copy(hex)} className="flex min-h-[6.5rem] flex-col justify-between rounded-md p-2.5 text-left" style={{ background: hex, color: text }}>
                                        <span className="font-bold">{step}{isBase && title === safe && <span className="font-normal"> yours</span>}</span>
                                        <span className="font-mono text-[0.8125rem] leading-5">{copied === hex ? 'Copied' : hex}<br />{Math.max(onWhite, onBlack).toFixed(1)}:1</span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                ))}
                <p className="mt-3 text-sm leading-6 text-muted">Click a shade to copy it. The last number is the contrast of the text you see on it. Small text needs 4.5:1.</p>
            </div>

            <div className="wup-bench">
                <div className="p-5 md:p-7" style={{ background: at(greys, 50), color: at(greys, 900) }}>
                    <div className="bg-white shadow-sheet" style={{ borderRadius: radius, padding: unit * 6, color: at(greys, 900) }}>
                        <p className="text-sm font-bold" style={{ color: toHex(solid.rgb) }}>New</p>
                        <p className="font-display text-2xl font-extrabold">Order bread for tomorrow</p>
                        <p style={{ marginTop: unit * 2, color: at(greys, 600) }}>Choose before 6 pm and pick it up from 7:30.</p>
                        <p className="border" style={{ marginTop: unit * 4, padding: `${unit * 2.5}px ${unit * 3}px`, borderRadius: radius * 0.75, borderColor: at(greys, 300), color: at(greys, 500) }}>Name for the order</p>
                        <div className="flex flex-wrap" style={{ marginTop: unit * 4, gap: unit * 2 }}>
                            <span className="font-bold text-white" style={{ background: toHex(solid.rgb), borderRadius: radius * 0.75, padding: `${unit * 2.5}px ${unit * 5}px` }}>Order</span>
                            <span className="font-bold" style={{ background: at(scale, 100), color: at(scale, 800), borderRadius: radius * 0.75, padding: `${unit * 2.5}px ${unit * 5}px` }}>See the menu</span>
                        </div>
                    </div>
                    <p className="mt-4 text-[0.9375rem]" style={{ color: at(greys, 700) }}>The button uses {safe}-{solid.step}, the lightest shade that white text can be read on.</p>
                </div>
                <div className="flex min-w-0 flex-col p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2"><Choice label="Code for" onSheet options={EXPORTS.map(([id, title]) => [id, title] as const)} value={target} onChange={setTarget} /><CopyButton text={code} /></div>
                    <pre className="wup-code mt-3 max-h-[28rem] flex-1" tabIndex={0}>{code}</pre>
                </div>
            </div>
        </div>
    );
}
