'use client';

import { useEffect, useRef, useState } from 'react';
import { FileUp, Lock, RotateCcw, Zap } from 'lucide-react';
import type { useRealPaste } from '@/hooks/useRealPaste';
import Code from './Code';
import ThingCard, { canCopy, copyThing } from './ThingCard';
import css from './realpaste.module.css';

type RealPaste = ReturnType<typeof useRealPaste>;

/** The computer's side: first the code, then the mat on which things land. */
export default function Desk({ line, secret, things, mat, restart, retry }: RealPaste) {
    const [over, setOver] = useState(false);
    const [note, setNote] = useState('');
    const picker = useRef<HTMLInputElement>(null);
    const top = useRef<HTMLDivElement>(null);
    const met = line.peer !== null && (line.state === 'open' || line.state === 'lost');
    const open = line.state === 'open';
    const other = line.peer?.name ?? 'phone';
    const arrived = things.filter(({ mine }) => !mine);
    const sent = things.filter(({ mine }) => mine);

    const latest = useRef(arrived);
    latest.current = arrived;
    const connected = useRef(open);
    connected.current = open;

    const give = (files: File[]) => files.forEach((file) => mat.send(file, 'file', file.name));
    const copied = () => { setNote('Copied. Now paste it anywhere: Ctrl+V, or ⌘V on a Mac.'); };

    useEffect(() => {
        if (!note) return;
        const timer = setTimeout(() => setNote(''), 5000);
        return () => clearTimeout(timer);
    }, [note]);

    useEffect(() => {
        const typing = (target: EventTarget | null) => target instanceof Element && target.closest('input, textarea, select, [contenteditable]') !== null;
        // Ctrl+C with nothing selected takes the thing that came last.
        const copy = (event: ClipboardEvent) => {
            const last = latest.current.find(canCopy);
            if (!last || typing(event.target) || window.getSelection()?.toString()) return;
            event.preventDefault();
            copyThing(last).then((done) => { if (done) copied(); }).catch(() => setNote('Your browser didn\'t let us copy this. Press the Copy button.'));
        };
        // Ctrl+V sends what is on the clipboard to the other device.
        const paste = (event: ClipboardEvent) => {
            if (!connected.current || typing(event.target)) return;
            const files = Array.from(event.clipboardData?.files ?? []);
            const text = event.clipboardData?.getData('text/plain') ?? '';
            if (!files.length && !text.trim()) return;
            event.preventDefault();
            if (files.length) give(files); else mat.sendWords(text);
        };
        document.addEventListener('copy', copy);
        document.addEventListener('paste', paste);
        return () => { document.removeEventListener('copy', copy); document.removeEventListener('paste', paste); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mat]);

    useEffect(() => { if (open) top.current?.scrollIntoView({ block: 'nearest' }); }, [open]);

    return (
        <div
            ref={top}
            className="scroll-mt-24"
            onDragOver={(event) => { if (!open) return; event.preventDefault(); setOver(true); }}
            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOver(false); }}
            onDrop={(event) => { if (!open) return; event.preventDefault(); setOver(false); give(Array.from(event.dataTransfer.files)); }}
        >
            {!met && (line.role === 'host' && line.state === 'waiting' ? (
                <div className="grid items-center gap-x-12 gap-y-8 py-4 md:grid-cols-[auto_1fr]">
                    <div className="justify-self-center md:justify-self-start">{secret && <Code secret={secret} taped />}</div>
                    <div className="max-w-xl">
                        <ol className="space-y-5 text-lg leading-7">
                            <Step number={1}><strong>Scan this code</strong> with the camera of your phone, and open the link that appears.</Step>
                            <Step number={2}><strong>Point the phone at something:</strong> a cup, a shoe, a page of a book.</Step>
                            <Step number={3}><strong>Flick it up.</strong> It lands here. Press Copy, and paste it where you need it.</Step>
                        </ol>
                        <p className="mt-6 leading-7 text-mat-text"><strong className="text-white">Two phones?</strong> Open webutilspro.com/realpaste on both and hold them face to face.</p>
                    </div>
                </div>
            ) : (
                <div className="wup-sheet max-w-xl p-6">
                    <p className="font-display text-xl font-bold">{line.state === 'joining' ? 'Looking for the other device…' : line.state === 'ended' ? 'The other device has said goodbye.' : line.state === 'busy' ? 'This code has already been used.' : 'The other device doesn\'t answer.'}</p>
                    {line.state !== 'joining' && <p className="mt-1 leading-7 text-muted">{arrived.length ? 'What has arrived stays here until you close this page.' : 'A code works once. Take a new one.'}</p>}
                    <div className="mt-4 flex flex-wrap gap-2">
                        <button type="button" onClick={restart} className="btn-primary">Show a new code</button>
                        {line.state === 'nobody' && <button type="button" onClick={retry} className="btn-secondary">Try again</button>}
                    </div>
                </div>
            ))}

            {met && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                    <p className="flex items-center gap-2.5 font-bold" role="status">
                        <span className={`h-3 w-3 rounded-full ${open ? 'bg-[#7ee2a8]' : 'bg-rule'}`} aria-hidden="true" />
                        {open ? `${other} connected` : `${other} has gone quiet. Wake it up, and it comes back.`}
                    </p>
                    {open && <p className="flex items-center gap-1.5 text-[0.9375rem] text-mat-text" data-path={line.direct ? 'direct' : 'server'}>{line.direct ? <><Zap className="h-4 w-4 text-rule" aria-hidden="true" /> Straight from device to device</> : <><Lock className="h-4 w-4 text-rule" aria-hidden="true" /> Locked, through our server</>}</p>}
                    <div className="flex flex-wrap gap-2 md:ml-auto">
                        {open && <button type="button" onClick={() => picker.current?.click()} className="btn-rule"><FileUp className="h-4 w-4" aria-hidden="true" /> Send a file</button>}
                        <button type="button" onClick={restart} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-mat-deep px-4 text-[0.9375rem] font-bold hover:bg-mat-900"><RotateCcw className="h-4 w-4" aria-hidden="true" /> {open ? 'Disconnect' : 'New code'}</button>
                    </div>
                    <input ref={picker} type="file" multiple hidden onChange={(event) => { give(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
                </div>
            )}

            {met && !arrived.length && (
                <div className={`mt-5 flex min-h-[20rem] flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors ${over ? 'border-rule bg-white/15' : 'border-white/35'}`}>
                    <p className="font-display text-2xl font-extrabold md:text-3xl">Now point your phone at something and flick it up</p>
                    <p className="mt-3 max-w-lg leading-7 text-mat-text">It works the other way too: drop a file here, or press Ctrl+V, and it goes to the {other}.</p>
                </div>
            )}

            {arrived.length > 0 && (
                <div className={`mt-6 grid gap-x-8 gap-y-10 rounded-lg sm:grid-cols-2 lg:grid-cols-3 ${over ? 'outline outline-2 outline-offset-8 outline-rule' : ''}`}>
                    {arrived.map((thing, index) => (
                        <div key={thing.id} className={index > 0 ? '' : arrived.length === 1 ? 'sm:col-span-2 lg:col-span-3' : 'sm:col-span-2 lg:row-span-2'}>
                            <ThingCard thing={thing} mat={mat} phone={false} onCopied={copied} />
                        </div>
                    ))}
                </div>
            )}

            {sent.length > 0 && <Sent things={sent} other={other} />}

            <p aria-live="polite" className={`fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-md bg-ink px-5 py-3 font-bold text-white shadow-sheet ${note ? '' : 'hidden'}`}>{note}</p>
        </div>
    );
}

/** The list of what went to the other device. */
export function Sent({ things, other }: { things: RealPaste['things']; other: string }) {
    return (
        <ul className="mt-8 space-y-1.5 text-[0.9375rem] leading-6 text-mat-text">
            {things.slice(0, 6).map((thing) => (
                <li key={thing.id} data-sent={thing.state}>
                    <strong className="break-words text-white">{thing.name}</strong>{' '}
                    {thing.state === 'ready' ? `is on the ${other}.` : thing.state === 'failed' ? thing.problem : thing.state === 'moving' ? `${Math.round(thing.progress * 100)}% sent` : 'waits for the connection.'}
                </li>
            ))}
        </ul>
    );
}

function Step({ number, children }: { number: number; children: React.ReactNode }) {
    return (
        <li className="flex gap-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-rule font-display text-xl font-extrabold text-ink" aria-hidden="true">{number}</span>
            <span className="pt-1">{children}</span>
        </li>
    );
}

export function Glow({ from }: { from: 'below' | 'above' }) {
    return <div className={`${css.glow} ${from === 'below' ? css.fromBelow : css.fromAbove}`} aria-hidden="true"><span /><span /><span /></div>;
}
