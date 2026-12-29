export const HASHES = ['SHA-256', 'SHA-512', 'SHA-1', 'MD5'] as const;
export type HashName = (typeof HASHES)[number];

const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

const SHIFTS = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
const CONSTANTS = Int32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) | 0);

/** Browsers have no MD5 of their own any more, so here it is (RFC 1321). */
export function md5(bytes: Uint8Array): string {
    const length = bytes.length;
    const total = Math.ceil((length + 9) / 64) * 64;
    // Only the last blocks need padding. Everything before is read straight from the input.
    const whole = Math.floor(length / 64) * 64;
    const tail = new Uint8Array(total - whole);
    tail.set(bytes.subarray(whole));
    tail[length - whole] = 0x80;
    const tailView = new DataView(tail.buffer);
    tailView.setUint32(tail.length - 8, (length * 8) >>> 0, true);
    tailView.setUint32(tail.length - 4, Math.floor(length / 2 ** 29), true);
    const inputView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    let a0 = 0x67452301, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476;
    const words = new Int32Array(16);
    for (let at = 0; at < total; at += 64) {
        const view = at < whole ? inputView : tailView;
        const offset = at < whole ? at : at - whole;
        for (let i = 0; i < 16; i++) words[i] = view.getInt32(offset + i * 4, true);
        let a = a0, b = b0, c = c0, d = d0;
        for (let i = 0; i < 64; i++) {
            const round = i >> 4;
            let mix: number, word: number;
            if (round === 0) { mix = (b & c) | (~b & d); word = i; }
            else if (round === 1) { mix = (d & b) | (~d & c); word = (5 * i + 1) & 15; }
            else if (round === 2) { mix = b ^ c ^ d; word = (3 * i + 5) & 15; }
            else { mix = c ^ (b | ~d); word = (7 * i) & 15; }
            const sum = (mix + a + CONSTANTS[i] + words[word]) | 0;
            const shift = SHIFTS[round * 4 + (i & 3)];
            a = d; d = c; c = b;
            b = (b + ((sum << shift) | (sum >>> (32 - shift)))) | 0;
        }
        a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + d) | 0;
    }
    const out = new DataView(new ArrayBuffer(16));
    [a0, b0, c0, d0].forEach((word, i) => out.setInt32(i * 4, word, true));
    return hex(new Uint8Array(out.buffer));
}

export async function hashAll(bytes: Uint8Array<ArrayBuffer>): Promise<Record<HashName, string>> {
    const [sha256, sha512, sha1] = await Promise.all((['SHA-256', 'SHA-512', 'SHA-1'] as const).map(async (name) => hex(new Uint8Array(await crypto.subtle.digest(name, bytes)))));
    return { 'SHA-256': sha256, 'SHA-512': sha512, 'SHA-1': sha1, MD5: md5(bytes) };
}
