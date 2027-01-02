// What travels between the people on a shared board, and how boards from before 2027 are read.
import { convertToExcalidrawElements, FONT_FAMILY, getDataURL, restoreElements } from '@excalidraw/excalidraw';
import type { RemoteExcalidrawElement } from '@excalidraw/excalidraw/data/reconcile';
import type { ExcalidrawElement, OrderedExcalidrawElement } from '@excalidraw/excalidraw/element/types';
import type { BinaryFileData, BinaryFiles } from '@excalidraw/excalidraw/types';
import { encodeUnder, openPicture } from './image';

/** The server closes connections that send more than 1 MB at once. */
const CHUNK = 600_000;
/** Somebody who was away for a while still has to hear that a thing was deleted. */
const DELETED_FOR = 24 * 60 * 60 * 1000;

/** Puts things into parcels that are small enough for the server. */
export function inParcels<T>(things: readonly T[]) {
    const parcels: T[][] = [];
    let size = Infinity;
    for (const thing of things) {
        const weight = JSON.stringify(thing).length;
        if (size + weight > CHUNK) { parcels.push([]); size = 0; }
        parcels[parcels.length - 1].push(thing);
        size += weight;
    }
    return parcels;
}

/** Leaves out what was deleted long ago. */
export const worthKeeping = (element: ExcalidrawElement) => !element.isDeleted || Date.now() - element.updated < DELETED_FOR;

/** Checks elements that another person sent. Anything that isn't a drawing is left out. */
export function readElements(input: unknown): RemoteExcalidrawElement[] {
    if (!Array.isArray(input) || input.length > 20_000) return [];
    const drawn = input.filter((item) => typeof item === 'object' && item !== null && typeof item.id === 'string' && typeof item.version === 'number'
        // These hold a whole web page, and nothing on this board makes them.
        && item.type !== 'iframe');
    try { return restoreElements(drawn, null) as RemoteExcalidrawElement[]; } catch { return []; }
}

/** Makes a picture small enough to pass through the server in one go. Small ones stay as they are. */
export async function packFile(file: BinaryFileData): Promise<BinaryFileData> {
    if (file.dataURL.length <= CHUNK) return file;
    const picture = await openPicture(await (await fetch(file.dataURL)).blob());
    // Safari can't save WebP.
    const { blob } = await encodeUnder(picture, 'image/webp', 440_000, 1440).catch(() => encodeUnder(picture, 'image/jpeg', 440_000, 1440));
    return { ...file, mimeType: blob.type as BinaryFileData['mimeType'], dataURL: await getDataURL(blob) };
}

/** Checks a picture that another person sent. */
export function readFile(input: unknown): BinaryFileData | null {
    const { id, mimeType, dataURL } = (input ?? {}) as Record<string, unknown>;
    if (typeof id !== 'string' || typeof mimeType !== 'string' || typeof dataURL !== 'string') return null;
    if (!/^image\/[\w.+-]+$/.test(mimeType) || !/^data:image\/[\w.+-]+;base64,[\w+/=]+$/.test(dataURL)) return null;
    return { id, mimeType, dataURL, created: Date.now() } as BinaryFileData;
}

/** The pictures that are really on the board. */
export function usedFiles(elements: readonly ExcalidrawElement[], files: BinaryFiles): BinaryFileData[] {
    const ids = new Set(elements.map((element) => (element.type === 'image' && !element.isDeleted ? element.fileId : null)));
    return Object.values(files).filter(({ id }) => ids.has(id));
}

// The board before 2027 kept its own shapes on a sheet of 1600 by 1000.
const SHAPES: Record<string, string> = { pen: 'freedraw', marker: 'freedraw', line: 'line', arrow: 'arrow', box: 'rectangle', circle: 'ellipse' };

/** Turns the shapes of the old board into elements. They keep their ids, so that two people who open the same old board don't get everything twice. */
export function fromOldBoard(input: unknown): { elements: OrderedExcalidrawElement[]; files: BinaryFiles } {
    const files: BinaryFiles = {};
    if (!Array.isArray(input)) return { elements: [], files };
    const parts = input.flatMap((item): Record<string, unknown>[] => {
        const { id, type, colour, size = 8, points, x, y, width, height, text, data } = item ?? {};
        if (typeof id !== 'string') return [];
        const look = { id, strokeColor: colour, strokeWidth: size, roughness: 0, version: 1, versionNonce: 1 };
        if (type === 'text') return [{ ...look, type, x, y, text, fontSize: size, strokeWidth: 1, fontFamily: FONT_FAMILY.Helvetica }];
        if (type === 'image') {
            files[id] = { id, dataURL: data, mimeType: /^data:([^;]+)/.exec(data)?.[1], created: Date.now() } as BinaryFileData;
            return [{ id, type, x, y, width, height, fileId: id, status: 'saved' }];
        }
        if (!SHAPES[type] || !Array.isArray(points) || points.length < 2) return [];
        const spots = Array.from({ length: points.length / 2 }, (_, at) => [points[at * 2], points[at * 2 + 1]]);
        const [left, top] = [Math.min(...spots.map(([a]) => a)), Math.min(...spots.map(([, b]) => b))];
        const box = { width: Math.max(...spots.map(([a]) => a)) - left, height: Math.max(...spots.map(([, b]) => b)) - top };
        if (type === 'box' || type === 'circle') return [{ ...look, type: SHAPES[type], x: left, y: top, ...box }];
        const [[startX, startY]] = spots;
        const line = { ...look, type: SHAPES[type], x: startX, y: startY, ...box, points: spots.map(([a, b]) => [a - startX, b - startY]) };
        // A freehand line is about four times as thick as its number says.
        if (SHAPES[type] === 'freedraw') return [{ ...line, strokeWidth: (size * (type === 'marker' ? 3.5 : 1)) / 4.25, opacity: type === 'marker' ? 35 : 100, pressures: [], simulatePressure: false }];
        return [line];
    });
    try { return { elements: restoreElements(convertToExcalidrawElements(parts as unknown as Parameters<typeof convertToExcalidrawElements>[0], { regenerateIds: false }), null), files }; } catch { return { elements: [], files: {} }; }
}
