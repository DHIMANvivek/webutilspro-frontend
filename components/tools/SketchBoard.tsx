'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Circle, Eraser, Highlighter, ImagePlus, Minus, Pen, Redo2, Square, Type, Undo2 } from 'lucide-react';
import { useBoard } from '@/hooks/useBoard';
import { BOARD, drawItem, Item, Shape, Stroke, touches } from '@/lib/board';
import { saveFile } from '@/lib/browser';
import { encodeUnder, openPicture } from '@/lib/image';
import { uuidV4 } from '@/lib/random';
import { CopyButton } from '@/components/bench/controls';

type Tool = Shape | 'text' | 'eraser';
const TOOLS: [Tool, string, typeof Pen][] = [['pen', 'Pen', Pen], ['marker', 'Highlighter', Highlighter], ['line', 'Line', Minus], ['arrow', 'Arrow', ArrowUpRight], ['box', 'Box', Square], ['circle', 'Circle', Circle], ['text', 'Text', Type], ['eraser', 'Eraser', Eraser]];
const COLOURS: [string, string][] = [['#11201c', 'Black'], ['#d92d20', 'Red'], ['#e8890c', 'Orange'], ['#2b8a3e', 'Green'], ['#1971c2', 'Blue'], ['#7048e8', 'Purple']];
const SIZES: [number, string][] = [[4, 'Thin'], [8, 'Medium'], [18, 'Thick']];

export default function SketchBoard() {
    const [room, setRoom] = useState('');
    const [tool, setTool] = useState<Tool>('pen');
    const [colour, setColour] = useState(COLOURS[0][0]);
    const [size, setSize] = useState(8);
    const [typing, setTyping] = useState<{ x: number; y: number; text: string } | null>(null);
    const [undone, setUndone] = useState<Item[]>([]);
    const [asking, setAsking] = useState(false);
    const [link, setLink] = useState('');
    const canvas = useRef<HTMLCanvasElement>(null);
    const picker = useRef<HTMLInputElement>(null);
    const stroke = useRef<Stroke | null>(null);
    const sent = useRef(0);
    const { items, version, people, online, me, redraw, add, grow, remove } = useBoard(room);

    useEffect(() => {
        const address = new URL(window.location.href);
        const id = address.searchParams.get('room')?.slice(0, 60) || uuidV4();
        address.searchParams.set('room', id);
        address.hash = '';
        window.history.replaceState(window.history.state, '', address);
        setLink(address.href);
        setRoom(id);
    }, []);

    const paint = useCallback(() => {
        const board = canvas.current;
        if (!board) return;
        const width = Math.round(board.clientWidth * (window.devicePixelRatio || 1));
        if (board.width !== width) { board.width = width; board.height = Math.round((width * BOARD.height) / BOARD.width); }
        const pen = board.getContext('2d')!;
        pen.setTransform(board.width / BOARD.width, 0, 0, board.height / BOARD.height, 0, 0);
        pen.clearRect(0, 0, BOARD.width, BOARD.height);
        items.current.forEach((item) => drawItem(pen, item, redraw));
    }, [items, redraw]);

    useEffect(() => { const frame = requestAnimationFrame(paint); return () => cancelAnimationFrame(frame); }, [version, paint]);
    useEffect(() => { window.addEventListener('resize', paint); return () => window.removeEventListener('resize', paint); }, [paint]);

    const undo = useCallback(() => {
        const last = [...items.current].reverse().find(({ by }) => by === me);
        if (last) { remove([last.id]); setUndone((all) => [...all, last]); }
    }, [items, me, remove]);
    const redo = useCallback(() => { const last = undone.at(-1); if (last) { add(last); setUndone(undone.slice(0, -1)); } }, [add, undone]);

    useEffect(() => {
        const press = (event: KeyboardEvent) => {
            if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z' || (event.target as HTMLElement).closest('input, textarea')) return;
            event.preventDefault();
            if (event.shiftKey) redo(); else undo();
        };
        window.addEventListener('keydown', press);
        return () => window.removeEventListener('keydown', press);
    }, [undo, redo]);

    const spot = (event: { clientX: number; clientY: number }): [number, number] => {
        const box = canvas.current!.getBoundingClientRect();
        return [Math.round(((event.clientX - box.left) / box.width) * BOARD.width * 10) / 10, Math.round(((event.clientY - box.top) / box.height) * BOARD.height * 10) / 10];
    };
    const erase = (x: number, y: number) => remove(items.current.filter((item) => touches(item, x, y)).map(({ id }) => id));
    const finishText = () => {
        if (typing?.text.trim()) { add({ id: uuidV4(), by: me, type: 'text', colour, size: 24 + size * 3, x: typing.x, y: typing.y, text: typing.text.trim() }); setUndone([]); }
        setTyping(null);
    };

    const down = (event: React.PointerEvent<HTMLCanvasElement>) => {
        if (event.button !== 0) return;
        const [x, y] = spot(event);
        if (tool === 'text') { event.preventDefault(); if (typing) finishText(); else setTyping({ x, y, text: '' }); return; }
        event.currentTarget.setPointerCapture(event.pointerId);
        if (tool === 'eraser') { erase(x, y); return; }
        stroke.current = { id: uuidV4(), by: me, type: tool, colour, size, points: [x, y] };
        grow(stroke.current, false);
    };
    const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
        if (tool === 'eraser' && event.buttons) return erase(...spot(event));
        const line = stroke.current;
        if (!line) return;
        const free = line.type === 'pen' || line.type === 'marker';
        const native = event.nativeEvent;
        const spots = (free && native.getCoalescedEvents?.().length ? native.getCoalescedEvents() : [native]).map(spot);
        const points = free ? [...line.points] : line.points.slice(0, 2);
        for (const [x, y] of free ? spots : spots.slice(-1)) if (!free || Math.hypot(x - points[points.length - 2], y - points[points.length - 1]) > 1.5) points.push(x, y);
        stroke.current = { ...line, points };
        const share = event.timeStamp - sent.current > 60;
        if (share) sent.current = event.timeStamp;
        grow(stroke.current, share);
    };
    const up = () => {
        if (!stroke.current) return;
        add(stroke.current);
        stroke.current = null;
        setUndone([]);
    };

    const addPhoto = async (file?: File) => {
        if (!file) return;
        try {
            // Small enough to pass through the server in one go.
            const { blob, width, height } = await encodeUnder(await openPicture(file), 'image/webp', 500_000, 1200);
            const data = await new Promise<string>((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result as string); reader.readAsDataURL(blob); });
            const scale = Math.min(1, 700 / width, 700 / height);
            add({ id: uuidV4(), by: me, type: 'image', data, x: 80, y: 80, width: Math.round(width * scale), height: Math.round(height * scale) });
            setUndone([]);
        } catch {
            window.alert('This browser can\'t open that picture.');
        }
    };

    const save = () => {
        const sheet = document.createElement('canvas');
        sheet.width = BOARD.width * 1.5;
        sheet.height = BOARD.height * 1.5;
        const pen = sheet.getContext('2d')!;
        pen.fillStyle = '#ffffff';
        pen.fillRect(0, 0, sheet.width, sheet.height);
        pen.scale(1.5, 1.5);
        items.current.forEach((item) => drawItem(pen, item, () => {}));
        sheet.toBlob((blob) => blob && saveFile('sketch.png', blob, 'image/png'));
    };

    const icon = 'flex h-11 w-11 items-center justify-center rounded-md transition-colors';
    return (
        <div className="wup-sheet">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-3 py-2">
                <div className="flex flex-wrap" role="group" aria-label="Tools">
                    {TOOLS.map(([id, name, Icon]) => <button key={id} type="button" title={name} aria-label={name} aria-pressed={tool === id} onClick={() => { finishText(); setTool(id); }} className={`${icon} ${tool === id ? 'bg-mat text-white' : 'hover:bg-accent-soft'}`}><Icon className="h-5 w-5" aria-hidden="true" /></button>)}
                    <button type="button" title="Picture" aria-label="Add a picture" onClick={() => picker.current?.click()} className={`${icon} hover:bg-accent-soft`}><ImagePlus className="h-5 w-5" aria-hidden="true" /></button>
                    <input ref={picker} type="file" accept="image/*" hidden onChange={(event) => { addPhoto(event.target.files?.[0]); event.target.value = ''; }} />
                </div>
                <div className="flex" role="group" aria-label="Colour">
                    {COLOURS.map(([hex, name]) => <button key={hex} type="button" title={name} aria-label={name} aria-pressed={colour === hex} onClick={() => setColour(hex)} className="flex h-11 w-9 items-center justify-center"><span className={`h-6 w-6 rounded-full ${colour === hex ? 'ring-2 ring-ink ring-offset-2' : ''}`} style={{ background: hex }} /></button>)}
                </div>
                <div className="flex" role="group" aria-label="Thickness">
                    {SIZES.map(([value, name]) => <button key={value} type="button" title={name} aria-label={name} aria-pressed={size === value} onClick={() => setSize(value)} className={`${icon} ${size === value ? 'bg-accent-soft' : 'hover:bg-accent-soft'}`}><span className="rounded-full bg-ink" style={{ width: 5 + value * 0.8, height: 5 + value * 0.8 }} /></button>)}
                </div>
                <div className="flex">
                    <button type="button" title="Undo" aria-label="Undo" onClick={undo} className={`${icon} hover:bg-accent-soft`}><Undo2 className="h-5 w-5" aria-hidden="true" /></button>
                    <button type="button" title="Redo" aria-label="Redo" onClick={redo} disabled={!undone.length} className={`${icon} hover:bg-accent-soft disabled:opacity-35`}><Redo2 className="h-5 w-5" aria-hidden="true" /></button>
                </div>
                <div className="flex flex-wrap items-center lg:ml-auto">
                    {asking ? <span className="flex items-center text-sm">Clear it for everyone?<button type="button" onClick={() => { remove(items.current.map(({ id }) => id)); setAsking(false); }} className="btn-small !text-[#b42318]">Clear</button><button type="button" onClick={() => setAsking(false)} className="btn-small">Keep</button></span> : <button type="button" onClick={() => setAsking(true)} disabled={!items.current.length} className="btn-small">Clear</button>}
                    <button type="button" onClick={save} disabled={!items.current.length} className="btn-small">Save picture</button>
                    <CopyButton text={link} label="Copy link" className="btn-primary !min-h-10 !px-4 !py-1.5" />
                </div>
            </div>
            <div className="relative overflow-hidden bg-white" style={{ aspectRatio: `${BOARD.width} / ${BOARD.height}`, containerType: 'inline-size' }}>
                <canvas
                    ref={canvas} role="img" aria-label="Drawing board" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                    className="absolute inset-0 h-full w-full touch-none" style={{ cursor: tool === 'text' ? 'text' : 'crosshair' }}
                />
                {typing && (
                    <input
                        autoFocus aria-label="Text" value={typing.text} onChange={(event) => setTyping({ ...typing, text: event.target.value })} onBlur={finishText}
                        onKeyDown={(event) => { if (event.key === 'Enter') finishText(); if (event.key === 'Escape') setTyping(null); }}
                        className="absolute w-1/2 border-b-2 border-accent bg-white/80 font-semibold leading-none outline-none"
                        style={{ left: `${(typing.x / BOARD.width) * 100}%`, top: `${(typing.y / BOARD.height) * 100}%`, color: colour, fontSize: `clamp(16px, ${((24 + size * 3) / BOARD.width) * 100}cqw, 80px)` }}
                    />
                )}
                {!items.current.length && !typing && <p className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center font-display text-xl text-[#5f716b] md:text-2xl">Draw something, then copy the link.<br />Whoever opens it draws on this same board.</p>}
            </div>
            <p className="flex items-center gap-2 border-t border-line px-4 py-2.5 text-sm text-muted" aria-live="polite">
                <span className={`h-2.5 w-2.5 rounded-full ${online ? 'bg-[#2f9e5b]' : 'bg-rule'}`} aria-hidden="true" />
                {!online ? 'Connecting. You can draw already.' : people === 1 ? 'Only you are here.' : `${people} people are here.`}
            </p>
        </div>
    );
}
