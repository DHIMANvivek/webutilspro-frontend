// Boards stay in this browser, in IndexedDB, because localStorage is too small for pictures. The server keeps nothing.
import type { OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { AppState, BinaryFileData, LibraryItems } from '@excalidraw/excalidraw/types';
import { fromOldBoard } from './board';

const KEPT = 10;

export interface SavedBoard {
    room: string;
    time: number;
    elements: readonly OrderedExcalidrawElement[];
    files: BinaryFileData[];
    view: Partial<AppState>;
}

let database: Promise<IDBDatabase> | undefined;
const open = () => (database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('sketch-board', 1);
    request.onupgradeneeded = () => {
        request.result.createObjectStore('boards', { keyPath: 'room' }).createIndex('time', 'time');
        request.result.createObjectStore('library');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
}));

async function ask<T>(store: string, mode: IDBTransactionMode, question: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const request = question((await open()).transaction(store, mode).objectStore(store));
    return new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
}

export async function loadBoard(room: string): Promise<Omit<SavedBoard, 'room' | 'time'> | null> {
    const saved = await ask<SavedBoard | undefined>('boards', 'readonly', (store) => store.get(room)).catch(() => undefined);
    if (saved) return saved;
    try {
        const old = localStorage.getItem(`board-${room}`);
        if (!old) return null;
        const { elements, files } = fromOldBoard(JSON.parse(old));
        return { elements, files: Object.values(files), view: {} };
    } catch { return null; }
}

/** Keeps the newest boards and drops the rest. */
export async function saveBoard(board: SavedBoard) {
    await ask('boards', 'readwrite', (store) => store.put(board));
    localStorage.removeItem(`board-${board.room}`);
    const rooms = await ask('boards', 'readonly', (store) => store.index('time').getAllKeys());
    for (const room of rooms.slice(0, -KEPT)) await ask('boards', 'readwrite', (store) => store.delete(room));
}

/** Shapes that somebody collected for later. They belong to the browser, not to one board. */
export const library = {
    load: async () => {
        const libraryItems = await ask<LibraryItems | undefined>('library', 'readonly', (store) => store.get('items')).catch(() => undefined);
        return libraryItems ? { libraryItems } : null;
    },
    save: async ({ libraryItems }: { libraryItems: LibraryItems }) => { await ask('library', 'readwrite', (store) => store.put(libraryItems, 'items')); },
};
