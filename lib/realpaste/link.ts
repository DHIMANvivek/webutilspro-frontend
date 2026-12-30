import type { Socket } from 'socket.io-client';
import { BACKEND_URL } from '@/lib/backend';
import { Device, readDevice, thisDevice } from './device';
import { Keys, makeKeys } from './secret';

/**
 * waiting: the code is on the screen, nobody has scanned it yet
 * joining: this device has scanned a code and looks for the other one
 * open:    the two can talk
 * lost:    they could talk, and one of them has gone quiet
 * nobody:  the code was scanned, but no device answers
 * busy:    somebody else has used this code already
 * ended:   one of the two has said goodbye
 */
export type LinkState = 'waiting' | 'joining' | 'open' | 'lost' | 'nobody' | 'busy' | 'ended';

export type Message = { t: string } & Record<string, unknown>;

interface Handlers {
    onState: (state: LinkState) => void;
    onMessage: (message: Message) => void;
    onChunk: (chunk: Uint8Array) => void;
    /** What was on its way may be gone and has to be sent again. */
    onBreak: () => void;
    /** Another device has found this one. Only asked while this one shows its code. */
    allow?: () => boolean;
}

/** Tells a browser its own address as seen from the internet, so that the two devices find a direct way. */
const FINDERS: RTCConfiguration = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }] };
const HELLO_EVERY = 1500;
const GIVE_UP_AFTER = 20_000;
const PING_EVERY = 3000;
const QUIET_AFTER = 10_000;
/** So long do we wait for a direct way before something is sent through the server. */
const DIRECT_WITHIN = 5000;
/** A direct way takes messages up to this size in every browser. */
const PIECE = 60_000;

const JSON_FRAME = 0;
const CHUNK_FRAME = 1;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function frame(type: number, body: Uint8Array) {
    const bytes = new Uint8Array(body.length + 1);
    bytes[0] = type;
    bytes.set(body, 1);
    return bytes;
}

/**
 * Connects two devices that know the same secret. They meet on our server, which passes on locked messages,
 * and then look for a direct way. If there is none, the locked messages keep going through the server.
 */
export class Link {
    state: LinkState;
    peer: Device | null = null;
    readonly pieceSize = PIECE;

    private socket: Socket | null = null;
    private keys: Keys | null = null;
    private other: string | null = null;
    private session = '';
    private began = 0;
    private pc: RTCPeerConnection | null = null;
    private channel: RTCDataChannel | null = null;
    private early: RTCIceCandidateInit[] = [];
    private heard = 0;
    private closed = false;
    private timers: ReturnType<typeof setInterval>[] = [];
    private hello: ReturnType<typeof setInterval> | null = null;
    private directBy = 0;
    // Locking takes a moment. These two keep everything in its order.
    private out: Promise<unknown> = Promise.resolve();
    private in: Promise<unknown> = Promise.resolve();

    constructor(readonly role: 'host' | 'guest', readonly secret: string, private me: string, private on: Handlers) {
        this.state = role === 'host' ? 'waiting' : 'joining';
        this.start();
    }

    get direct() { return this.channel?.readyState === 'open'; }

    private async start() {
        const [{ io }, keys] = await Promise.all([import('socket.io-client'), makeKeys(this.secret)]);
        if (this.closed) return;
        this.keys = keys;
        const socket = io(BACKEND_URL, { transports: ['websocket', 'polling'], reconnectionDelay: 500, reconnectionDelayMax: 3000, forceNew: true });
        this.socket = socket;
        socket.on('connect', () => {
            socket.emit('join-room', keys.room);
            if (this.role === 'guest' && this.state !== 'open') this.sayHello();
        });
        socket.on('drawing', (data: { from?: unknown; to?: unknown; box?: unknown }) => {
            const { from, to, box } = data ?? {};
            if (typeof from !== 'string' || from === this.me || (to && to !== this.me) || !(box instanceof ArrayBuffer) || box.byteLength < 28) return;
            this.in = this.in.then(async () => {
                const plain = await keys.unlock(box, from).catch(() => null);
                if (plain && !this.closed) this.receive(plain, from);
            }).catch(() => undefined);
        });
        this.timers.push(setInterval(() => this.beat(), PING_EVERY));
        window.addEventListener('pagehide', this.leave);
        document.addEventListener('visibilitychange', this.wake);
    }

    private set(state: LinkState) {
        if (this.closed || this.state === state) return;
        this.state = state;
        this.on.onState(state);
    }

    // ---- Finding each other ----

    private sayHello() {
        if (this.hello) clearInterval(this.hello);
        const since = Date.now();
        const call = () => {
            this.relay({ t: 'hello', who: thisDevice() });
            if (Date.now() - since > GIVE_UP_AFTER && this.state !== 'open') this.set('nobody');
        };
        call();
        this.hello = setInterval(call, HELLO_EVERY);
    }

    private stopHello() {
        if (this.hello) clearInterval(this.hello);
        this.hello = null;
    }

    /** The host starts, every time a guest says hello. */
    private async invite(from: string, who: Device) {
        if (this.state === 'open') this.on.onBreak();
        this.other = from;
        this.peer = who;
        this.began = Date.now();
        this.session = Math.random().toString(36).slice(2);
        const { session } = this;
        this.hangUp();
        const pc = this.newConnection();
        let sdp: string | null = null;
        if (pc) {
            this.use(pc.createDataChannel('realpaste'));
            await pc.setLocalDescription(await pc.createOffer());
            sdp = pc.localDescription?.sdp ?? null;
        }
        if (session === this.session) this.relay({ t: 'offer', session, who: thisDevice(), sdp });
    }

    private async accept(from: string, message: Message) {
        this.stopHello();
        this.other = from;
        this.peer = readDevice(message.who);
        this.session = String(message.session);
        this.hangUp();
        const pc = typeof message.sdp === 'string' ? this.newConnection() : null;
        let sdp: string | null = null;
        if (pc) {
            pc.ondatachannel = ({ channel }) => this.use(channel);
            await pc.setRemoteDescription({ type: 'offer', sdp: message.sdp as string });
            await pc.setLocalDescription(await pc.createAnswer());
            sdp = pc.localDescription?.sdp ?? null;
            this.addEarly();
        }
        this.relay({ t: 'answer', session: this.session, sdp });
        this.opened(Boolean(pc));
    }

    private opened(hopeful: boolean) {
        this.heard = Date.now();
        this.directBy = hopeful ? Date.now() + DIRECT_WITHIN : 0;
        this.state = 'joining';
        this.set('open');
    }

    private newConnection() {
        if (typeof RTCPeerConnection === 'undefined') return null;
        try {
            const pc = new RTCPeerConnection(FINDERS);
            const { session } = this;
            this.pc = pc;
            this.early = [];
            pc.onicecandidate = ({ candidate }) => { if (candidate && this.pc === pc) this.relay({ t: 'ice', session, candidate: candidate.toJSON() }); };
            pc.onconnectionstatechange = () => { if (this.pc === pc && pc.connectionState === 'failed') this.directBy = 0; };
            return pc;
        } catch { return null; }
    }

    private async addEarly() {
        const waiting = this.early;
        this.early = [];
        for (const candidate of waiting) await this.pc?.addIceCandidate(candidate).catch(() => undefined);
    }

    private use(channel: RTCDataChannel) {
        channel.binaryType = 'arraybuffer';
        channel.bufferedAmountLowThreshold = 256_000;
        let wasOpen = false;
        const opened = () => { wasOpen = true; this.on.onState(this.state); };
        channel.onopen = opened;
        channel.onmessage = ({ data }) => { if (data instanceof ArrayBuffer && this.channel === channel && this.other) this.receive(new Uint8Array(data), this.other); };
        channel.onclose = () => {
            if (this.channel !== channel) return;
            this.channel = null;
            if (wasOpen && this.state === 'open') { this.on.onBreak(); this.on.onState(this.state); }
        };
        this.channel = channel;
        if (channel.readyState === 'open') opened();
    }

    private hangUp() {
        const { pc, channel } = this;
        this.pc = null;
        this.channel = null;
        channel?.close();
        pc?.close();
    }

    // ---- Talking ----

    private receive(bytes: Uint8Array, from: string) {
        if (from === this.other) this.heard = Date.now();
        if (bytes[0] === CHUNK_FRAME) { if (from === this.other && this.state === 'open') this.on.onChunk(bytes.subarray(1)); return; }
        let message: Message;
        try { message = JSON.parse(decoder.decode(bytes.subarray(1))) as Message; } catch { return; }
        if (typeof message?.t !== 'string') return;

        if (message.t === 'hello') {
            if (this.role !== 'host') return;
            const known = this.other === from;
            // A code works for one device only. Whoever photographs the screen can't join later.
            if (!known && this.other) { this.relay({ t: 'busy' }, from); return; }
            if (!known && this.on.allow && !this.on.allow()) return;
            // The guest repeats itself until it has an answer. One answer is enough.
            if (known && Date.now() - this.began < 3000) return;
            this.invite(from, readDevice(message.who)).catch(() => undefined);
            return;
        }
        if (message.t === 'busy') { if (this.role === 'guest' && !this.other) { this.stopHello(); this.set('busy'); } return; }
        if (message.t === 'offer') {
            if (this.role === 'guest' && (!this.other || this.other === from)) this.accept(from, message).catch(() => undefined);
            return;
        }
        if (from !== this.other) return;
        if (message.t === 'answer') {
            if (this.role !== 'host' || message.session !== this.session) return;
            const hopeful = typeof message.sdp === 'string' && this.pc !== null;
            if (hopeful) this.pc!.setRemoteDescription({ type: 'answer', sdp: message.sdp as string }).then(() => this.addEarly()).catch(() => { this.directBy = 0; });
            this.opened(hopeful);
        } else if (message.t === 'ice') {
            if (message.session !== this.session || !this.pc || !message.candidate) return;
            this.early.push(message.candidate as RTCIceCandidateInit);
            if (this.pc.remoteDescription) this.addEarly();
        } else if (message.t === 'ping') {
            // This side has already given up, and the other one hasn't noticed. It has to say hello again.
            if (this.state === 'open') this.say({ t: 'pong' });
            else if (this.role === 'host') this.relay({ t: 'again' });
        } else if (message.t === 'again') { if (this.role === 'guest' && this.state === 'open') this.lose(); }
        else if (message.t === 'bye') { this.set('ended'); this.close(false); }
        else if (message.t !== 'pong' && this.state === 'open') this.on.onMessage(message);
    }

    /** Sends through the server, locked. */
    private relay(message: Message | Uint8Array, to = this.other) {
        const bytes = message instanceof Uint8Array ? message : frame(JSON_FRAME, encoder.encode(JSON.stringify(message)));
        this.out = this.out.then(async () => {
            const box = await this.keys?.lock(bytes, this.me);
            // While the line is down, old messages are of no use. Both sides start again when it is back.
            if (box && this.socket?.connected) this.socket.emit('drawing', { roomId: this.keys!.room, from: this.me, to: to ?? undefined, box });
        }).catch(() => undefined);
        return this.out;
    }

    say(message: Message) {
        const bytes = frame(JSON_FRAME, encoder.encode(JSON.stringify(message)));
        if (this.direct && bytes.length <= PIECE) { try { this.channel!.send(bytes); return; } catch { /* Closed this very moment. The server passes it on. */ } }
        this.relay(bytes);
    }

    /** Sends a piece of a file. Waits when the line is full. */
    async sendChunk(body: Uint8Array) {
        const bytes = frame(CHUNK_FRAME, body);
        const { channel } = this;
        if (channel?.readyState === 'open') {
            if (channel.bufferedAmount > 1_000_000) {
                await new Promise<void>((resolve) => {
                    const done = () => { channel.removeEventListener('bufferedamountlow', done); channel.removeEventListener('close', done); resolve(); };
                    channel.addEventListener('bufferedamountlow', done);
                    channel.addEventListener('close', done);
                });
            }
            if (channel.readyState === 'open') channel.send(bytes);
        } else await this.relay(bytes);
    }

    /** Resolves when it is clear whether there is a direct way. */
    async settled() {
        while (!this.closed && this.state === 'open' && !this.direct && Date.now() < this.directBy) await new Promise((resolve) => { setTimeout(resolve, 80); });
        return this.state === 'open';
    }

    // ---- Staying in touch ----

    private beat() {
        if (this.state !== 'open') return;
        if (Date.now() - this.heard > QUIET_AFTER) this.lose();
        else this.say({ t: 'ping' });
    }

    private lose() {
        this.hangUp();
        this.on.onBreak();
        this.set('lost');
        if (this.role === 'guest') this.sayHello();
    }

    /** A phone cuts the line when its screen goes dark. When it is back, we ask at once instead of waiting. */
    private wake = () => {
        if (document.visibilityState !== 'visible' || this.closed) return;
        this.socket?.connect();
        if (this.state !== 'open') return;
        const asked = Date.now();
        this.say({ t: 'ping' });
        setTimeout(() => { if (!this.closed && this.state === 'open' && this.heard < asked) this.lose(); }, 2500);
    };

    /** No goodbye here, because a reload looks the same. The other side notices when nobody comes back. */
    private leave = (event: PageTransitionEvent) => { if (!event.persisted) this.close(false); };

    retry() {
        if (this.closed || this.role !== 'guest') return;
        this.set('joining');
        this.socket?.connect();
        this.sayHello();
    }

    close(goodbye = true) {
        if (this.closed) return;
        if (goodbye && this.other) this.say({ t: 'bye' });
        this.closed = true;
        this.stopHello();
        this.timers.forEach(clearInterval);
        window.removeEventListener('pagehide', this.leave);
        document.removeEventListener('visibilitychange', this.wake);
        const { socket, pc } = this;
        // The goodbye needs a moment to get out.
        setTimeout(() => { socket?.disconnect(); pc?.close(); }, goodbye ? 400 : 0);
    }
}
