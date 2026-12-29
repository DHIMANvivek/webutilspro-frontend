import { CodeError, prepare } from './step-code';

export interface Line { level: 'log' | 'warn' | 'error' | 'result' | 'table' | 'note'; text: string; line?: number | null; table?: { columns: string[]; rows: string[][] } }
/** One line of the program about to run, with the variables at that moment. Line 0 is the end. */
export interface Step { line: number; values: [string, string][]; returned?: string }
export interface Run { stop: () => void }

interface Handlers { onLine: (line: Line) => void; onClear: () => void; onDone: (result: { time: number; steps: Step[]; cut: boolean; stopped: boolean }) => void }

/** Runs code in a worker and stops it after `limit` milliseconds. */
export function runCode(code: string, limit: number, { onLine, onClear, onDone }: Handlers): Run {
    let worker: Worker | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ended = false;
    const start = performance.now();
    const end = (result: { time?: number; steps?: Step[]; cut?: boolean; stopped?: boolean }) => {
        if (ended) return;
        ended = true;
        clearTimeout(timer);
        worker?.terminate();
        onDone({ time: result.time ?? performance.now() - start, steps: result.steps ?? [], cut: result.cut ?? false, stopped: result.stopped ?? false });
    };

    prepare(code).then((ready) => {
        if (ended) return;
        worker = new Worker(new URL('./run-js.worker.ts', import.meta.url));
        worker.onmessage = ({ data }) => {
            if (ended) return;
            if (data.kind === 'line') onLine(data);
            else if (data.kind === 'clear') onClear();
            else end(data);
        };
        worker.onerror = (event) => { event.preventDefault(); onLine({ level: 'error', text: event.message || 'The code could not be started.' }); end({}); };
        worker.postMessage(ready);
        timer = setTimeout(() => { onLine({ level: 'error', text: `Stopped after ${limit / 1000} seconds. Is there a loop that never ends?` }); end({ stopped: true }); }, limit);
    }).catch((error) => {
        if (error instanceof CodeError) onLine({ level: 'error', text: `Syntax error: ${error.message}`, line: error.line });
        else onLine({ level: 'error', text: 'The code could not be read. Reload the page and try again.' });
        end({});
    });
    return { stop: () => end({ stopped: true }) };
}
