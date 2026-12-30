'use client';

import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, FileText, Image as ImageIcon, RotateCcw, ScanText, Scissors, X } from 'lucide-react';
import { SelectField } from '@/components/bench/controls';
import { copyText, formatBytes } from '@/lib/browser';
import { OCR_LANGUAGES } from '@/lib/pdf-text';
import { copyPicture, keepFile } from '@/lib/realpaste/clipboard';
import type { Thing, Things } from '@/lib/realpaste/things';
import css from './realpaste.module.css';

const plainName = (name: string) => name.replace(/\.\w{2,5}$/, '') || 'picture';

/** The picture or text that "Copy" takes. */
export async function copyThing(thing: Thing) {
    if (thing.want === 'text' || thing.want === 'words') await copyText(thing.text ?? '');
    else {
        const picture = thing.want === 'object' ? thing.cut : thing.photo;
        if (!picture) return false;
        await copyPicture(picture.blob);
    }
    return true;
}

export const canCopy = (thing: Thing) => !thing.mine && thing.state === 'ready' && thing.want !== 'file';

/** One thing that has arrived. */
export default function ThingCard({ thing, mat, phone, onCopied }: { thing: Thing; mat: Things; phone: boolean; onCopied: () => void }) {
    const [copied, setCopied] = useState(false);
    const [refused, setRefused] = useState(false);
    const { id, want, state } = thing;
    const picture = want === 'object' ? thing.cut : thing.photo;
    const busy = state !== 'ready' && state !== 'failed';
    const link = want === 'words' && /^https?:\/\/\S+$/.test(thing.text?.trim() ?? '') ? thing.text!.trim() : null;

    const copy = async () => {
        try {
            if (!(await copyThing(thing))) return;
            setRefused(false);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
            onCopied();
        } catch { setRefused(true); }
    };

    const save = () => {
        if (want === 'text' || want === 'words') keepFile(new Blob([thing.text ?? ''], { type: 'text/plain' }), 'text.txt', phone);
        else if (want === 'object' && thing.cut) keepFile(thing.cut.blob, `${plainName(thing.name)}-cut-out.png`, phone);
        else if (thing.file) keepFile(thing.file, thing.name, phone);
    };

    return (
        <article aria-label={thing.name} data-thing={want} data-state={state} className={`flex min-w-0 flex-col ${phone ? css.landAbove : css.landBelow}`}>
            <div className="flex min-h-[9rem] flex-1 items-center justify-center">
                {want === 'text' || want === 'words' ? (
                    state === 'ready' ? (
                        <div className="wup-sheet w-full">
                            <textarea aria-label="The text" value={thing.text} onChange={(event) => mat.edit(id, event.target.value)} rows={Math.min(14, Math.max(4, (thing.text ?? '').split('\n').length + 1))} className="block w-full resize-y bg-transparent px-4 py-3 text-[0.9375rem] leading-6 outline-none" />
                        </div>
                    ) : thing.photo ? <Working thing={thing} label={`Reading the words${thing.progress ? `: ${Math.round(thing.progress * 100)}%` : '…'}`} scan /> : <Arriving thing={thing} />
                ) : want === 'file' ? (
                    <div className="wup-sheet flex w-full items-center gap-3 px-4 py-4">
                        <FileText className="h-9 w-9 shrink-0 text-accent" aria-hidden="true" />
                        <span className="min-w-0">
                            <span className="block break-words font-bold">{thing.name}</span>
                            <span className="block text-sm text-muted">{busy ? `${Math.round(thing.progress * 100)}% of ${formatBytes(thing.size)}` : formatBytes(thing.size)}</span>
                            {busy && <Bar value={thing.progress} />}
                        </span>
                    </div>
                ) : busy ? (thing.photo ? <Working thing={thing} label="Cutting it out…" /> : <Arriving thing={thing} />) : picture && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={picture.url} width={picture.width} height={picture.height} alt={want === 'object' ? 'The object, cut out' : 'The photo'} className={`h-auto max-h-[24rem] w-auto max-w-full object-contain ${want === 'object' ? css.sticker : 'rounded border-[6px] border-white shadow-sheet'}`} />
                )}
            </div>

            {(thing.problem || refused) && <p className="mt-3 text-[0.9375rem] leading-6 text-rule" role="status">{refused ? 'Your browser didn\'t let us copy this. Save it, or drag it to where you need it.' : thing.problem}</p>}

            <div className={`mt-3 flex flex-wrap items-center gap-2 ${want === 'object' || want === 'photo' ? 'justify-center' : ''}`}>
                {state === 'ready' && want !== 'file' && (
                    <button type="button" onClick={copy} className="btn-rule !px-4">
                        {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />} <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                )}
                {state === 'ready' && <Small onClick={save} icon={Download}>Save</Small>}
                {link && <a href={link} target="_blank" rel="noopener noreferrer" className={small}><ExternalLink className="h-4 w-4" aria-hidden="true" /> Open</a>}
                {state === 'ready' && want === 'object' && <Small onClick={() => mat.show(id, 'photo')} icon={ImageIcon}>Whole photo</Small>}
                {state === 'ready' && want === 'photo' && <Small onClick={() => (thing.cut ? mat.show(id, 'object') : mat.cut(id))} icon={Scissors}>Cut out</Small>}
                {state === 'ready' && want === 'photo' && <Small onClick={() => (thing.text ? mat.show(id, 'text') : mat.read(id))} icon={ScanText}>Read text</Small>}
                {state === 'ready' && want === 'text' && <Small onClick={() => mat.show(id, 'photo')} icon={ImageIcon}>Photo</Small>}
                <button type="button" onClick={() => mat.remove(id)} aria-label={`Remove ${thing.name}`} className={`${small} !px-3 ${want === 'object' || want === 'photo' ? '' : 'ml-auto'}`}><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>

            {state === 'ready' && want === 'text' && <Language mat={mat} id={id} />}
        </article>
    );
}

const small = 'inline-flex min-h-11 items-center gap-1.5 rounded-md bg-mat-deep px-2.5 text-sm font-bold text-white transition-colors hover:bg-mat-900';

function Small({ onClick, icon: Icon, children }: { onClick: () => void; icon: typeof Copy; children: React.ReactNode }) {
    return <button type="button" onClick={onClick} className={small}><Icon className="h-4 w-4" aria-hidden="true" /> {children}</button>;
}

function Language({ mat, id }: { mat: Things; id: string }) {
    const [language, setLanguage] = useState(mat.language);
    return (
        <div className="mt-3 flex items-end gap-2">
            <SelectField label="Language of the text" value={language} onChange={setLanguage} options={OCR_LANGUAGES} className="flex-1 [&_select]:text-ink" />
            <Small onClick={() => { mat.language = language; mat.read(id); }} icon={RotateCcw}>Read again</Small>
        </div>
    );
}

function Bar({ value }: { value: number }) {
    return <span className="mt-2 block h-1.5 overflow-hidden rounded bg-accent-soft"><span className="block h-full bg-accent transition-[width]" style={{ width: `${Math.max(4, value * 100)}%` }} /></span>;
}

/** The small preview is there at once. The photo follows. */
function Arriving({ thing }: { thing: Thing }) {
    return (
        <div className="w-full max-w-[18rem] rounded bg-white p-1.5 shadow-sheet">
            {thing.thumb
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={thing.thumb} alt="" className="w-full rounded-sm blur-[2px]" style={{ aspectRatio: thing.shape }} />
                : <div className="h-24" />}
            <Bar value={thing.progress} />
        </div>
    );
}

/** The scissors walk around the photo until the object is out. */
function Working({ thing, label, scan = false }: { thing: Thing; label: string; scan?: boolean }) {
    const shape = Math.min(2.2, Math.max(0.5, thing.shape ?? 1));
    const width = 300;
    const height = width / shape;
    const path = `M12 12H${width - 12}V${height - 12}H12Z`;
    return (
        <div className="relative w-full" style={{ maxWidth: `${Math.min(20, 24 * shape)}rem` }} role="status">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thing.photo!.url} alt="" className="w-full rounded object-cover opacity-80" style={{ aspectRatio: shape }} />
            <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
                <path d={path} fill="none" stroke="#ffcc1a" strokeWidth="3" className={css.cutLine} />
                {!scan && (
                    <g>
                        <g transform="translate(-12 -12)"><Scissors width={24} height={24} color="#fff" strokeWidth={2.5} /></g>
                        <animateMotion dur="3.2s" repeatCount="indefinite" rotate="auto" path={path} />
                    </g>
                )}
            </svg>
            <span className="absolute inset-x-0 bottom-5 mx-auto w-fit rounded bg-mat-deep px-3 py-1 text-sm font-bold text-white">{label}</span>
        </div>
    );
}
