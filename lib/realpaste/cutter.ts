// The scissors: a small neural network that runs in a worker, on this device. The files are in public/realpaste.

let worker: Worker | undefined;
let count = 0;
const waiting = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();

function ask(blob?: Blob) {
    if (!worker) {
        worker = new Worker('/realpaste/cut.js');
        worker.onmessage = ({ data }) => {
            const call = waiting.get(data.id);
            waiting.delete(data.id);
            if (data.error) call?.reject(new Error(data.error)); else call?.resolve(data.result);
        };
        worker.onerror = () => {
            waiting.forEach(({ reject }) => reject(new Error('The worker stopped.')));
            waiting.clear();
            worker?.terminate();
            worker = undefined;
        };
    }
    count += 1;
    const id = count;
    return new Promise((resolve, reject) => { waiting.set(id, { resolve, reject }); worker!.postMessage({ id, blob }); });
}

/** Loads everything beforehand, so that the first cut is quick. */
export const sharpenScissors = () => { ask().catch(() => undefined); };

/** The main object of a photo on a see-through background, or null when there is no clear object. */
export async function cutOut(blob: Blob) {
    const result = await ask(blob) as { blob: Blob } | null;
    return result?.blob ?? null;
}
