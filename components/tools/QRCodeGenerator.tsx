'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { Check, Download, X } from 'lucide-react';
import { saveFile } from '@/lib/browser';
import { contrast, toHex, type Rgb } from '@/lib/color';
import { QR_FIELDS, QR_KINDS, QR_MARGIN, qrText, testScan, type QrKind, type ScanReport } from '@/lib/qr';
import ColorField from '@/components/bench/ColorField';
import { Choice, SelectField } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';

type Level = 'L' | 'M' | 'Q' | 'H';

/** Bytes that fit into the largest code (version 40). */
const CAPACITY: Record<Level, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };
/** How large one spot may be, in percent of the code. Measured with three readers, see the guide "qr-code-damage-test". */
const SPOT: Record<Level, number> = { L: 2, M: 6, Q: 12, H: 18 };
/** A logo uses up most of the reserve. */
const SPOT_WITH_LOGO = 5;
const LEVELS: [Level, string][] = [['L', `Low: up to ${SPOT.L}%`], ['M', `Normal: up to ${SPOT.M}%`], ['Q', `High: ${SPOT.Q}%, outdoors`], ['H', `Highest: ${SPOT.H}%, logos`]];

export default function QRCodeGenerator() {
    const [kind, setKind] = useState<QrKind>('link');
    const [values, setValues] = useState<Record<string, string>>({});
    const [level, setLevel] = useState<Level>('M');
    const [ink, setInk] = useState<Rgb>([17, 32, 28]);
    const [paper, setPaper] = useState<Rgb>([255, 255, 255]);
    const [logo, setLogo] = useState<{ src: string; width: number; height: number } | null>(null);
    const [size, setSize] = useState('1200');
    const [scan, setScan] = useState<ScanReport | null>(null);
    const [cells, setCells] = useState(0);
    const canvas = useRef<HTMLCanvasElement>(null);
    const drawing = useRef<SVGSVGElement>(null);
    const picker = useRef<HTMLInputElement>(null);

    const text = useDeferredValue(useMemo(() => qrText(kind, values), [kind, values]));
    // A logo hides part of the code, so it needs the strongest repair level.
    const used = logo ? 'H' : level;
    const bytes = new TextEncoder().encode(text).length;
    const tooLong = bytes > CAPACITY[used];
    const pale = contrast(ink, paper) < 3;
    const spot = logo ? SPOT_WITH_LOGO : SPOT[used];
    const checks: [keyof ScanReport, string, string][] = [
        ['clean', 'Scans', 'The code can\'t be read. Use a dark colour on a light background.'],
        ['far', 'Scans when small and blurry', 'Too fine for small prints. Shorten the content or print it larger.'],
        ['damaged', `Scans with a stain over ${spot}% of it`, `A stain over ${spot}% of it could break it. ${logo ? 'Keep it clean, or leave out the logo.' : used === 'H' ? 'Keep it clean.' : 'Choose a higher repair level.'}`],
    ];
    const visible = Boolean(text) && !tooLong;

    const image = useMemo(() => {
        if (!logo) return undefined;
        // About a fifth of the width. More than that and the code can't be repaired.
        const side = Number(size) * 0.19;
        const scale = side / Math.max(logo.width, logo.height);
        return { src: logo.src, width: logo.width * scale, height: logo.height * scale, excavate: true };
    }, [logo, size]);

    useEffect(() => {
        if (!visible) return setScan(null);
        let stale = false;
        const timer = setTimeout(async () => {
            const count = drawing.current?.viewBox.baseVal.width ?? 0;
            setCells(count - QR_MARGIN * 2);
            if (!canvas.current || !count) return;
            const report = await testScan(canvas.current, text, count, spot / 100);
            if (!stale) setScan(report);
        }, 350);
        return () => { stale = true; clearTimeout(timer); };
    }, [visible, text, used, spot, ink, paper, image]);

    const openLogo = (file?: File) => {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const picture = new Image();
            picture.onload = () => setLogo({ src: picture.src, width: picture.naturalWidth || 200, height: picture.naturalHeight || 200 });
            picture.src = String(reader.result);
        };
        reader.readAsDataURL(file);
    };

    const savePng = () => canvas.current?.toBlob((blob) => blob && saveFile('qr-code.png', blob));
    const saveSvg = () => drawing.current && saveFile('qr-code.svg', new XMLSerializer().serializeToString(drawing.current), 'image/svg+xml');
    const shared = { value: text || ' ', level: used, marginSize: QR_MARGIN, fgColor: toHex(ink), bgColor: toHex(paper) } as const;

    return (
        <div>
            <div className="mb-4"><Choice label="What the code holds" options={QR_KINDS} value={kind} onChange={setKind} /></div>
            <div className="wup-bench md:!grid-cols-[1fr_22rem] lg:!grid-cols-[1fr_26rem]">
                <div className="p-5 md:p-6">
                    <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                        {QR_FIELDS[kind].map((field, index) => {
                            const props = { id: `qr-${kind}-${field.id}`, value: values[field.id] ?? '', placeholder: field.placeholder, onChange: (event: { target: { value: string } }) => setValues({ ...values, [field.id]: event.target.value }) };
                            const wide = field.long || QR_FIELDS[kind].length === 1;
                            return (
                                <div key={props.id} className={wide ? 'sm:col-span-2 md:col-span-1 lg:col-span-2' : ''}>
                                    <label htmlFor={props.id} className="field-label">{field.label}</label>
                                    {field.options ? <select {...props} className="input-field h-12 py-0">{field.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
                                        : field.long ? <textarea {...props} rows={3} data-paste={index === 0 ? '' : undefined} className="textarea-field" />
                                        : <input {...props} type="text" inputMode={field.type} autoCapitalize={field.type ? 'off' : undefined} spellCheck={false} data-paste={index === 0 ? '' : undefined} className="input-field h-12 py-0" />}
                                </div>
                            );
                        })}
                    </div>
                    <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
                        <ColorField label="Code" value={ink} onChange={setInk} />
                        <ColorField label="Background" value={paper} onChange={setPaper} />
                        <SelectField label="Still works when damaged" onSheet value={used} onChange={(value) => setLevel(value as Level)} options={logo ? LEVELS.slice(3) : LEVELS} />
                        <div>
                            <span className="field-label">Logo in the middle</span>
                            <button type="button" onClick={() => (logo ? setLogo(null) : picker.current?.click())} className="btn-secondary w-full">{logo ? 'Remove logo' : 'Choose a picture'}</button>
                            <input ref={picker} type="file" accept="image/*" hidden onChange={(event) => { openLogo(event.target.files?.[0]); event.target.value = ''; }} />
                        </div>
                    </div>
                </div>

                <div className={`flex flex-col p-5 md:p-6 ${visible ? 'bg-rule-soft' : ''}`}>
                    <div className="mx-auto w-full max-w-[19rem]">
                        {visible ? <QRCodeSVG ref={drawing} {...shared} size={304} imageSettings={image && { ...image, width: image.width * (304 / Number(size)), height: image.height * (304 / Number(size)) }} title="Your QR code" className="h-auto w-full rounded-md" />
                            : <div className="flex aspect-square items-center justify-center rounded-md border-2 border-dashed border-[#a9bab3] p-6 text-center text-[0.9375rem] leading-6 text-muted">{tooLong ? '' : 'Your code appears here'}</div>}
                        <QRCodeCanvas ref={canvas} {...shared} value={visible ? shared.value : ' '} size={Number(size)} imageSettings={image} className="!hidden" />
                    </div>
                    {tooLong && <div className="-mx-5 mt-4"><Problem>That is {bytes.toLocaleString('en')} bytes. A QR code holds {CAPACITY[used].toLocaleString('en')} at this repair level. Put the text on a page and link to it.</Problem></div>}
                    {visible && (
                        <>
                            <ul className="mt-4 space-y-1.5 text-[0.9375rem] leading-6" aria-live="polite">
                                {scan && checks.filter(([id]) => id === 'clean' || scan.clean === 'yes').map(([id, good, bad]) => (
                                    <li key={id} className="flex gap-2.5">
                                        <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${scan[id] === 'yes' ? 'bg-accent' : 'bg-[#b42318]'}`}>{scan[id] === 'yes' ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <X className="h-3.5 w-3.5" aria-hidden="true" />}</span>
                                        {scan[id] === 'yes' ? good : bad}
                                    </li>
                                ))}
                                {!scan && <li className="text-[#5b5335]">Reading the code back…</li>}
                                {pale && <li className="text-[#7a1f16]">The colours are close together. Many phones need more contrast.</li>}
                            </ul>
                            {cells > 0 && <p className="mt-3 text-sm leading-5 text-[#5b5335]">{cells} × {cells} squares. Print it at least {Math.max(2, Math.ceil(cells * 0.05 * 2) / 2)} cm wide, more if people scan it from further than an arm&apos;s length.</p>}
                            <div className="mt-auto grid grid-cols-2 gap-3 pt-5">
                                <SelectField label="Picture size" onSheet value={size} onChange={setSize} options={[['600', '600 px, for screens'], ['1200', '1200 px, for print'], ['2400', '2400 px, for posters']]} className="col-span-2" />
                                <button type="button" onClick={savePng} className="btn-primary"><Download className="h-4 w-4" aria-hidden="true" /> PNG</button>
                                <button type="button" onClick={saveSvg} className="btn-secondary"><Download className="h-4 w-4" aria-hidden="true" /> SVG</button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
