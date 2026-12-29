export function bytesToBase64(bytes: Uint8Array) {
    let binary = '';
    // Long lists of arguments crash some browsers, so build the string in slices.
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + 0x8000)));
    return btoa(binary);
}

/** Accepts plain, URL-safe and unpadded Base64, line breaks and data: links. */
export function base64ToBytes(text: string): Uint8Array<ArrayBuffer> {
    const body = text.trim().replace(/^data:[^,]*,/, '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
    const wrong = body.match(/[^A-Za-z0-9+/]/);
    if (wrong) throw new Error(`"${wrong[0]}" can't be part of Base64. It only uses letters, numbers, +, / and = at the end.`);
    if (body.length % 4 === 1) throw new Error('This Base64 is cut off. At least one character is missing.');
    const binary = atob(body);
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export const toUrlSafe = (base64: string) => base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** The text, or null when the bytes aren't text. */
export function bytesToText(bytes: Uint8Array): string | null {
    try {
        const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        return /[\x00-\x08\x0e-\x1f]/.test(text) ? null : text;
    } catch {
        return null;
    }
}

const SIGNATURES: [number[], string, string][] = [
    [[0x89, 0x50, 0x4e, 0x47], 'image/png', 'png'],
    [[0xff, 0xd8, 0xff], 'image/jpeg', 'jpg'],
    [[0x47, 0x49, 0x46, 0x38], 'image/gif', 'gif'],
    [[0x25, 0x50, 0x44, 0x46], 'application/pdf', 'pdf'],
    [[0x50, 0x4b, 0x03, 0x04], 'application/zip', 'zip'],
    [[0x1f, 0x8b], 'application/gzip', 'gz'],
    [[0x00, 0x00, 0x01, 0x00], 'image/x-icon', 'ico'],
    [[0x77, 0x4f, 0x46, 0x32], 'font/woff2', 'woff2'],
];

/** Recognises a file by its first bytes. */
export function sniff(bytes: Uint8Array): { type: string; extension: string } | null {
    const ascii = (from: number, to: number) => String.fromCharCode(...Array.from(bytes.subarray(from, to)));
    if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { type: 'image/webp', extension: 'webp' };
    if (ascii(4, 8) === 'ftyp' && ascii(8, 12).startsWith('avif')) return { type: 'image/avif', extension: 'avif' };
    const found = SIGNATURES.find(([start]) => start.every((byte, i) => bytes[i] === byte));
    return found ? { type: found[1], extension: found[2] } : null;
}
