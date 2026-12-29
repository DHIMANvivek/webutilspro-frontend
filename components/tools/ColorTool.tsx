'use client';

import { useEffect, useState } from 'react';
import { Pipette, Plus, Trash2 } from 'lucide-react';
import { rgbToHsl, rgbToOklch, shades, toHex, type Rgb } from '@/lib/color';
import { copyText } from '@/lib/browser';
import ColorField from '@/components/bench/ColorField';
import { Choice, CopyButton, RangeField, Tick } from '@/components/bench/controls';

type Kind = 'linear' | 'radial' | 'conic';
interface Stop { id: number; color: Rgb; at: number }

const PRESETS: [string, string[]][] = [
    ['Mango', ['#ffcc1a', '#ff6a3d']], ['Lagoon', ['#0b4f44', '#7fd8be']], ['Dusk', ['#2b2350', '#b4436c', '#f7b267']],
    ['Paper', ['#ffffff', '#dfe7e3']], ['Berry', ['#5f0f40', '#e36397']], ['Moss', ['#1f3d2b', '#a3b18a']],
];
const fromHex = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as Rgb;
let nextId = 10;
const makeStops = (colors: string[]): Stop[] => colors.map((color, i) => ({ id: nextId++, color: fromHex(color), at: Math.round((i / (colors.length - 1)) * 100) }));

const formats = (color: Rgb): [string, string][] => {
    const [h, s, l] = rgbToHsl(color);
    const [L, C, H] = rgbToOklch(color);
    return [
        ['HEX', toHex(color)],
        ['RGB', `rgb(${color.join(' ')})`],
        ['HSL', `hsl(${h} ${s}% ${l}%)`],
        ['OKLCH', `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)})`],
    ];
};

export default function ColorTool() {
    const [color, setColor] = useState<Rgb>([15, 106, 90]);
    const [kind, setKind] = useState<Kind>('linear');
    const [angle, setAngle] = useState(90);
    const [smooth, setSmooth] = useState(false);
    const [stops, setStops] = useState<Stop[]>([{ id: 1, color: [255, 204, 26], at: 0 }, { id: 2, color: [255, 106, 61], at: 100 }]);
    const [canPick, setCanPick] = useState(false);
    const [copied, setCopied] = useState('');
    useEffect(() => setCanPick('EyeDropper' in window), []);

    const pick = async () => {
        try {
            const { sRGBHex } = await new (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper().open();
            setColor(fromHex(sRGBHex));
        } catch {
            // Pressing Escape cancels.
        }
    };
    const copy = async (text: string) => { await copyText(text); setCopied(text); setTimeout(() => setCopied(''), 1400); };

    const sorted = [...stops].sort((a, b) => a.at - b.at);
    const list = sorted.map(({ color: stop, at }) => `${toHex(stop)} ${at}%`).join(', ');
    const mix = smooth ? ' in oklch' : '';
    const gradient = kind === 'linear' ? `linear-gradient(${angle}deg${mix}, ${list})`
        : kind === 'radial' ? `radial-gradient(circle${mix}, ${list})`
        : `conic-gradient(from ${angle}deg${mix}, ${list})`;
    const plain = gradient.replace(' in oklch', '');
    const css = smooth ? `background: ${plain};\nbackground: ${gradient};` : `background: ${gradient};`;
    const changeStop = (id: number, change: Partial<Stop>) => setStops(stops.map((stop) => (stop.id === id ? { ...stop, ...change } : stop)));
    const addStop = () => {
        // In the middle of the widest gap, halfway between its two colours.
        const gaps = sorted.slice(1).map((stop, i) => ({ from: sorted[i], to: stop, size: stop.at - sorted[i].at }));
        const { from, to } = gaps.sort((a, b) => b.size - a.size)[0];
        setStops([...stops, { id: nextId++, at: Math.round((from.at + to.at) / 2), color: from.color.map((n, i) => Math.round((n + to.color[i]) / 2)) as Rgb }]);
    };

    return (
        <div className="space-y-4">
            <div className="wup-bench">
                <div className="space-y-5 p-5">
                    <h2 className="font-display text-xl font-bold">Colour</h2>
                    <div className="h-28 rounded-md border border-ink/10" style={{ backgroundColor: toHex(color) }} />
                    <ColorField label="Pick a colour, or type it" value={color} onChange={setColor} paste />
                    {canPick && <button type="button" onClick={pick} className="btn-secondary"><Pipette className="h-4 w-4" aria-hidden="true" /> Pick from the screen</button>}
                </div>
                <div className="bg-rule-soft p-5">
                    <dl className="divide-y divide-ink/10">
                        {formats(color).map(([name, value]) => (
                            <div key={name} className="flex items-center gap-3 py-1">
                                <dt className="w-16 text-sm text-[#5b5335]">{name}</dt>
                                <dd className="min-w-0 flex-1 break-words font-mono text-[0.9375rem]">{value}</dd>
                                <CopyButton text={value} />
                            </div>
                        ))}
                    </dl>
                    <h3 className="mb-2 mt-5 text-sm font-bold">Lighter and darker, press one to copy it</h3>
                    <div className="grid grid-cols-11 overflow-hidden rounded-md">
                        {shades(color).map(({ step, rgb }) => (
                            <button key={step} type="button" onClick={() => copy(toHex(rgb))} title={`${step}: ${toHex(rgb)}`} aria-label={`Copy shade ${step}, ${toHex(rgb)}`} className="h-14 focus-visible:z-10" style={{ backgroundColor: toHex(rgb) }} />
                        ))}
                    </div>
                    <p className="mt-2 min-h-5 text-sm" aria-live="polite">{copied && <>Copied <span className="font-mono font-bold">{copied}</span></>}</p>
                </div>
            </div>

            <div className="wup-sheet p-5">
                <h2 className="font-display text-xl font-bold">Gradient</h2>
                <div className="mt-4 h-44 rounded-md border border-ink/10 md:h-56" style={{ backgroundImage: gradient }} />
                <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-2">
                    <div className="space-y-5">
                        <Choice label="Kind" options={[['linear', 'Straight'], ['radial', 'Round'], ['conic', 'Turning']]} value={kind} onChange={setKind} onSheet />
                        {kind !== 'radial' && <RangeField label="Direction" onSheet value={angle} onChange={setAngle} min={0} max={360} step={5} unit="°" />}
                        <Tick onSheet checked={smooth} onChange={setSmooth}>Keep the middle bright (mixes in OKLCH, with a fallback for old browsers)</Tick>
                        <div>
                            <p className="field-label">Start from</p>
                            <div className="flex flex-wrap gap-2">
                                {PRESETS.map(([name, colors]) => (
                                    <button key={name} type="button" onClick={() => setStops(makeStops(colors))} className="flex min-h-11 items-center gap-2 rounded-md border border-[#a9bab3] py-1 pl-1.5 pr-3 text-[0.9375rem] font-medium hover:bg-accent-soft">
                                        <span className="h-7 w-10 rounded" style={{ backgroundImage: `linear-gradient(90deg, ${colors.join(', ')})` }} />{name}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                    <div>
                        <ul className="space-y-4">
                            {sorted.map((stop, index) => (
                                <li key={stop.id} className="flex flex-wrap items-end gap-x-4 gap-y-1">
                                    <ColorField label={`Colour ${index + 1}`} value={stop.color} onChange={(next) => changeStop(stop.id, { color: next })} className="w-56" />
                                    <RangeField label="Position" onSheet value={stop.at} onChange={(at) => changeStop(stop.id, { at })} min={0} max={100} unit="%" className="min-w-32 flex-1" />
                                    <button type="button" onClick={() => setStops(stops.filter(({ id }) => id !== stop.id))} disabled={stops.length < 3} className="btn-small" aria-label={`Remove colour ${index + 1}`}><Trash2 className="h-4 w-4" /></button>
                                </li>
                            ))}
                        </ul>
                        <div className="mt-4 flex flex-wrap gap-2">
                            <button type="button" onClick={addStop} disabled={stops.length > 7} className="btn-secondary !px-3.5 !py-1.5"><Plus className="h-4 w-4" aria-hidden="true" /> Add a colour</button>
                            <button type="button" onClick={() => changeStop(sorted[0].id, { color })} className="btn-secondary !px-3.5 !py-1.5"><span className="h-4 w-4 rounded-sm border border-ink/20" style={{ backgroundColor: toHex(color) }} /> Start with my colour</button>
                        </div>
                    </div>
                </div>
                <div className="mt-6 rounded-md bg-rule-soft p-4">
                    <div className="flex items-center justify-between gap-3"><h3 className="font-bold">CSS</h3><CopyButton text={css} label="Copy CSS" /></div>
                    <pre className="whitespace-pre-wrap break-words font-mono text-sm leading-6">{css}</pre>
                </div>
            </div>
        </div>
    );
}
