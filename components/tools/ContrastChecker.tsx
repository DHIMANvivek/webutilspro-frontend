'use client';

import { useState } from 'react';
import { ArrowLeftRight, Check, X } from 'lucide-react';
import { contrast, nearestPassing, toHex, type Rgb } from '@/lib/color';
import ColorField from '@/components/bench/ColorField';
import { CopyButton } from '@/components/bench/controls';

const RULES: [string, string, number][] = [
    ['Normal text', 'AA', 4.5],
    ['Large text, from 24 px or bold 18.66 px', 'AA', 3],
    ['Buttons, icons and field borders', 'AA', 3],
    ['Normal text, strictest level', 'AAA', 7],
    ['Large text, strictest level', 'AAA', 4.5],
];

/** Rounding down on purpose: 4.499 must not look like a pass. */
const show = (ratio: number) => (Math.floor(ratio * 100) / 100).toFixed(2);

export default function ContrastChecker() {
    const [text, setText] = useState<Rgb>([119, 119, 119]);
    const [back, setBack] = useState<Rgb>([255, 255, 255]);
    const ratio = contrast(text, back);
    const passes = ratio >= 4.5;
    const betterText = passes ? null : nearestPassing(text, back, 4.5);
    const betterBack = passes ? null : nearestPassing(back, text, 4.5);
    const css = `color: ${toHex(text)};\nbackground-color: ${toHex(back)};`;

    return (
        <div className="wup-bench">
            <div className="space-y-5 p-5">
                <ColorField label="Text" value={text} onChange={setText} paste />
                <ColorField label="Background" value={back} onChange={setBack} />
                <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => { setText(back); setBack(text); }} className="btn-secondary !px-3.5 !py-1.5"><ArrowLeftRight className="h-4 w-4" aria-hidden="true" /> Swap</button>
                    <CopyButton text={css} label="Copy CSS" className="btn-secondary !px-3.5 !py-1.5" />
                </div>
                <div className="rounded-md border border-line p-5" style={{ color: toHex(text), backgroundColor: toHex(back) }}>
                    <p className="font-display text-2xl font-bold leading-tight">Open until 18:00</p>
                    <p className="mt-2 text-base leading-7">We bake twice a day, so the bread you buy in the afternoon is as fresh as the first loaf.</p>
                    <p className="mt-2 text-sm leading-6">Prices include tax. Closed on public holidays.</p>
                    <p className="mt-4"><span className="inline-block rounded-md border-2 px-4 py-2 font-bold" style={{ borderColor: toHex(text) }}>Order now</span></p>
                </div>
            </div>
            <div className="p-5" aria-live="polite">
                <p className="font-display text-6xl font-extrabold tabular-nums leading-none">{show(ratio)}<span className="text-3xl"> : 1</span></p>
                <p className="mt-2 text-lg font-bold">{ratio >= 7 ? 'Easy to read for almost everyone' : passes ? 'Good enough for normal text' : ratio >= 3 ? 'Only good enough for large text' : 'Too hard to read'}</p>
                {!passes && (betterText || betterBack) && (
                    <div className="mt-4 rounded-md bg-rule-soft p-4">
                        <p className="font-bold">The closest colours that pass</p>
                        <div className="mt-2 space-y-2">
                            {betterText && <Suggestion label="Text" color={betterText} onUse={() => setText(betterText)} />}
                            {betterBack && <Suggestion label="Background" color={betterBack} onUse={() => setBack(betterBack)} />}
                        </div>
                    </div>
                )}
                <ul className="mt-5 divide-y divide-line border-y border-line">
                    {RULES.map(([label, level, needed]) => {
                        const ok = ratio >= needed;
                        return (
                            <li key={label} className="flex items-center gap-3 py-2.5 text-[0.9375rem]">
                                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${ok ? 'bg-accent' : 'bg-[#b42318]'}`}>{ok ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}</span>
                                <span className="flex-1">{label}</span>
                                <span className="whitespace-nowrap text-sm text-muted">{level}, needs {needed}</span>
                                <span className="sr-only">{ok ? 'passes' : 'fails'}</span>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </div>
    );
}

function Suggestion({ label, color, onUse }: { label: string; color: Rgb; onUse: () => void }) {
    const hex = toHex(color);
    return (
        <div className="flex items-center gap-3">
            <span className="h-9 w-9 shrink-0 rounded border border-ink/20" style={{ backgroundColor: hex }} />
            <span className="flex-1 text-[0.9375rem]">{label} <span className="font-mono font-bold">{hex}</span></span>
            <button type="button" onClick={onUse} className="btn-secondary !px-3.5 !py-1.5">Use it</button>
        </div>
    );
}
