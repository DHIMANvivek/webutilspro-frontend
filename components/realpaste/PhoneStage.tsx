'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUp, Camera, Images, Layers, Lock, RotateCcw, X, Zap } from 'lucide-react';
import { Choice } from '@/components/bench/controls';
import type { useRealPaste } from '@/hooks/useRealPaste';
import { uuidV4 } from '@/lib/random';
import { isPicture } from '@/lib/realpaste/things';
import ThingCard from './ThingCard';
import { useCamera } from './useCamera';
import css from './realpaste.module.css';

type Mode = 'object' | 'text' | 'photo';
const MODES = [['object', 'Object'], ['text', 'Text'], ['photo', 'Photo']] as const;
const HELP: Record<Mode, string> = {
    object: 'One thing in the middle, on a calm background.',
    text: 'Straight above the page, close enough to read it.',
    photo: 'Sent as it is.',
};

interface Sheet { key: string; files: { blob: Blob; name: string }[]; url: string | null; want: Mode | 'file' }

/** The phone's side: a camera, and a sheet that you flick to the other device. */
export default function PhoneStage({ line, things, mat, restart, retry, onScan }: ReturnType<typeof useRealPaste> & { onScan: () => void }) {
    const [mode, setMode] = useState<Mode>('object');
    const [sheet, setSheet] = useState<Sheet | null>(null);
    /** The key of the sheet that is on its way. */
    const [gone, setGone] = useState('');
    const flying = sheet !== null && sheet.key === gone;
    const [tray, setTray] = useState(false);
    const open = line.state === 'open';
    const { video, live, problem, snap } = useCamera('environment', open);
    const files = useRef<HTMLInputElement>(null);
    const shot = useRef<HTMLInputElement>(null);
    const paper = useRef<HTMLDivElement>(null);
    const drag = useRef<{ y: number; time: number; speed: number; last: number } | null>(null);
    const other = line.peer?.name ?? 'other device';

    const arrived = things.filter(({ mine }) => !mine);
    const sent = things.filter(({ mine }) => mine);
    const under = sent.find(({ state }) => state === 'moving' || state === 'waiting');
    const last = sent[0];

    // Something new has come. It is shown at once, unless a sheet is in the hand.
    const newest = arrived[0]?.id;
    useEffect(() => { if (newest) setTray(true); }, [newest]);
    useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
    useEffect(() => () => { if (sheet?.url) URL.revokeObjectURL(sheet.url); }, [sheet]);
    useEffect(() => {
        if (!open || !('wakeLock' in navigator)) return;
        // The line breaks when the screen goes dark, so it stays on.
        let lock: WakeLockSentinel | undefined;
        const hold = () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').then((next) => { lock = next; }).catch(() => undefined); };
        hold();
        document.addEventListener('visibilitychange', hold);
        return () => { document.removeEventListener('visibilitychange', hold); lock?.release().catch(() => undefined); };
    }, [open]);

    const lay = (blobs: { blob: Blob; name: string }[], want: Sheet['want']) => {
        if (!blobs.length) return;
        setTray(false);
        setSheet({ key: uuidV4(), files: blobs, want, url: isPicture(blobs[0].blob.type) ? URL.createObjectURL(blobs[0].blob) : null });
    };

    const press = async () => {
        if (!live) { shot.current?.click(); return; }
        const blob = await snap();
        if (blob) lay([{ blob, name: `${mode}.jpg` }], mode);
    };

    const place = (y: number, turn = 0) => { if (paper.current) paper.current.style.transform = `translateY(${y}px) rotate(${turn}deg)`; };

    const fly = () => {
        if (!sheet || flying) return;
        setGone(sheet.key);
        navigator.vibrate?.(25);
        for (const { blob, name } of sheet.files) mat.send(blob, isPicture(blob.type) ? sheet.want : 'file', name);
        if (paper.current) { paper.current.style.transition = 'transform 0.42s cubic-bezier(0.5, 0, 0.9, 0.6)'; place(-window.innerHeight * 1.15, 7); }
        // Whoever is quick has the next sheet in the hand by then. That one stays.
        setTimeout(() => setSheet((now) => (now === sheet ? null : now)), 430);
    };

    const down = (event: React.PointerEvent) => {
        if (flying) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { y: event.clientY, time: event.timeStamp, speed: 0, last: event.clientY };
        if (paper.current) paper.current.style.transition = 'none';
    };
    const move = (event: React.PointerEvent) => {
        const hand = drag.current;
        if (!hand) return;
        const gap = Math.max(1, event.timeStamp - hand.time);
        hand.speed = hand.speed * 0.4 + ((event.clientY - hand.last) / gap) * 0.6;
        hand.time = event.timeStamp;
        hand.last = event.clientY;
        const way = event.clientY - hand.y;
        place(way, way / 60);
    };
    const up = () => {
        const hand = drag.current;
        drag.current = null;
        if (!hand) return;
        const way = hand.last - hand.y;
        if (way < -110 || (way < -24 && hand.speed < -0.45)) { fly(); return; }
        if (paper.current) paper.current.style.transition = 'transform 0.25s ease-out';
        if (way > 150 || (way > 40 && hand.speed > 0.7)) { place(window.innerHeight, -6); setTimeout(() => setSheet((now) => (now === sheet ? null : now)), 240); } else place(0);
    };

    const status = !open ? '' : under ? (under.state === 'moving' ? `Sending ${Math.round(under.progress * 100)}%` : 'Sending…') : last?.state === 'failed' ? 'Not sent' : last ? 'Arrived' : '';

    return createPortal(
        <div role="dialog" aria-modal="true" aria-label="RealPaste" className="wup-mat fixed inset-0 z-[60] flex h-[100dvh] flex-col overflow-hidden px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]">
            <header className="flex items-center gap-3">
                <p className="flex min-w-0 flex-1 items-center gap-2 font-bold" role="status">
                    <span className={`h-3 w-3 shrink-0 rounded-full ${open ? 'bg-[#7ee2a8]' : 'bg-rule'}`} aria-hidden="true" />
                    <span className="truncate">{open ? other : line.state === 'lost' ? 'Reconnecting…' : line.state === 'joining' ? 'Connecting…' : 'Not connected'}</span>
                    {open && (line.direct ? <Zap className="h-4 w-4 shrink-0 text-rule" aria-label="Straight from device to device" /> : <Lock className="h-4 w-4 shrink-0 text-rule" aria-label="Locked, through our server" />)}
                </p>
                <p className="shrink-0 text-sm font-bold text-rule" aria-live="polite" data-status={status}>{status}</p>
                <button type="button" onClick={restart} aria-label="Disconnect" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-mat-deep"><X className="h-5 w-5" aria-hidden="true" /></button>
            </header>

            {!open ? (
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                    <p className="font-display text-3xl font-extrabold">{line.state === 'joining' ? 'Looking for the other device…' : line.state === 'lost' ? `Lost the ${other}` : line.state === 'busy' ? 'This code was used already' : line.state === 'ended' ? `The ${other} has said goodbye` : 'Nobody answers'}</p>
                    <p className="mt-3 max-w-sm leading-7 text-mat-text">{line.state === 'joining' ? 'This takes a second or two.' : line.state === 'lost' ? 'We keep trying. Is the page still open there?' : 'Every code works for one phone. Take a new one on the other device and scan it.'}</p>
                    {line.state !== 'joining' && line.state !== 'lost' && (
                        <div className="mt-6 flex flex-wrap justify-center gap-3">
                            <button type="button" onClick={onScan} className="btn-rule"><Camera className="h-5 w-5" aria-hidden="true" /> Scan a new code</button>
                            {line.state === 'nobody' && <button type="button" onClick={retry} className="btn-secondary">Try again</button>}
                        </div>
                    )}
                </div>
            ) : (
                <div className={`${css.split} mt-3 flex min-h-0 flex-1 flex-col`}>
                    <div className="relative min-h-0 flex-1">
                        <video ref={video} muted playsInline aria-label="Camera" className={`h-full w-full rounded-xl bg-mat-900 object-cover ${sheet ? 'opacity-30' : ''}`} />
                        {!sheet && live && <Corners />}
                        {!sheet && problem && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                                <p className="leading-7">{problem}</p>
                                <button type="button" onClick={() => shot.current?.click()} className="btn-rule mt-4"><Camera className="h-5 w-5" aria-hidden="true" /> Take a photo instead</button>
                            </div>
                        )}
                        {sheet && (
                            <div key={sheet.key} ref={paper} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} data-sheet className="absolute inset-0 flex touch-none select-none flex-col rounded-xl bg-white p-2.5 shadow-sheet">
                                {sheet.url
                                    // eslint-disable-next-line @next/next/no-img-element
                                    ? <img src={sheet.url} alt="Your photo" draggable={false} className="min-h-0 w-full flex-1 rounded-lg object-contain" />
                                    : <p className="flex flex-1 items-center justify-center break-all px-4 text-center font-display text-2xl font-bold text-ink">{sheet.files[0].name}</p>}
                                {sheet.files.length > 1 && <p className="pt-2 text-center font-bold text-ink">{sheet.files.length} files</p>}
                            </div>
                        )}
                        {sheet && !flying && <p className={`${css.hint} pointer-events-none absolute inset-x-0 top-4 mx-auto flex w-fit items-center gap-2 rounded-full bg-rule px-5 py-2.5 font-display text-lg font-extrabold text-ink`}><ArrowUp className="h-5 w-5" aria-hidden="true" /> Flick it up</p>}
                    </div>

                    <div className={css.controls}>
                    {last?.state === 'failed' && !sheet && <p role="alert" className="mt-3 rounded-md bg-rule-soft px-3 py-2 text-[0.9375rem] leading-6 text-ink">{last.problem}</p>}
                    {sheet ? (
                        <div className="mt-4 grid grid-cols-2 gap-3">
                            <button type="button" onClick={() => setSheet(null)} className="btn-secondary !min-h-14"><RotateCcw className="h-5 w-5" aria-hidden="true" /> Again</button>
                            <button type="button" onClick={fly} className="btn-rule !min-h-14"><ArrowUp className="h-5 w-5" aria-hidden="true" /> Send</button>
                        </div>
                    ) : (
                        <>
                            <div className="mt-3 flex justify-center"><Choice label="What to take" options={MODES} value={mode} onChange={setMode} /></div>
                            <p className="mt-1.5 text-center text-sm text-mat-text">{HELP[mode]}</p>
                            <div className="mt-3 flex items-center justify-between px-3">
                                <button type="button" onClick={() => files.current?.click()} className="flex w-20 flex-col items-center gap-1 text-sm font-bold"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-mat-deep"><Images className="h-5 w-5" aria-hidden="true" /></span>Files</button>
                                <button type="button" onClick={press} aria-label="Take it" className={`${css.shutter} flex h-[4.75rem] w-[4.75rem] items-center justify-center rounded-full border-4 border-white bg-rule text-ink`}><Camera className="h-7 w-7" aria-hidden="true" /></button>
                                <button type="button" onClick={() => setTray(true)} className="flex w-20 flex-col items-center gap-1 text-sm font-bold"><span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-mat-deep"><Layers className="h-5 w-5" aria-hidden="true" />{arrived.length > 0 && <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-rule px-1 text-xs text-ink">{arrived.length}</span>}</span>Received</button>
                            </div>
                        </>
                    )}
                    </div>
                </div>
            )}

            {tray && !sheet && (
                <section aria-label="Received" className="wup-mat absolute inset-x-0 bottom-0 top-16 z-10 flex flex-col rounded-t-2xl border-t-4 border-rule shadow-sheet">
                    <div className="flex items-center justify-between px-4 py-2"><h2 className="font-display text-xl font-bold">Received</h2><button type="button" onClick={() => setTray(false)} className="btn-rule !min-h-11 !px-4">Back to the camera</button></div>
                    <div className="flex-1 space-y-9 overflow-y-auto overscroll-contain px-4 pb-8 pt-2">
                        {arrived.length ? arrived.map((thing) => <ThingCard key={thing.id} thing={thing} mat={mat} phone onCopied={() => undefined} />) : <p className="pt-6 text-center leading-7 text-mat-text">Nothing yet. What the other device sends lands here.</p>}
                    </div>
                </section>
            )}

            <input ref={files} type="file" multiple hidden onChange={(event) => { lay(Array.from(event.target.files ?? []).map((file) => ({ blob: file, name: file.name })), 'file'); event.target.value = ''; }} />
            <input ref={shot} type="file" accept="image/*" capture="environment" hidden onChange={(event) => { lay(Array.from(event.target.files ?? []).map((file) => ({ blob: file, name: file.name })), mode); event.target.value = ''; }} />
        </div>,
        document.body,
    );
}

function Corners() {
    const corner = 'absolute h-9 w-9 border-rule';
    return (
        <div className="pointer-events-none absolute inset-[9%]" aria-hidden="true">
            <span className={`${corner} left-0 top-0 rounded-tl-lg border-l-4 border-t-4`} /><span className={`${corner} right-0 top-0 rounded-tr-lg border-r-4 border-t-4`} />
            <span className={`${corner} bottom-0 left-0 rounded-bl-lg border-b-4 border-l-4`} /><span className={`${corner} bottom-0 right-0 rounded-br-lg border-b-4 border-r-4`} />
        </div>
    );
}
