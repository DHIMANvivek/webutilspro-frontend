'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { bumpVersion, CaptureUpdateAction, hashElementsVersion, isInvisiblySmallElement, newElementWith, reconcileElements } from '@excalidraw/excalidraw';
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { AppState, BinaryFileData, BinaryFiles, Collaborator, ExcalidrawImperativeAPI, SocketId } from '@excalidraw/excalidraw/types';
import { inParcels, packFile, readElements, readFile, usedFiles, worthKeeping } from '@/lib/board';
import { saveBoard } from '@/lib/board-store';
import { BACKEND_URL } from '@/lib/backend';
import { uuidV4 } from '@/lib/random';

type Pointer = NonNullable<Collaborator['pointer']>;

/** Everything travels as a "drawing" message, which the server passes on to the others in the same room. */
type Message = { from: string } & (
    | { kind: 'elements'; elements: readonly OrderedExcalidrawElement[] }
    | { kind: 'state'; to: string; elements: readonly OrderedExcalidrawElement[] }
    | { kind: 'want'; files: string[] }
    | { kind: 'file'; file: BinaryFileData }
    | { kind: 'hello' | 'here'; name: string }
    | { kind: 'pointer'; name: string; pointer: Pointer; button: 'up' | 'down'; selected: AppState['selectedElementIds'] }
    | { kind: 'bye' }
);

interface Person extends Pick<Collaborator, 'pointer' | 'button' | 'selectedElementIds' | 'username'> { time: number }

/** Keeps a board the same for everybody who has its link open, and saves it in this browser. */
export function useBoard(room: string, api: ExcalidrawImperativeAPI | null, name: string) {
    const [people, setPeople] = useState(1);
    const [online, setOnline] = useState(false);
    const [me] = useState(uuidV4);
    const called = useRef(name);
    // Excalidraw reports the first change when it has loaded the saved board. Anything that came in earlier would be overwritten.
    const [ready, setReady] = useState(false);
    const latest = useRef<{ elements: readonly OrderedExcalidrawElement[]; state: AppState; files: BinaryFiles } | null>(null);
    const changed = useRef(() => {});
    const pointed = useRef<(pointer: Pointer, button: 'up' | 'down') => void>(() => {});
    const introduce = useRef(() => {});

    useEffect(() => { called.current = name; introduce.current(); }, [name]);

    useEffect(() => {
        if (!room || !api || !ready) return;
        let stop = false;
        let socket: Socket | null = null;
        /** The version of each element that the others have. */
        const sent = new Map<string, number>();
        const known = new Map<string, OrderedExcalidrawElement>();
        const wanted = new Map<string, number>();
        const packed = new Map<string, Promise<BinaryFileData>>();
        let lastFile = 0;
        const crowd = new Map<string, Person>();
        const answers = new Map<string, ReturnType<typeof setTimeout>>();
        let sending: ReturnType<typeof setTimeout> | undefined;
        let saving: ReturnType<typeof setTimeout> | undefined;
        let pause = 50;
        let saved = '';
        /** True until the others have what was drawn here without a connection. */
        let owing = true;

        const send = (message: Message extends infer Kind ? Kind extends Message ? Omit<Kind, 'from'> : never : never) => socket?.emit('drawing', { ...message, from: me, roomId: room });
        /** Pictures are large, so they only travel when somebody misses one. */
        const askForFiles = () => {
            const have = api.getFiles();
            const files = new Set<string>();
            for (const element of api.getSceneElements()) if (element.type === 'image' && element.fileId && !have[element.fileId] && Date.now() - Math.max(wanted.get(element.fileId) ?? 0, lastFile) > 8000) files.add(element.fileId);
            files.forEach((id) => wanted.set(id, Date.now()));
            if (files.size) send({ kind: 'want', files: [...files] });
        };

        /** Sends what has changed since the last time. */
        const share = () => {
            sending = undefined;
            if (stop) return;
            let all = api.getSceneElementsIncludingDeleted();
            const here = new Set(all.map(({ id }) => id));
            // Opening a file replaces the whole board. For the others, the old things have to be deleted one by one.
            const lost = [...known.values()].filter(({ id }) => !here.has(id));
            if (lost.length) {
                all = [...all, ...lost.map((element) => newElementWith(element, { isDeleted: true }, true))];
                api.updateScene({ elements: all, captureUpdate: CaptureUpdateAction.NEVER });
                all = api.getSceneElementsIncludingDeleted();
            }
            all.forEach((element) => known.set(element.id, element));
            if (!socket?.connected) return;
            const news = all.filter((element) => {
                const before = sent.get(element.id);
                if (element.version === before || !worthKeeping(element) || (!element.isDeleted && isInvisiblySmallElement(element))) return false;
                // An older copy of an element, from a file. It counts as the newest one now.
                if (before !== undefined && element.version < before) bumpVersion(element, before);
                return true;
            });
            // Whoever comes later gets the whole board anyway.
            news.forEach(({ id, version }) => sent.set(id, version));
            if (!news.length || !crowd.size) return;
            const parcels = inParcels(news);
            parcels.forEach((elements) => send({ kind: 'elements', elements }));
            // A long line grows with every move. This keeps it under about 1 MB per second.
            pause = Math.max(50, JSON.stringify(parcels[0]).length / 1000);
        };

        const save = () => {
            clearTimeout(saving);
            saving = undefined;
            if (!latest.current) return;
            const { elements, files, state: { viewBackgroundColor, gridModeEnabled, scrollX, scrollY, zoom } } = latest.current;
            const view = { viewBackgroundColor, gridModeEnabled, scrollX, scrollY, zoom };
            // Other people's pointers count as changes too, but there is nothing to save.
            const now = `${hashElementsVersion(elements)} ${Object.keys(files).length} ${JSON.stringify(view)}`;
            if (!elements.length || now === saved) return;
            saved = now;
            // Without storage, or when it is full, the board still works.
            saveBoard({ room, time: Date.now(), elements: elements.filter(worthKeeping), files: usedFiles(elements, files), view }).catch(() => {});
        };

        const merge = (input: unknown) => {
            const news = readElements(input);
            if (!news.length) return;
            const empty = !api.getSceneElements().length;
            const elements = reconcileElements(api.getSceneElementsIncludingDeleted(), news, api.getAppState());
            const after = new Map(elements.map((element) => [element.id, element]));
            // Where my own version won, it still has to be sent.
            for (const { id, version, versionNonce } of news) if (after.get(id)?.version === version && after.get(id)?.versionNonce === versionNonce) sent.set(id, version);
            elements.forEach((element) => known.set(element.id, element));
            api.updateScene({ elements, captureUpdate: CaptureUpdateAction.NEVER });
            askForFiles();
            return empty;
        };

        const showPeople = () => {
            for (const [id, { time }] of crowd) if (Date.now() - time > 26_000) crowd.delete(id);
            setPeople(crowd.size + 1);
            api.updateScene({ collaborators: new Map([...crowd].map(([id, { time, ...person }]) => [id as SocketId, { ...person, id, socketId: id as SocketId }])) });
        };
        const meet = (from: string, username: unknown, more: Partial<Person> = {}) => {
            crowd.set(from, { ...crowd.get(from), ...more, username: typeof username === 'string' ? username.slice(0, 40) : 'Guest', time: Date.now() });
            showPeople();
        };

        const receive = (message: Partial<Record<string, unknown>> | null) => {
            const from = message?.from;
            if (!message || typeof from !== 'string' || from.length > 60 || from === me) return;
            if (message.kind === 'elements') merge(message.elements);
            else if (message.kind === 'state') {
                clearTimeout(answers.get(String(message.to)));
                // A drawing can lie far outside the part that a newcomer sees.
                if (message.to === me && merge(message.elements)) api.scrollToContent(api.getSceneElements(), { fitToContent: true });
            } else if (message.kind === 'want' && Array.isArray(message.files)) {
                // Everybody may have the picture. One answer is enough here as well.
                for (const file of Object.values(api.getFiles())) if (message.files.includes(file.id)) answers.set(file.id, setTimeout(async () => {
                    if (!packed.has(file.id)) packed.set(file.id, packFile(file));
                    // A picture that this browser can't open stays missing for the others.
                    try { send({ kind: 'file', file: await packed.get(file.id)! }); } catch { /* Somebody else may have it. */ }
                }, Math.random() * 200));
            } else if (message.kind === 'file') {
                const file = readFile(message.file);
                if (!file) return;
                lastFile = Date.now();
                clearTimeout(answers.get(file.id));
                if (!api.getFiles()[file.id]) api.addFiles([file]);
            } else if (message.kind === 'here') {
                meet(from, message.name);
                if (owing) { owing = false; sent.clear(); share(); }
            }
            else if (message.kind === 'pointer') {
                const { x, y, tool } = (message.pointer ?? {}) as Partial<Pointer>;
                if (!Number.isFinite(x) || !Number.isFinite(y)) return;
                meet(from, message.name, {
                    pointer: { x: x!, y: y!, tool: tool === 'laser' ? 'laser' : 'pointer' },
                    button: message.button === 'down' ? 'down' : 'up',
                    selectedElementIds: typeof message.selected === 'object' && message.selected ? message.selected as AppState['selectedElementIds'] : {},
                });
            } else if (message.kind === 'bye') { crowd.delete(from); showPeople(); }
            else if (message.kind === 'hello') {
                meet(from, message.name);
                owing = false;
                send({ kind: 'here', name: called.current });
                // Someone new has an empty board. Wait a moment, because one answer is enough.
                const elements = () => api.getSceneElementsIncludingDeleted().filter(worthKeeping);
                if (elements().length) answers.set(from, setTimeout(() => {
                    inParcels(elements()).forEach((parcel) => send({ kind: 'state', to: from, elements: parcel }));
                }, Math.random() * 500));
            }
        };

        changed.current = () => { sending ??= setTimeout(share, pause); saving ??= setTimeout(save, 800); };
        let last = 0;
        let pressed = 'up';
        pointed.current = (pointer, button) => {
            if (!socket?.connected || !crowd.size || (button === pressed && Date.now() - last < 50)) return;
            last = Date.now();
            pressed = button;
            send({ kind: 'pointer', name: called.current, pointer, button, selected: api.getAppState().selectedElementIds });
        };
        introduce.current = () => { if (socket?.connected) send({ kind: 'here', name: called.current }); };
        const beat = setInterval(() => { introduce.current(); showPeople(); askForFiles(); }, 10_000);
        const leave = () => { save(); if (socket?.connected) send({ kind: 'bye' }); };
        const hide = () => { if (document.visibilityState === 'hidden') save(); };
        window.addEventListener('pagehide', leave);
        document.addEventListener('visibilitychange', hide);

        import('socket.io-client').then(({ io }) => {
            if (stop) return;
            socket = io(BACKEND_URL, { transports: ['websocket', 'polling'] });
            socket.on('connect', () => {
                setOnline(true);
                socket!.emit('join-room', room);
                owing = true;
                send({ kind: 'hello', name: called.current });
            });
            socket.on('disconnect', () => { setOnline(false); crowd.clear(); showPeople(); });
            socket.on('drawing', receive);
        });
        return () => {
            leave();
            stop = true;
            clearInterval(beat);
            clearTimeout(sending);
            answers.forEach(clearTimeout);
            window.removeEventListener('pagehide', leave);
            document.removeEventListener('visibilitychange', hide);
            changed.current = introduce.current = pointed.current = () => {};
            socket?.disconnect();
            setOnline(false);
        };
    }, [room, api, me, ready]);

    return {
        people, online,
        onChange: useCallback((elements: readonly OrderedExcalidrawElement[], state: AppState, files: BinaryFiles) => { latest.current = { elements, state, files }; setReady(true); changed.current(); }, []),
        onPointerUpdate: useCallback(({ pointer, button }: { pointer: Pointer; button: 'up' | 'down' }) => pointed.current(pointer, button), []),
    };
}
