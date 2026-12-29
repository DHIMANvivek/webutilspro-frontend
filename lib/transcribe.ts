// Turns recordings into text with timings, in pieces of up to half a minute.

export interface Segment { start: number; end: number; text: string }

export const RATE = 16_000;
export const MODELS = {
    base: { id: 'onnx-community/whisper-base', size: 80 },
    small: { id: 'onnx-community/whisper-small', size: 250 },
} as const;

/** Language of the browser's speech service, language of the Whisper model, name. */
export const SPOKEN: [string, string, string][] = [
    ['en-US', 'en', 'English (US)'], ['en-GB', 'en', 'English (UK)'], ['en-IN', 'en', 'English (India)'], ['en-AU', 'en', 'English (Australia)'],
    ['ar-EG', 'ar', 'Arabic'], ['bn-IN', 'bn', 'Bengali'], ['bg-BG', 'bg', 'Bulgarian'], ['cmn-Hans-CN', 'zh', 'Chinese (Mandarin)'], ['hr-HR', 'hr', 'Croatian'], ['cs-CZ', 'cs', 'Czech'], ['da-DK', 'da', 'Danish'], ['nl-NL', 'nl', 'Dutch'], ['fi-FI', 'fi', 'Finnish'], ['fr-FR', 'fr', 'French'], ['de-DE', 'de', 'German'], ['el-GR', 'el', 'Greek'], ['he-IL', 'he', 'Hebrew'], ['hi-IN', 'hi', 'Hindi'], ['hu-HU', 'hu', 'Hungarian'], ['id-ID', 'id', 'Indonesian'], ['it-IT', 'it', 'Italian'], ['ja-JP', 'ja', 'Japanese'], ['ko-KR', 'ko', 'Korean'], ['mr-IN', 'mr', 'Marathi'], ['nb-NO', 'no', 'Norwegian'], ['pl-PL', 'pl', 'Polish'], ['pt-BR', 'pt', 'Portuguese (Brazil)'], ['pt-PT', 'pt', 'Portuguese (Portugal)'], ['ro-RO', 'ro', 'Romanian'], ['ru-RU', 'ru', 'Russian'], ['es-ES', 'es', 'Spanish (Spain)'], ['es-MX', 'es', 'Spanish (Mexico)'], ['sv-SE', 'sv', 'Swedish'], ['ta-IN', 'ta', 'Tamil'], ['te-IN', 'te', 'Telugu'], ['th-TH', 'th', 'Thai'], ['tr-TR', 'tr', 'Turkish'], ['uk-UA', 'uk', 'Ukrainian'], ['ur-PK', 'ur', 'Urdu'], ['vi-VN', 'vi', 'Vietnamese'],
];

/** Reads the sound of an audio or video file as one channel at the speed the model expects. */
export async function readSound(file: Blob): Promise<Float32Array> {
    const context = new OfflineAudioContext(1, 1, RATE);
    const sound = await context.decodeAudioData(await file.arrayBuffer());
    const mono = sound.getChannelData(0);
    if (sound.numberOfChannels > 1) {
        const other = sound.getChannelData(1);
        for (let index = 0; index < mono.length; index += 1) mono[index] = (mono[index] + other[index]) / 2;
    }
    return mono;
}

const loudness = (sound: Float32Array, from: number, to: number) => {
    let sum = 0;
    for (let index = from; index < to; index += 1) sum += sound[index] * sound[index];
    return Math.sqrt(sum / Math.max(1, to - from));
};

/** Cuts a recording into pieces of at most 29 seconds, each at the quietest moment, so that no word is cut in half. */
export function cut(sound: Float32Array): [number, number][] {
    const [longest, shortest, frame] = [29 * RATE, 19 * RATE, Math.round(0.2 * RATE)];
    const pieces: [number, number][] = [];
    for (let from = 0; from < sound.length;) {
        let to = Math.min(sound.length, from + longest);
        if (to < sound.length) {
            let quietest = Infinity;
            for (let start = from + shortest; start + frame <= from + longest; start += frame / 2) {
                const level = loudness(sound, start, start + frame);
                if (level < quietest) { quietest = level; to = start + frame / 2; }
            }
        }
        pieces.push([from, to]);
        from = to;
    }
    return pieces;
}

interface Job {
    sound: Float32Array;
    model: keyof typeof MODELS;
    language: string;
    signal: AbortSignal;
    /** Part of the model that has been downloaded, from 0 to 1. */
    onLoad: (part: number) => void;
    onPart: (segments: Segment[], secondsDone: number) => void;
}

let worker: Worker | undefined;
let loaded: string | undefined;

const ask = (message: object, transfer: Transferable[], signal: AbortSignal, onLoad?: Job['onLoad']) => new Promise<{ start: number; end: number | null; text: string }[]>((resolve, reject) => {
    const stop = () => { worker?.terminate(); worker = loaded = undefined; reject(new DOMException('Stopped', 'AbortError')); };
    if (signal.aborted) return stop();
    signal.addEventListener('abort', stop, { once: true });
    const finish = () => signal.removeEventListener('abort', stop);
    worker!.onmessage = ({ data }) => {
        if (data.total) onLoad?.(data.loaded / data.total);
        else { finish(); if (data.problem) reject(new Error(data.problem)); else resolve(data.parts ?? []); }
    };
    worker!.onerror = (event) => { finish(); reject(new Error(event.message)); };
    worker!.postMessage(message, transfer);
});

interface Heard { start: number; end: number | null; text: string }

/** Goes through the recording window by window. `hear` turns one window into sentences. */
export async function listen(sound: Float32Array, hear: (audio: Float32Array) => Promise<Heard[]>, onPart: Job['onPart']): Promise<Segment[]> {
    const all: Segment[] = [];
    for (const [from, to] of cut(sound)) {
        let at = from;
        // The model sometimes stops after the first sentence of a window. Then the rest is played to it again.
        // It also makes up words when it hears nothing, so quiet pieces are skipped.
        while (to - at > RATE / 2 && loudness(sound, at, to) > 0.0015) {
            const [offset, length] = [at / RATE, (to - at) / RATE];
            const parts = (await hear(sound.slice(at, to))).filter(({ start, text }) => /[\p{L}\p{N}]/u.test(text) && start < length - 0.1);
            for (const { start, end, text } of parts) {
                // In loud noise it can get stuck and say the same thing again and again.
                if (all.length > 1 && all.slice(-2).every((before) => before.text === text)) continue;
                all.push({ start: offset + start, end: Math.min(offset + (end ?? length), to / RATE), text });
            }
            const heard = parts.at(-1)?.end ?? length;
            if (!parts.length || heard > length - 2) break;
            at += Math.round(Math.max(heard, 1) * RATE);
        }
        onPart([...all], to / RATE);
    }
    return all;
}

export async function transcribe({ sound, model, language, signal, onLoad, onPart }: Job) {
    worker ??= new Worker(new URL('./transcribe.worker.ts', import.meta.url));
    if (loaded !== model) { await ask({ model: MODELS[model].id, language }, [], signal, onLoad); loaded = model; }
    return listen(sound, (audio) => ask({ audio, language }, [audio.buffer], signal), onPart);
}

const clock = (seconds: number, mark: string) => {
    const ms = Math.round(seconds * 1000);
    const two = (value: number) => String(value).padStart(2, '0');
    return `${two(Math.floor(ms / 3_600_000))}:${two(Math.floor(ms / 60_000) % 60)}:${two(Math.floor(ms / 1000) % 60)}${mark}${String(ms % 1000).padStart(3, '0')}`;
};
export const shortTime = (seconds: number) => {
    const whole = Math.max(0, Math.floor(seconds));
    const rest = `${String(Math.floor(whole / 60) % 60).padStart(whole >= 3600 ? 2 : 1, '0')}:${String(whole % 60).padStart(2, '0')}`;
    return whole >= 3600 ? `${Math.floor(whole / 3600)}:${rest}` : rest;
};

export type Format = 'text' | 'times' | 'srt' | 'vtt';

/**
 * Subtitles of at most two lines. The model gives one time per sentence, so a long sentence is cut into
 * pieces, at a comma where there is one, and each piece gets its share of the time.
 */
export function cues(segments: Segment[]): Segment[] {
    return segments.flatMap(({ start, end, text }) => {
        // Chinese, Japanese and Korean signs are twice as wide and have no spaces between them.
        const wide = /[\u3040-\u30ff\u3400-\u9fff]/.test(text);
        const line = wide ? 20 : 42;
        const words = wide ? Array.from(text) : text.split(/(?<=\s)/);
        const pieces: string[] = [];
        let piece = '';
        for (const word of words) {
            if (piece && (piece + word).trimEnd().length > line * 2) { pieces.push(piece); piece = ''; }
            piece += word;
            if (piece.length > line && /[,.;:!?、。，？！]\s*$/.test(piece)) { pieces.push(piece); piece = ''; }
        }
        // A single leftover word reads badly on its own, so it joins the piece before it.
        if (piece.trim().length > 0) { if (pieces.length && piece.length < 12 && (pieces.at(-1)! + piece).trimEnd().length <= line * 2 + 4) pieces[pieces.length - 1] += piece; else pieces.push(piece); }

        const total = pieces.join('').length || 1;
        let done = 0;
        return pieces.map((part) => {
            const from = start + ((end - start) * done) / total;
            done += part.length;
            const plain = part.trim();
            if (plain.length > line) {
                // The two lines should be about as long as each other, and no line starts with a comma.
                const breaks = [...plain.matchAll(wide ? /(?![、。，？！」』）])/g : /\s/g)].map(({ index }) => index!);
                const middle = breaks.sort((a, b) => Math.abs(a - plain.length / 2) - Math.abs(b - plain.length / 2))[0];
                if (middle) return { start: from, end: start + ((end - start) * done) / total, text: `${plain.slice(0, middle)}\n${plain.slice(middle).trimStart()}` };
            }
            return { start: from, end: start + ((end - start) * done) / total, text: plain };
        });
    });
}

export function format(segments: Segment[], as: Format) {
    if (as === 'times') return segments.map(({ start, text }) => `[${shortTime(start)}] ${text}`).join('\n');
    if (as === 'srt') return cues(segments).map(({ start, end, text }, index) => `${index + 1}\n${clock(start, ',')} --> ${clock(end, ',')}\n${text}\n`).join('\n');
    if (as === 'vtt') return segments.length ? `WEBVTT\n\n${cues(segments).map(({ start, end, text }) => `${clock(start, '.')} --> ${clock(end, '.')}\n${text}\n`).join('\n')}` : '';
    // A new paragraph after a pause of two seconds, or at the end of a sentence once a paragraph is long.
    let length = 0;
    return segments.map(({ start, text }, index) => {
        const before = segments[index - 1];
        const fresh = before && (start - before.end >= 2 || (length > 450 && /[.!?。？！]$/.test(before.text)));
        length = fresh ? text.length : length + text.length;
        return `${before ? (fresh ? '\n\n' : ' ') : ''}${text}`;
    }).join('');
}
