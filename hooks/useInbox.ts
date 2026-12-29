'use client';

import { useCallback, useEffect, useState } from 'react';
import { BACKEND_URL } from '@/lib/backend';

interface Kind {
    /** Path under /api on the server. */
    path: 'webhooks' | 'otlp';
    list: 'requests' | 'captures';
    event: 'new-request' | 'new-otlp-export';
}

export const WEBHOOKS: Kind = { path: 'webhooks', list: 'requests', event: 'new-request' };
export const OTLP: Kind = { path: 'otlp', list: 'captures', event: 'new-otlp-export' };

const remember = (key: string, value: string | null) => {
    try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch { /* Private windows can refuse storage. */ }
};

/** A temporary address on the server, and everything that arrives there. The address survives a reload. */
export function useInbox<Item extends { _id: string }>({ path, list, event }: Kind) {
    const [id, setId] = useState<string | null>(null);
    const [items, setItems] = useState<Item[]>([]);
    const [state, setState] = useState<'idle' | 'busy' | 'live' | 'offline'>('idle');
    const [problem, setProblem] = useState('');
    const base = `${BACKEND_URL}/api/${path}`;
    const key = `inbox-${path}`;

    useEffect(() => {
        try { setId(localStorage.getItem(key)); } catch { /* Start with a new address instead. */ }
    }, [key]);

    const load = useCallback(async () => {
        if (!id) return;
        const response = await fetch(`${base}/${list}/${encodeURIComponent(id)}`);
        if (!response.ok) throw new Error();
        const loaded: Item[] = await response.json();
        // Keep what arrived over the live connection while this was loading.
        setItems((all) => [...all.filter((item) => !loaded.some(({ _id }) => _id === item._id)), ...loaded]);
    }, [base, id, list]);

    useEffect(() => {
        if (!id) return;
        let stop = false;
        let disconnect = () => {};
        let late: number | undefined;
        load().catch(() => !stop && setProblem('The list could not be loaded. New requests still appear here.'));
        import('socket.io-client').then(({ io }) => {
            if (stop) return;
            const socket = io(BACKEND_URL, { transports: ['websocket', 'polling'] });
            socket.on('connect', () => {
                socket.emit('join-room', id);
                setState('live');
                setProblem('');
                // A request can arrive after the list was loaded and before the server has added us to the room. Look again.
                window.clearTimeout(late);
                late = window.setTimeout(() => load().catch(() => {}), 1000);
            });
            socket.on('disconnect', () => setState('offline'));
            socket.on('connect_error', () => setState('offline'));
            socket.on(event, (item: Item) => setItems((all) => (all.some(({ _id }) => _id === item._id) ? all : [item, ...all])));
            disconnect = () => socket.disconnect();
        });
        return () => { stop = true; window.clearTimeout(late); disconnect(); };
    }, [id, event, load]);

    const create = async () => {
        setState('busy');
        setProblem('');
        try {
            const response = await fetch(`${base}/create`, { method: 'POST' });
            const { bucketId } = await response.json();
            if (!bucketId) throw new Error();
            setItems([]);
            setId(bucketId);
            remember(key, bucketId);
        } catch {
            setState(id ? 'live' : 'idle');
            setProblem('The server didn\'t answer. Try again in a moment.');
        }
    };

    const clear = async () => {
        if (!id) return;
        try {
            const response = await fetch(`${base}/${list}/${encodeURIComponent(id)}`, { method: 'DELETE' });
            if (!response.ok) throw new Error();
            setItems([]);
        } catch {
            setProblem('The requests could not be deleted. Try again in a moment.');
        }
    };

    return { id, items, state, problem, create, clear, address: id ? `${base}/receive/${id}` : '' };
}
