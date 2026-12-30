// The code on the screen holds one random secret. Both devices make the same two things from it:
// the name of their meeting room on our server, and the key that locks everything they say there.
// The server only ever sees the room. It can't get back from there to the secret or the key.

const SECRET = /^[\w-]{22}$/;
const text = new TextEncoder();

export const isSecret = (value: unknown): value is string => typeof value === 'string' && SECRET.test(value);

export function newSecret() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Reads the secret from a scanned code or an address. */
export function readSecret(address: string) {
    const found = /\/tools\/realpaste\/?#([\w-]{22})$/.exec(address.trim());
    return found ? found[1] : null;
}

export interface Keys {
    room: string;
    lock: (plain: Uint8Array, from: string) => Promise<ArrayBuffer>;
    /** Fails when somebody without the key made or changed the message. */
    unlock: (box: ArrayBuffer, from: string) => Promise<Uint8Array>;
}

export async function makeKeys(secret: string): Promise<Keys> {
    const source = await crypto.subtle.importKey('raw', text.encode(secret), 'HKDF', false, ['deriveBits', 'deriveKey']);
    const recipe = (use: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: text.encode('webutilspro realpaste 1'), info: text.encode(use) });
    const room = new Uint8Array(await crypto.subtle.deriveBits(recipe('room'), source, 128));
    const key = await crypto.subtle.deriveKey(recipe('key'), source, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);

    return {
        room: `rp-${Array.from(room, (byte) => byte.toString(16).padStart(2, '0')).join('')}`,
        async lock(plain, from) {
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const locked = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: text.encode(from) }, key, plain as BufferSource));
            const box = new Uint8Array(12 + locked.length);
            box.set(iv);
            box.set(locked, 12);
            return box.buffer;
        },
        async unlock(box, from) {
            return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(box, 0, 12), additionalData: text.encode(from) }, key, new Uint8Array(box, 12)));
        },
    };
}
