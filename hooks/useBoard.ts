'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { Item, readItem, Stroke } from '@/lib/board';
import { BACKEND_URL } from '@/lib/backend';
import { uuidV4 } from '@/lib/random';

/** Everything travels as a "drawing" message, which the server passes on to the others in the same room. */
type Message =
    | { kind: 'item'; item: Item }
    | { kind: 'part'; item: Stroke }
    | { kind: 'remove'; ids: string[] }
    | { kind: 'hello' | 'here'; from: string }
    | { kind: 'state'; to: string; items: Item[] };

/** The server closes connections that send more than 1 MB at once. */
const CHUNK = 600_000;

/** The things on a board, kept the same for everybody who has its link open. */
export function useBoard(room: string) {
    const items = useRef<Item[]>([]);
    const [version, setVersion] = useState(0);
    const [people, setPeople] = useState(1);
    const [online, setOnline] = useState(false);
    const [me] = useState(uuidV4);
    const socket = useRef<Socket | null>(null);

    const changed = useCallback(() => setVersion((count) => count + 1), []);
    const send = useCallback((message: Message) => { socket.current?.emit('drawing', { ...message, roomId: room }); }, [room]);

    const put = useCallback((item: Item) => {
        const at = items.current.findIndex(({ id }) => id === item.id);
        items.current = at < 0 ? [...items.current, item] : items.current.map((old, index) => (index === at ? item : old));
        changed();
    }, [changed]);
    const drop = useCallback((ids: string[]) => { items.current = items.current.filter(({ id }) => !ids.includes(id)); changed(); }, [changed]);

    // The board survives a reload in this browser. The server keeps nothing.
    useEffect(() => {
        if (!room) return;
        try { items.current = (JSON.parse(localStorage.getItem(`board-${room}`) ?? '[]') as unknown[]).map(readItem).filter((item): item is Item => item !== null); } catch { items.current = []; }
        changed();
    }, [room, changed]);
    useEffect(() => {
        if (!room || !version) return;
        const timer = setTimeout(() => {
            try {
                Object.keys(localStorage).filter((key) => key.startsWith('board-') && key !== `board-${room}`).forEach((key) => localStorage.removeItem(key));
                localStorage.setItem(`board-${room}`, JSON.stringify(items.current));
            } catch { /* Full, or storage is off. The board still works. */ }
        }, 800);
        return () => clearTimeout(timer);
    }, [room, version]);

    useEffect(() => {
        if (!room) return;
        let stop = false;
        const seen = new Map<string, number>();
        const answers = new Map<string, ReturnType<typeof setTimeout>>();
        const count = () => {
            for (const [id, time] of seen) if (Date.now() - time > 26_000) seen.delete(id);
            setPeople(seen.size + 1);
        };
        const beat = setInterval(() => { send({ kind: 'here', from: me }); count(); }, 10_000);

        const receive = (message: Message) => {
            if (message?.kind === 'item' || message?.kind === 'part') { const item = readItem(message.item); if (item) put(item); }
            else if (message?.kind === 'remove' && Array.isArray(message.ids)) drop(message.ids);
            else if (message?.kind === 'here') { seen.set(String(message.from), Date.now()); count(); }
            else if (message?.kind === 'hello') {
                const from = String(message.from);
                seen.set(from, Date.now());
                count();
                send({ kind: 'here', from: me });
                // Someone new has an empty board. Wait a moment, because one answer is enough.
                if (items.current.length) answers.set(from, setTimeout(() => {
                    let part: Item[] = [];
                    let size = 0;
                    for (const item of items.current) {
                        const weight = JSON.stringify(item).length;
                        if (part.length && size + weight > CHUNK) { send({ kind: 'state', to: from, items: part }); part = []; size = 0; }
                        part.push(item);
                        size += weight;
                    }
                    send({ kind: 'state', to: from, items: part });
                }, Math.random() * 500));
            } else if (message?.kind === 'state' && Array.isArray(message.items)) {
                clearTimeout(answers.get(message.to));
                if (message.to === me) message.items.forEach((input) => { const item = readItem(input); if (item) put(item); });
            }
        };

        import('socket.io-client').then(({ io }) => {
            if (stop) return;
            const connection = io(BACKEND_URL, { transports: ['websocket', 'polling'] });
            socket.current = connection;
            connection.on('connect', () => { setOnline(true); connection.emit('join-room', room); send({ kind: 'hello', from: me }); });
            connection.on('disconnect', () => setOnline(false));
            connection.on('drawing', receive);
        });
        return () => { stop = true; clearInterval(beat); answers.forEach(clearTimeout); socket.current?.disconnect(); socket.current = null; setOnline(false); };
    }, [room, me, put, drop, send]);

    return {
        items, version, people, online, me, redraw: changed,
        add: (item: Item) => { put(item); send({ kind: 'item', item }); },
        /** For a line that is still being drawn. */
        grow: (item: Stroke, share: boolean) => { put(item); if (share) send({ kind: 'part', item }); },
        remove: (ids: string[]) => { if (ids.length) { drop(ids); send({ kind: 'remove', ids }); } },
    };
}
