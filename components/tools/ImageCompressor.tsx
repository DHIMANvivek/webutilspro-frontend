'use client';

import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { formatBytes } from '@/lib/browser';
import { draw, encode, encodeUnder, openPicture, rename, TYPE_NAMES, type ImageType, type Picture } from '@/lib/image';
import DropZone from '@/components/bench/DropZone';
import { Choice, RangeField, SelectField, TextField } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';

interface Result { blob: Blob; url: string; width: number; height: number }

export default function ImageCompressor() {
    const [file, setFile] = useState<{ file: File; url: string; picture: Picture } | null>(null);
    const [type, setType] = useState<ImageType>('image/webp');
    const [goal, setGoal] = useState<'quality' | 'size'>('quality');
    const [quality, setQuality] = useState(75);
    const [target, setTarget] = useState('200');
    const [limit, setLimit] = useState('0');
    const [result, setResult] = useState<Result | null>(null);
    const [problem, setProblem] = useState('');
    const [split, setSplit] = useState(50);
    const latest = useRef(0);

    const open = async ([next]: File[]) => {
        if (!next) return;
        setProblem('');
        try {
            const picture = await openPicture(next);
            if (file) URL.revokeObjectURL(file.url);
            setResult(null);
            setFile({ file: next, url: URL.createObjectURL(next), picture });
            setType(next.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp');
        } catch (error) {
            setProblem((error as Error).message);
        }
    };

    useEffect(() => {
        if (!file) return;
        const round = ++latest.current;
        const timer = setTimeout(async () => {
            try {
                const bytes = Number(target) * 1000;
                if (goal === 'size' && !(bytes >= 5000)) throw new Error('Enter at least 5 KB.');
                let next: { blob: Blob; width: number; height: number };
                if (goal === 'size') next = await encodeUnder(file.picture, type, bytes, Number(limit));
                else {
                    const canvas = draw(file.picture, Number(limit), type);
                    next = { blob: await encode(canvas, type, quality / 100), width: canvas.width, height: canvas.height };
                }
                if (round !== latest.current) return;
                setResult((old) => { if (old) URL.revokeObjectURL(old.url); return { ...next, url: URL.createObjectURL(next.blob) }; });
                setProblem('');
            } catch (error) {
                if (round !== latest.current) return;
                setResult(null);
                setProblem((error as Error).message);
            }
        }, 200);
        return () => clearTimeout(timer);
    }, [file, type, goal, quality, target, limit]);

    const saved = file && result ? 1 - result.blob.size / file.file.size : 0;

    return (
        <div>
            {!file && <DropZone label="Choose a picture" hint="or drop or paste it here. JPG, PNG, WebP, AVIF, GIF or BMP" accept="image/*" onFiles={open} />}
            {!file && problem && <div className="wup-sheet mt-4 pt-5"><Problem>{problem}</Problem></div>}
            {file && (
                <div className="wup-bench md:!grid-cols-[20rem_1fr]">
                    <div className="space-y-5 p-5">
                        <Choice label="Save as" showLabel onSheet options={[['image/jpeg', TYPE_NAMES['image/jpeg']], ['image/webp', TYPE_NAMES['image/webp']]]} value={type} onChange={setType} />
                        <Choice label="Set by" showLabel onSheet options={[['quality', 'Quality'], ['size', 'File size']]} value={goal} onChange={setGoal} />
                        {goal === 'quality' ? <RangeField label="Quality" onSheet value={quality} onChange={setQuality} min={20} max={95} step={5} unit="%" /> : <TextField label="Not more than (KB)" onSheet value={target} onChange={setTarget} inputMode="numeric" />}
                        <SelectField label="Longest side" onSheet value={limit} onChange={setLimit} options={[['0', `Keep ${Math.max(file.picture.width, file.picture.height)} px`], ...[2560, 1920, 1200, 800].filter((size) => size < Math.max(file.picture.width, file.picture.height)).map((size) => [String(size), `${size} px`] as [string, string])]} />
                        <button type="button" onClick={() => { setFile(null); setResult(null); setProblem(''); }} className="btn-secondary w-full">Another picture</button>
                    </div>
                    <div className="flex min-w-0 flex-col">
                        <div className="relative mx-auto select-none bg-[#dfe7e3]" style={{ aspectRatio: `${file.picture.width} / ${file.picture.height}`, width: `min(100%, ${((65 * file.picture.width) / file.picture.height).toFixed(1)}vh)` }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={file.url} alt="Original" className="absolute inset-0 h-full w-full" />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {result && <img src={result.url} alt="Compressed" className="absolute inset-0 h-full w-full" style={{ clipPath: `inset(0 0 0 ${split}%)` }} />}
                            {result && (
                                <>
                                    <div className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-rule" style={{ left: `${split}%` }} />
                                    <span className="pointer-events-none absolute left-2 top-2 rounded bg-ink/80 px-2 py-0.5 text-sm font-bold text-white">Before</span>
                                    <span className="pointer-events-none absolute right-2 top-2 rounded bg-rule px-2 py-0.5 text-sm font-bold text-ink">After</span>
                                    <input type="range" min={0} max={100} value={split} onChange={(event) => setSplit(Number(event.target.value))} aria-label="Compare before and after" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
                                </>
                            )}
                        </div>
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 bg-rule-soft p-5" aria-live="polite">
                            {problem ? <div className="w-full"><Problem>{problem}</Problem></div> : result ? (
                                <>
                                    <p className="text-[0.9375rem] leading-6"><span className="block font-display text-2xl font-extrabold">{saved > 0.005 ? `${Math.round(saved * 100)}% smaller` : 'Not smaller than before'}</span>{formatBytes(file.file.size)} to <strong>{formatBytes(result.blob.size)}</strong>, {result.width} × {result.height}{saved <= 0.005 && '. This picture was compressed well already.'}</p>
                                    <a href={result.url} download={rename(file.file.name, type)} className="btn-primary"><Download className="h-4 w-4" aria-hidden="true" /> Save picture</a>
                                </>
                            ) : <p>Working…</p>}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
