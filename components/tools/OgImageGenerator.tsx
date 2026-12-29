'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { toHex, type Rgb } from '@/lib/color';
import { formatBytes, saveFile } from '@/lib/browser';
import { openPicture, Picture } from '@/lib/image';
import { Card, drawCard, Layout, metaTags, nextCode, SIZE } from '@/lib/og-image';
import ColorField from '@/components/bench/ColorField';
import { Choice, CopyButton, RangeField, SelectField, TextField } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';

const THEMES: [string, Rgb, Rgb, Rgb][] = [
    ['Night', [16, 24, 40], [255, 255, 255], [255, 204, 26]],
    ['Paper', [250, 247, 240], [28, 25, 23], [200, 80, 40]],
    ['Forest', [15, 81, 71], [255, 255, 255], [255, 204, 26]],
    ['Sky', [226, 240, 255], [12, 35, 64], [30, 100, 220]],
    ['Plum', [52, 20, 60], [255, 240, 250], [255, 130, 170]],
];
const FONTS: [string, string][] = [['site', 'Recursive'], ['system-ui, "Segoe UI", Roboto, Arial, sans-serif', 'Plain sans serif'], ['Georgia, "Times New Roman", serif', 'Serif'], ['ui-monospace, Consolas, Menlo, monospace', 'Typewriter']];

export default function OgImageGenerator() {
    const [title, setTitle] = useState('Why our build got four times faster');
    const [text, setText] = useState('We measured every step for a week. One line in the config was to blame.');
    const [site, setSite] = useState('example.com');
    const [layout, setLayout] = useState<Layout>('bar');
    const [colours, setColours] = useState<Rgb[]>(THEMES[0].slice(1) as Rgb[]);
    const [size, setSize] = useState(80);
    const [font, setFont] = useState('site');
    const [photo, setPhoto] = useState<Picture>();
    const [logo, setLogo] = useState<Picture>();
    const [problem, setProblem] = useState('');
    const [fits, setFits] = useState(true);
    const [bytes, setBytes] = useState(0);
    const [code, setCode] = useState<'html' | 'next'>('html');
    const canvas = useRef<HTMLCanvasElement>(null);

    const card = useMemo<Card>(() => ({ title, text, site, layout, paper: toHex(colours[0]), ink: toHex(colours[1]), accent: toHex(colours[2]), size, font, photo, logo }), [title, text, site, layout, colours, size, font, photo, logo]);

    useEffect(() => {
        const board = canvas.current!;
        const family = font === 'site' ? getComputedStyle(board).fontFamily : font;
        let stale = false;
        const paint = () => { if (!stale) setFits(drawCard(board, { ...card, font: family })); };
        paint();
        // Once more when the font has arrived.
        document.fonts.load(`800 ${size}px ${family}`).then(paint, () => {});
        const timer = setTimeout(() => board.toBlob((blob) => { if (!stale && blob) setBytes(blob.size); }), 400);
        return () => { stale = true; clearTimeout(timer); };
    }, [card, font, size]);

    const open = async (file: File | undefined, use: (picture: Picture) => void) => {
        setProblem('');
        if (!file) return;
        try { use(await openPicture(file)); } catch (error) { setProblem(error instanceof Error ? error.message : 'That picture can\'t be opened.'); }
    };
    const save = (type: 'image/png' | 'image/jpeg') => canvas.current!.toBlob((blob) => blob && saveFile(`og-image.${type === 'image/png' ? 'png' : 'jpg'}`, blob, type), type, 0.88);
    const colour = (index: number) => (value: Rgb) => setColours((all) => all.map((old, at) => (at === index ? value : old)));
    const lines = code === 'html' ? metaTags(card) : nextCode(card);

    return (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
            <div className="wup-sheet space-y-4 p-5">
                <TextField label="Title" onSheet value={title} onChange={setTitle} spellCheck />
                <label className="block"><span className="field-label">Line below it</span><textarea value={text} onChange={(event) => setText(event.target.value)} rows={2} disabled={layout === 'big'} className="input-field resize-y disabled:opacity-50" /></label>
                <TextField label="Website or name" onSheet value={site} onChange={setSite} />
                <Choice label="Layout" showLabel onSheet options={[['bar', 'Edge'], ['plain', 'Plain'], ['split', 'Side'], ['big', 'Footer']]} value={layout} onChange={setLayout} />
                <div>
                    <span className="field-label">Colours</span>
                    <div className="flex flex-wrap gap-2">
                        {THEMES.map(([name, ...set]) => <button key={name} type="button" onClick={() => setColours(set)} className="flex min-h-11 items-center gap-2 rounded-md border border-[#a9bab3] px-3 text-sm font-bold hover:border-accent"><span className="flex h-5 w-8 overflow-hidden rounded-sm border border-ink/20" aria-hidden="true">{[set[0], set[2]].map((rgb, index) => <span key={index} className="flex-1" style={{ background: toHex(rgb) }} />)}</span>{name}</button>)}
                    </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                    <ColorField label="Background" value={colours[0]} onChange={colour(0)} />
                    <ColorField label="Text" value={colours[1]} onChange={colour(1)} />
                    <ColorField label="Accent" value={colours[2]} onChange={colour(2)} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <SelectField label="Font" onSheet value={font} onChange={setFont} options={FONTS} />
                    <RangeField label="Title size" onSheet value={size} onChange={setSize} min={44} max={130} />
                </div>
                <div className="flex flex-wrap gap-2">
                    <FileButton label={photo ? 'Change photo' : 'Add a photo'} onFile={(file) => open(file, setPhoto)} />
                    {photo && <button type="button" onClick={() => setPhoto(undefined)} className="btn-small">Remove photo</button>}
                    <FileButton label={logo ? 'Change logo' : 'Add a logo'} onFile={(file) => open(file, setLogo)} />
                    {logo && <button type="button" onClick={() => setLogo(undefined)} className="btn-small">Remove logo</button>}
                </div>
                {problem && <div className="-mx-5"><Problem>{problem}</Problem></div>}
            </div>

            <div className="min-w-0 space-y-4">
                <div className="wup-sheet p-4">
                    <canvas ref={canvas} {...SIZE} role="img" aria-label={`Preview: ${title}`} className="block h-auto w-full rounded border border-line" />
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => save('image/png')} className="btn-primary"><Download className="h-4 w-4" aria-hidden="true" /> Download PNG</button>
                        <button type="button" onClick={() => save('image/jpeg')} className="btn-secondary">JPG</button>
                        <p className="ml-auto text-[0.9375rem] text-muted" aria-live="polite">{fits ? `1200 × 630, ${formatBytes(bytes)}` : <span className="font-bold text-[#7a1f16]">The text doesn&apos;t fit. Shorten it or make the title smaller.</span>}</p>
                    </div>
                </div>
                <div className="wup-sheet p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <Choice label="Code for" onSheet options={[['html', 'HTML tags'], ['next', 'Next.js']]} value={code} onChange={setCode} />
                        <CopyButton text={lines} />
                    </div>
                    <pre className="wup-code mt-3 max-h-80" tabIndex={0}>{lines}</pre>
                    <p className="mt-2 text-sm leading-6 text-muted">{code === 'html' ? 'Put these lines in the <head> of the page, with your own addresses. The picture needs its full address, starting with https://.' : 'Draws a similar card on the server, so every page can have its own title. Photos and logos have to be added by hand.'}</p>
                </div>
            </div>
        </div>
    );
}

function FileButton({ label, onFile }: { label: string; onFile: (file?: File) => void }) {
    return (
        <label className="btn-secondary cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
            {label}
            <input type="file" accept="image/*" className="sr-only" onChange={(event) => { onFile(event.target.files?.[0]); event.target.value = ''; }} />
        </label>
    );
}
