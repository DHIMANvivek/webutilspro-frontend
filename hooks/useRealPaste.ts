'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { sharpenScissors } from '@/lib/realpaste/cutter';
import { Device, thisDevice } from '@/lib/realpaste/device';
import { Link, LinkState } from '@/lib/realpaste/link';
import { languageOfBrowser } from '@/lib/realpaste/reader';
import { isSecret, newSecret, readSecret } from '@/lib/realpaste/secret';
import { Thing, Things } from '@/lib/realpaste/things';
import { uuidV4 } from '@/lib/random';

declare global {
    interface Window {
        /** The secret from the scanned code. The page moves it here before anything else can read the address. */
        realpaste?: string;
    }
}

/** Kept for this tab only, so that a reload doesn't cut the line. */
const NOTE = 'realpaste';
interface Note { me: string; host: string; guest: string | null }

function readNote(): Note {
    try {
        const note = JSON.parse(sessionStorage.getItem(NOTE) ?? 'null') as Note | null;
        if (note && typeof note.me === 'string' && isSecret(note.host)) return { me: note.me, host: note.host, guest: isSecret(note.guest) ? note.guest : null };
    } catch { /* Storage is off, or somebody has written nonsense into it. */ }
    return { me: uuidV4(), host: newSecret(), guest: null };
}

export interface Line {
    state: LinkState;
    peer: Device | null;
    /** True when nothing goes through our server. */
    direct: boolean;
    role: 'host' | 'guest';
}

/** Connects this device with another one, and keeps the list of the things they have sent each other. */
export function useRealPaste() {
    const [line, setLine] = useState<Line>({ state: 'waiting', peer: null, direct: false, role: 'host' });
    const [secret, setSecret] = useState('');
    const [things, setThings] = useState<Thing[]>([]);
    const [device, setDevice] = useState<Device | null>(null);
    const note = useRef<Note | null>(null);
    const host = useRef<Link | null>(null);
    const guest = useRef<Link | null>(null);
    const active = useRef<Link | null>(null);
    const store = useRef<Things | null>(null);
    if (!store.current) store.current = new Things(() => active.current, () => setThings(store.current!.list));

    const save = (part: Partial<Note>) => {
        note.current = { ...note.current!, ...part };
        try { sessionStorage.setItem(NOTE, JSON.stringify(note.current)); } catch { /* Then a reload needs a new scan. */ }
    };

    const show = useCallback((link: Link) => setLine({ state: link.state, peer: link.peer, direct: link.direct, role: link.role }), []);

    const make = useCallback((role: 'host' | 'guest', code: string) => {
        const link: Link = new Link(role, code, note.current!.me, {
            onState: (state) => {
                if (role === 'host' ? host.current !== link : guest.current !== link) return;
                if (state === 'open') {
                    // The first line that stands wins. The other attempt isn't needed any more.
                    if (active.current !== link) {
                        active.current = link;
                        if (role === 'host') { guest.current?.close(false); guest.current = null; save({ guest: null }); } else { host.current?.close(false); host.current = null; }
                    }
                    if (thisDevice().kind === 'computer') sharpenScissors();
                    store.current!.work();
                }
                if (state === 'ended' && active.current === link) active.current = null;
                show(link);
            },
            onMessage: (message) => store.current!.message(message),
            onChunk: (chunk) => store.current!.chunk(chunk),
            onBreak: () => store.current!.broken(),
            // Two phones, face to face, may read each other's code in the same moment. Then the code that comes first in the alphabet counts, for both.
            allow: () => !guest.current || guest.current.state !== 'joining' || code < guest.current.secret,
        });
        return link;
    }, [show]);

    /** Shows a code and waits for somebody to scan it. */
    const wait = useCallback((fresh: boolean) => {
        guest.current?.close();
        host.current?.close();
        guest.current = null;
        active.current = null;
        if (fresh) save({ me: uuidV4(), host: newSecret() });
        save({ guest: null });
        const code = note.current!.host;
        setSecret(code);
        host.current = make('host', code);
        show(host.current);
    }, [make, show]);

    /** Answers a code from another screen. */
    const join = useCallback((code: string) => {
        if (active.current?.state === 'open' || guest.current?.secret === code || code === note.current?.host) return;
        // Somebody is already answering our own code.
        if (host.current?.state === 'waiting' && host.current.peer) return;
        guest.current?.close(false);
        save({ guest: code });
        guest.current = make('guest', code);
        show(guest.current);
    }, [make, show]);

    useEffect(() => {
        note.current = readNote();
        store.current!.language = languageOfBrowser();
        setDevice(thisDevice());
        const scanned = () => {
            const code = window.realpaste ?? readSecret(window.location.href);
            delete window.realpaste;
            if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
            return isSecret(code) ? code : null;
        };
        const code = scanned();
        // A new scan is a new meeting, also when this tab has met somebody before.
        if (code) { save({ me: note.current.guest === code ? note.current.me : uuidV4() }); setSecret(note.current.host); join(code); }
        else if (note.current.guest) { setSecret(note.current.host); join(note.current.guest); }
        else wait(false);

        const again = () => { const next = scanned(); if (next) { active.current?.close(); active.current = null; join(next); } };
        window.addEventListener('hashchange', again);
        return () => {
            window.removeEventListener('hashchange', again);
            host.current?.close();
            guest.current?.close();
            host.current = guest.current = active.current = null;
        };
    }, [join, wait]);

    return {
        line, secret, things, device,
        mat: store.current!,
        join,
        /** Ends the line and shows a new code. */
        restart: useCallback(() => wait(true), [wait]),
        retry: useCallback(() => guest.current?.retry(), []),
    };
}
