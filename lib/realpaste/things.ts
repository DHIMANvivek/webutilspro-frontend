import { cutOut } from './cutter';
import type { Link, Message } from './link';
import { readWords } from './reader';

/** What should happen to a thing when it arrives. */
export type Want = 'object' | 'text' | 'photo' | 'file' | 'words';

export interface Picture {
    blob: Blob;
    url: string;
    width: number;
    height: number;
}

export interface Thing {
    id: string;
    mine: boolean;
    want: Want;
    name: string;
    type: string;
    size: number;
    /** Tiny preview, so that something lands on the other screen at once. */
    thumb?: string;
    /** Width divided by height, for pictures. */
    shape?: number;
    state: 'waiting' | 'moving' | 'working' | 'ready' | 'failed';
    /** From 0 to 1. */
    progress: number;
    file?: Blob;
    /** The photo as it was taken. */
    photo?: Picture;
    /** The object without its background. */
    cut?: Picture;
    text?: string;
    problem?: string;
}

const WANTS: Want[] = ['object', 'text', 'photo', 'file', 'words'];
/** The largest file on a direct way. It has to fit into the memory of a phone. */
export const MAX_DIRECT = 300_000_000;
/** The largest file that our server passes on. */
export const MAX_RELAY = 25_000_000;
const MAX_WORDS = 200_000;
/** So much may be on its way without an answer from the other side. */
const WINDOW_DIRECT = 6_000_000;
const WINDOW_RELAY = 600_000;
const ANSWER_EVERY = 200_000;

const PICTURE = /^image\/(png|jpeg|webp|gif|avif|bmp)$/;
export const isPicture = (type: string) => PICTURE.test(type);

export async function measure(blob: Blob): Promise<Picture> {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.src = url;
    await image.decode();
    return { blob, url, width: image.naturalWidth, height: image.naturalHeight };
}

async function makeThumb(blob: Blob) {
    const picture = await createImageBitmap(blob);
    const scale = Math.min(1, 96 / Math.max(picture.width, picture.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const shape = picture.width / picture.height;
    picture.close();
    return { thumb: canvas.toDataURL('image/jpeg', 0.6), shape };
}

interface Incoming {
    thing: Thing;
    pieces: BlobPart[];
    got: number;
    answered: number;
}

/** Everything that lies on the mat, and the way things take from one device to the other. */
export class Things {
    list: Thing[] = [];
    language = 'eng';

    private sending = false;
    /** Rises with every break. A transfer that belongs to an older line stops. */
    private round = 0;
    private numbers = new Map<string, number>();
    private incoming = new Map<number, Incoming>();
    private confirmed = new Map<string, number>();
    private nudge: (() => void) | null = null;

    constructor(private link: () => Link | null, private changed: () => void) {}

    private update(id: string, part: Partial<Thing>) {
        this.list = this.list.map((thing) => (thing.id === id ? { ...thing, ...part } : thing));
        this.changed();
    }
    private find(id: string) { return this.list.find((thing) => thing.id === id); }

    // ---- Sending ----

    async send(file: Blob, want: Want, name: string) {
        const id = crypto.randomUUID();
        const type = file.type || 'application/octet-stream';
        const kind: Want = (want === 'photo' || want === 'object' || want === 'text') && !isPicture(type) ? 'file' : want;
        const preview = isPicture(type) ? await makeThumb(file).catch(() => ({})) : {};
        this.list = [{ id, mine: true, want: kind, name, type, size: file.size, state: 'waiting', progress: 0, file, ...preview }, ...this.list];
        this.changed();
        this.work();
    }

    sendWords(text: string) {
        const words = text.slice(0, MAX_WORDS);
        if (words.trim()) this.send(new Blob([words], { type: 'text/plain' }), 'words', 'Text');
    }

    /** Sends what is waiting, one thing after the other, the oldest first. */
    async work() {
        if (this.sending) return;
        this.sending = true;
        try {
            for (;;) {
                const link = this.link();
                const thing = [...this.list].reverse().find(({ mine, state }) => mine && state === 'waiting');
                if (!thing || !link || !(await link.settled())) break;
                await this.push(link, thing);
            }
        } finally { this.sending = false; }
    }

    private async push(link: Link, thing: Thing) {
        const file = thing.file!;
        const limit = link.direct ? MAX_DIRECT : MAX_RELAY;
        if (file.size > limit) {
            this.update(thing.id, { state: 'failed', problem: link.direct ? 'Files over 300 MB are too big for this.' : 'This network blocks the direct way, and only files up to 25 MB can go through our server. Put both devices on the same Wi-Fi.' });
            return;
        }
        const { round } = this;
        const number = crypto.getRandomValues(new Uint32Array(1))[0];
        this.numbers.set(thing.id, number);
        this.confirmed.set(thing.id, 0);
        this.update(thing.id, { state: 'moving', progress: 0 });
        link.say({ t: 'item', id: thing.id, number, want: thing.want, name: thing.name, type: thing.type, size: file.size, thumb: thing.thumb, shape: thing.shape });

        const gone = () => round !== this.round || this.find(thing.id)?.state !== 'moving';
        const step = link.pieceSize - 4;
        try {
            for (let at = 0; at < file.size; at += step) {
                while (!gone() && at - (this.confirmed.get(thing.id) ?? 0) > (link.direct ? WINDOW_DIRECT : WINDOW_RELAY)) {
                    await new Promise<void>((resolve) => { this.nudge = resolve; setTimeout(resolve, 1000); });
                }
                if (gone()) return;
                const data = new Uint8Array(await file.slice(at, at + step).arrayBuffer());
                const piece = new Uint8Array(4 + data.length);
                new DataView(piece.buffer).setUint32(0, number);
                piece.set(data, 4);
                await link.sendChunk(piece);
            }
        } catch {
            // The line broke in the middle, or the file was changed on the disk. Only the second one is final.
            if (!gone()) this.update(thing.id, { state: 'failed', problem: 'The file could not be read.' });
            return;
        }
        // The next one may start while the last pieces are still on their way.
    }

    /** The line is gone. What hadn't fully arrived waits for the next one. */
    broken() {
        this.round += 1;
        this.incoming.forEach(({ thing }) => this.update(thing.id, { state: 'waiting', progress: 0 }));
        this.incoming.clear();
        this.list = this.list.map((thing) => (thing.mine && thing.state === 'moving' ? { ...thing, state: 'waiting', progress: 0 } : thing));
        this.nudge?.();
        this.changed();
    }

    // ---- Receiving ----

    message(message: Message) {
        if (message.t === 'item') this.announce(message);
        else if (message.t === 'got') {
            const id = String(message.id);
            const thing = this.find(id);
            if (!thing?.mine || message.number !== this.numbers.get(id)) return;
            const bytes = Math.min(thing.size, Number(message.bytes) || 0);
            this.confirmed.set(id, bytes);
            this.nudge?.();
            if (bytes >= thing.size) this.update(id, { state: 'ready', progress: 1 });
            else if (thing.state === 'moving') this.update(id, { progress: bytes / thing.size });
        } else if (message.t === 'refused') {
            const thing = this.find(String(message.id));
            if (thing?.mine) this.update(thing.id, { state: 'failed', problem: 'The other device took it off its mat.' });
        }
    }

    private announce(message: Message) {
        const id = String(message.id).slice(0, 60);
        const size = Number(message.size);
        const number = Number(message.number);
        if (!Number.isInteger(size) || size < 0 || size > MAX_DIRECT || !Number.isInteger(number) || this.find(id)?.mine) return;
        const type = typeof message.type === 'string' ? message.type.slice(0, 100).toLowerCase() : '';
        const want = WANTS.includes(message.want as Want) ? message.want as Want : 'file';
        const thumb = typeof message.thumb === 'string' && message.thumb.length < 40_000 && message.thumb.startsWith('data:image/jpeg;base64,') ? message.thumb : undefined;
        const shape = Number(message.shape);
        const name = (typeof message.name === 'string' ? message.name : '').replace(/[\\/\u0000-\u001f]/g, '_').slice(0, 150) || 'file';
        const thing: Thing = {
            id, mine: false, name, type, size, thumb, progress: 0, state: 'moving',
            want: want === 'words' ? (size <= MAX_WORDS * 4 ? 'words' : 'file') : isPicture(type) ? want : 'file',
            shape: shape > 0.05 && shape < 20 ? shape : undefined,
        };
        this.list = this.find(id) ? this.list.map((old) => (old.id === id ? thing : old)) : [thing, ...this.list];
        this.incoming.set(number, { thing, pieces: [], got: 0, answered: 0 });
        this.changed();
        if (size === 0) this.arrived(number);
    }

    chunk(bytes: Uint8Array) {
        if (bytes.length < 5) return;
        const number = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0);
        const box = this.incoming.get(number);
        if (!box) return;
        const { thing } = box;
        if (!this.find(thing.id)) { this.incoming.delete(number); this.link()?.say({ t: 'refused', id: thing.id }); return; }
        const data = bytes.slice(4);
        if (box.got + data.length > thing.size) { this.incoming.delete(number); this.update(thing.id, { state: 'failed', problem: 'The file arrived damaged.' }); return; }
        box.pieces.push(data);
        box.got += data.length;
        // Many small pieces are heavy. A browser may keep one large one on the disk.
        if (box.pieces.length > 200) box.pieces = [new Blob(box.pieces)];
        if (box.got === thing.size) { this.arrived(number); return; }
        if (box.got - box.answered < ANSWER_EVERY) return;
        box.answered = box.got;
        this.link()?.say({ t: 'got', id: thing.id, number, bytes: box.got });
        this.update(thing.id, { progress: box.got / thing.size });
    }

    private async arrived(number: number) {
        const { thing, pieces, got } = this.incoming.get(number)!;
        this.incoming.delete(number);
        this.link()?.say({ t: 'got', id: thing.id, number, bytes: got });
        const file = new Blob(pieces, { type: thing.type });
        this.update(thing.id, { file, progress: 1, state: thing.want === 'file' ? 'ready' : 'working' });
        if (thing.want === 'file') return;
        if (thing.want === 'words') { this.update(thing.id, { text: await file.text(), state: 'ready' }); return; }
        try {
            const photo = await measure(file);
            this.update(thing.id, { photo, shape: photo.width / photo.height });
        } catch { this.update(thing.id, { want: 'file', state: 'ready' }); return; }
        if (thing.want === 'object') await this.cut(thing.id);
        else if (thing.want === 'text') await this.read(thing.id);
        else this.update(thing.id, { state: 'ready' });
    }

    /** Takes the background away. */
    async cut(id: string) {
        const photo = this.find(id)?.photo;
        if (!photo) return;
        this.update(id, { want: 'object', state: 'working', problem: undefined });
        try {
            const blob = await cutOut(photo.blob);
            this.update(id, blob ? { cut: await measure(blob), state: 'ready' } : { want: 'photo', state: 'ready', problem: 'No clear object in this photo, so here is the whole picture.' });
        } catch {
            this.update(id, { want: 'photo', state: 'ready', problem: 'The scissors could not be loaded, so here is the whole picture.' });
        }
    }

    /** Reads the words in a photo. */
    async read(id: string) {
        const photo = this.find(id)?.photo;
        if (!photo) return;
        this.update(id, { want: 'text', state: 'working', progress: 0, problem: undefined });
        try {
            const text = await readWords(photo.blob, this.language, (progress) => this.update(id, { progress }));
            this.update(id, { text, state: 'ready', problem: text ? undefined : 'No words found. Hold the phone straight above the paper, close enough to read it yourself.' });
        } catch {
            this.update(id, { want: 'photo', state: 'ready', problem: 'The reading glasses could not be loaded, so here is the photo.' });
        }
    }

    edit(id: string, text: string) { this.update(id, { text }); }
    show(id: string, want: Want) { this.update(id, { want }); }

    remove(id: string) {
        const thing = this.find(id);
        for (const picture of [thing?.photo, thing?.cut]) if (picture) URL.revokeObjectURL(picture.url);
        this.list = this.list.filter((other) => other.id !== id);
        this.nudge?.();
        this.changed();
    }
}
