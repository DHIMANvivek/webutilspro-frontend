// Runs OpenAI's Whisper model inside the browser. The recording never leaves this thread.
const LIBRARY = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';

type Pipe = (audio: Float32Array, options: object) => Promise<{ text: string; chunks?: { timestamp: [number, number | null]; text: string }[] }>;
let pipe: Pipe | undefined;

self.onmessage = async ({ data }: MessageEvent<{ model?: string; audio?: Float32Array; language: string }>) => {
    try {
        if (data.model) {
            const { pipeline } = await import(/* webpackIgnore: true */ LIBRARY as string);
            pipe = await pipeline('automatic-speech-recognition', data.model, {
                device: 'wasm', dtype: 'q8',
                progress_callback: (event: { status: string; loaded: number; total: number }) => { if (event.status === 'progress_total') self.postMessage({ loaded: event.loaded, total: event.total }); },
            });
            self.postMessage({ ready: true });
        } else {
            const { text, chunks } = await pipe!(data.audio!, { return_timestamps: true, language: data.language, task: 'transcribe' });
            self.postMessage({ parts: chunks?.length ? chunks.map(({ timestamp, text: words }) => ({ start: timestamp[0], end: timestamp[1], text: words.trim() })) : [{ start: 0, end: null, text: text.trim() }] });
        }
    } catch (error) {
        self.postMessage({ problem: String(error) });
    }
};
