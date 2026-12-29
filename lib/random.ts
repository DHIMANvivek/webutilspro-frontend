/** A fair random whole number below `max`. Taking the remainder alone would favour small numbers. */
export function randomBelow(max: number) {
    const limit = Math.floor(0x1_0000_0000 / max) * max;
    const box = new Uint32Array(1);
    do crypto.getRandomValues(box); while (box[0] >= limit);
    return box[0] % max;
}

export function shuffle<T>(items: T[]): T[] {
    const list = [...items];
    for (let i = list.length - 1; i > 0; i--) {
        const j = randomBelow(i + 1);
        [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
}

const toHexText = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
const dashed = (hex: string) => hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');

export function uuidV4() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    return dashed(toHexText(bytes));
}

let lastTime = 0;
let sequence = 0;

/** Starts with the time in milliseconds, so IDs sort in the order they were made (RFC 9562). */
export function uuidV7(now = Date.now()) {
    if (now > lastTime) { lastTime = now; sequence = randomBelow(0x400); }
    // Within one millisecond a counter keeps the order. When it runs out, borrow the next millisecond.
    else if (++sequence > 0xfff) { lastTime++; sequence = 0; }
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    for (let i = 0; i < 6; i++) bytes[i] = Math.floor(lastTime / 2 ** (8 * (5 - i))) % 256;
    bytes[6] = 0x70 | (sequence >> 8);
    bytes[7] = sequence & 0xff;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    return dashed(toHexText(bytes));
}

export interface UuidInfo {
    version: string;
    made: Date | null;
}

/** Reads the version and, where it is stored, the time an ID was made. */
export function readUuid(text: string): UuidInfo | null {
    const hex = text.trim().replace(/^urn:uuid:/i, '').replace(/[{}-]/g, '').toLowerCase();
    if (!/^[0-9a-f]{32}$/.test(hex)) return null;
    if (/^0+$/.test(hex)) return { version: 'the empty ID (all zeros)', made: null };
    if (/^f+$/.test(hex)) return { version: 'the maximum ID (all f)', made: null };
    if (!/[89ab]/.test(hex[16])) return { version: 'an ID in an older or private format', made: null };
    const version = parseInt(hex[12], 16);
    const about: Record<number, string> = { 1: 'made from the time and a network address', 3: 'made from a name with MD5', 4: 'random', 5: 'made from a name with SHA-1', 6: 'made from the time, sortable', 7: 'made from the time, sortable', 8: 'in a private format' };
    if (!about[version]) return { version: 'not a known version', made: null };
    let made: Date | null = null;
    if (version === 7) made = new Date(parseInt(hex.slice(0, 12), 16));
    if (version === 1 || version === 6) {
        const ticks = BigInt(`0x${version === 1 ? hex.slice(13, 16) + hex.slice(8, 12) + hex.slice(0, 8) : hex.slice(0, 12) + hex.slice(13, 16)}`);
        // Version 1 and 6 count steps of 100 nanoseconds since 15 October 1582.
        made = new Date(Number(ticks / BigInt(10_000)) - 12_219_292_800_000);
    }
    return { version: `version ${version}, ${about[version]}`, made };
}
