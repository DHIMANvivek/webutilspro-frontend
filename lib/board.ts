// The shared drawing board. Everything is kept as shapes on a sheet of fixed size, so it looks the same on every screen.

export const BOARD = { width: 1600, height: 1000 };
export type Shape = 'pen' | 'marker' | 'line' | 'arrow' | 'box' | 'circle';

export interface Stroke { id: string; by: string; type: Shape; colour: string; size: number; points: number[] }
export interface Words { id: string; by: string; type: 'text'; colour: string; size: number; x: number; y: number; text: string }
export interface Photo { id: string; by: string; type: 'image'; x: number; y: number; width: number; height: number; data: string }
export type Item = Stroke | Words | Photo;

const SHAPES = new Set(['pen', 'marker', 'line', 'arrow', 'box', 'circle']);
const number = (value: unknown, min: number, max: number) => (typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : null);

/** Checks something another person sent. Returns null when it isn't a drawing. */
export function readItem(input: unknown): Item | null {
    if (typeof input !== 'object' || input === null) return null;
    const { id, by, type, colour, size, points, x, y, width, height, text, data } = input as Record<string, unknown>;
    if (typeof id !== 'string' || typeof by !== 'string' || id.length > 60 || by.length > 60) return null;
    const ink = typeof colour === 'string' && /^#[0-9a-f]{6}$/i.test(colour) ? colour : '#11201c';
    const thick = number(size, 1, 200) ?? 6;
    if (SHAPES.has(type as string)) {
        if (!Array.isArray(points) || points.length > 40_000 || points.length % 2 || points.some((point) => number(point, -5000, 5000) === null)) return null;
        return { id, by, type: type as Shape, colour: ink, size: thick, points };
    }
    const [left, top] = [number(x, -5000, 5000), number(y, -5000, 5000)];
    if (left === null || top === null) return null;
    if (type === 'text' && typeof text === 'string') return { id, by, type, colour: ink, size: thick, x: left, y: top, text: text.slice(0, 500) };
    const [wide, tall] = [number(width, 1, 5000), number(height, 1, 5000)];
    if (type === 'image' && wide && tall && typeof data === 'string' && /^data:image\/(?:png|jpeg|webp);base64,[\w+/=]+$/.test(data)) return { id, by, type, x: left, y: top, width: wide, height: tall, data };
    return null;
}

const FONT = '"Recursive", system-ui, sans-serif';
const photos = new Map<string, HTMLImageElement>();

function trace(pen: CanvasRenderingContext2D, points: number[]) {
    pen.beginPath();
    pen.moveTo(points[0], points[1]);
    if (points.length === 2) pen.lineTo(points[0], points[1]);
    // Curves through the middle of each pair of points hide the corners.
    for (let at = 2; at < points.length - 2; at += 2) pen.quadraticCurveTo(points[at], points[at + 1], (points[at] + points[at + 2]) / 2, (points[at + 1] + points[at + 3]) / 2);
    if (points.length > 2) pen.lineTo(points[points.length - 2], points[points.length - 1]);
    pen.stroke();
}

export function drawItem(pen: CanvasRenderingContext2D, item: Item, redraw: () => void) {
    if (item.type === 'image') {
        let picture = photos.get(item.id);
        if (!picture) {
            picture = new Image();
            picture.onload = redraw;
            picture.src = item.data;
            photos.set(item.id, picture);
        }
        if (picture.complete && picture.naturalWidth) pen.drawImage(picture, item.x, item.y, item.width, item.height);
        return;
    }
    pen.strokeStyle = pen.fillStyle = item.colour;
    if (item.type === 'text') {
        pen.font = `600 ${item.size}px ${FONT}`;
        pen.textBaseline = 'top';
        pen.fillText(item.text, item.x, item.y);
        return;
    }
    const { points, size, type } = item;
    if (points.length < 2) return;
    pen.lineCap = pen.lineJoin = 'round';
    pen.lineWidth = type === 'marker' ? size * 3.5 : size;
    pen.globalAlpha = type === 'marker' ? 0.35 : 1;
    const [x0, y0] = points;
    const [x1, y1] = points.slice(-2);
    if (type === 'pen' || type === 'marker') trace(pen, points);
    else {
        pen.beginPath();
        if (type === 'box') pen.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
        else if (type === 'circle') pen.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, 0, 0, Math.PI * 2);
        else {
            pen.moveTo(x0, y0);
            pen.lineTo(x1, y1);
            if (type === 'arrow') {
                const angle = Math.atan2(y1 - y0, x1 - x0);
                const head = Math.min(18 + size * 2.5, Math.hypot(x1 - x0, y1 - y0));
                for (const turn of [-0.5, 0.5]) { pen.moveTo(x1, y1); pen.lineTo(x1 - head * Math.cos(angle + turn), y1 - head * Math.sin(angle + turn)); }
            }
        }
        pen.stroke();
    }
    pen.globalAlpha = 1;
}

const toSegment = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
    const length = (bx - ax) ** 2 + (by - ay) ** 2;
    const along = length ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length)) : 0;
    return Math.hypot(x - ax - along * (bx - ax), y - ay - along * (by - ay));
};

/** True when the eraser at this point touches the item. */
export function touches(item: Item, x: number, y: number, reach = 14) {
    if (item.type === 'image') return x >= item.x && x <= item.x + item.width && y >= item.y && y <= item.y + item.height;
    if (item.type === 'text') return x >= item.x - 6 && x <= item.x + item.text.length * item.size * 0.62 && y >= item.y - 6 && y <= item.y + item.size * 1.2;
    const { points, size, type } = item;
    const limit = reach + (type === 'marker' ? size * 1.75 : size / 2);
    const [x0, y0] = points;
    const [x1, y1] = points.slice(-2);
    const path = type === 'box' ? [x0, y0, x1, y0, x1, y1, x0, y1, x0, y0]
        : type === 'circle' ? Array.from({ length: 33 }, (_, step) => (step / 32) * Math.PI * 2).flatMap((angle) => [(x0 + x1) / 2 + (Math.abs(x1 - x0) / 2) * Math.cos(angle), (y0 + y1) / 2 + (Math.abs(y1 - y0) / 2) * Math.sin(angle)])
        : points;
    if (path.length === 2) return Math.hypot(x - path[0], y - path[1]) <= limit;
    for (let at = 0; at < path.length - 2; at += 2) if (toSegment(x, y, path[at], path[at + 1], path[at + 2], path[at + 3]) <= limit) return true;
    return false;
}
