// Runs the visitor's code away from the page. It has no access to the page itself.
import { inspect } from './inspect';

type Names = () => [string, () => unknown][];
const scope = self as unknown as Omit<typeof globalThis, 'postMessage' | 'onmessage'> & { postMessage: (message: unknown) => void; onmessage: ((event: MessageEvent<string>) => void) | null };
const send = (message: object) => scope.postMessage(message);
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor as new (...parts: string[]) => (...values: unknown[]) => Promise<unknown>;
const FILE = 'your-code.js';

/** Browsers put a line or two in front of code made from text. */
const lineOf = (error: unknown) => { const found = error instanceof Error && error.stack?.match(new RegExp(`${FILE.replace('.', '\\.')}:(\\d+)`)); return found ? Number(found[1]) : null; };
let shift = 0;
const probe = new AsyncFunction(`throw new Error()\n//# sourceURL=${FILE}`)().catch((error) => { shift = (lineOf(error) ?? 1) - 1; });

const MAX_LINES = 1000;
const MAX_STEPS = 3000;
let lines = 0;
let indent = 0;
const write = (level: string, text: string, table?: { columns: string[]; rows: string[][] }) => {
    lines += 1;
    if (lines <= MAX_LINES) send({ kind: 'line', level, text: indent ? text.replace(/^/gm, '  '.repeat(indent)) : text, table });
    else if (lines === MAX_LINES + 1) send({ kind: 'line', level: 'note', text: `Only the first ${MAX_LINES} lines are shown.` });
};
const words = (values: unknown[]) => {
    const [first, ...rest] = values;
    if (typeof first !== 'string' || !rest.length || !/%[sdifoOcj]/.test(first)) return values.map((value) => inspect(value)).join(' ');
    const text = first.replace(/%([sdifoOcj%])/g, (whole, type: string) => {
        if (type === '%') return '%';
        if (!rest.length) return whole;
        const value = rest.shift();
        if (type === 'c') return '';
        if (type === 'd' || type === 'i') return String(Math.trunc(Number(value)));
        return type === 'f' ? String(Number(value)) : inspect(value);
    });
    return [text, ...rest.map((value) => inspect(value))].join(' ');
};

const counts = new Map<string, number>();
const clocks = new Map<string, number>();
const since = (label: string) => `${label}: ${(performance.now() - (clocks.get(label) ?? performance.now())).toFixed(2)} ms`;
const fake = {
    log: (...values: unknown[]) => write('log', words(values)), info: (...values: unknown[]) => write('log', words(values)), debug: (...values: unknown[]) => write('log', words(values)),
    dir: (value: unknown) => write('log', inspect(value)), warn: (...values: unknown[]) => write('warn', words(values)), error: (...values: unknown[]) => write('error', words(values)),
    trace: (...values: unknown[]) => write('log', words(values.length ? values : ['trace'])), clear: () => send({ kind: 'clear' }),
    assert: (test: unknown, ...values: unknown[]) => { if (!test) write('error', `Assertion failed${values.length ? `: ${words(values)}` : ''}`); },
    count: (label = 'default') => { counts.set(label, (counts.get(label) ?? 0) + 1); write('log', `${label}: ${counts.get(label)}`); }, countReset: (label = 'default') => counts.delete(label),
    time: (label = 'default') => clocks.set(label, performance.now()), timeLog: (label = 'default') => write('log', since(label)), timeEnd: (label = 'default') => { write('log', since(label)); clocks.delete(label); },
    group: (...values: unknown[]) => { if (values.length) write('log', words(values)); indent += 1; }, groupCollapsed: (...values: unknown[]) => { if (values.length) write('log', words(values)); indent += 1; }, groupEnd: () => { indent = Math.max(0, indent - 1); },
    table: (value: unknown) => {
        if (typeof value !== 'object' || value === null) return write('log', inspect(value));
        const entries = value instanceof Map ? [...value] : Object.entries(value);
        const simple = entries.every(([, row]) => typeof row !== 'object' || row === null);
        const columns = simple ? ['Value'] : [...new Set(entries.flatMap(([, row]) => (typeof row === 'object' && row !== null ? Object.keys(row) : [])))].slice(0, 20);
        write('table', '', { columns: ['', ...columns], rows: entries.slice(0, 200).map(([key, row]) => [String(key), ...columns.map((column) => (simple ? inspect(row, 1, [0]) : typeof row === 'object' && row !== null && column in row ? inspect((row as Record<string, unknown>)[column], 1, [0]) : ''))]) });
    },
};

// The run is over when nothing is waiting any more, such as a timer or a download.
let waiting = 0;
let finished = false;
let over = () => {};
const settle = (by: number) => { waiting += by; if (finished && waiting <= 0) over(); };
const timers = new Set<unknown>();
const report = (error: unknown) => { const line = lineOf(error); send({ kind: 'line', level: 'error', text: error instanceof Error ? `${error.name}: ${error.message}` : `Stopped by: ${inspect(error)}`, line: line && line > shift ? line - shift : null }); };
const guard = (work: () => unknown) => { try { work(); } catch (error) { report(error); } };
const { setTimeout: later, clearTimeout: cancel, setInterval: every, clearInterval: stop, fetch: load } = scope;
Object.assign(scope, {
    setTimeout: (work: (...values: unknown[]) => void, time?: number, ...values: unknown[]) => { const id = later(() => { timers.delete(id); guard(() => work(...values)); settle(-1); }, time); timers.add(id); settle(1); return id; },
    clearTimeout: (id: number) => { cancel(id); if (timers.delete(id)) settle(-1); },
    setInterval: (work: (...values: unknown[]) => void, time?: number, ...values: unknown[]) => { const id = every(() => guard(() => work(...values)), time); timers.add(id); settle(1); return id; },
    clearInterval: (id: number) => { stop(id); if (timers.delete(id)) settle(-1); },
    fetch: (...request: Parameters<typeof fetch>) => { settle(1); return load.apply(scope, request).finally(() => later(() => settle(-1), 0)); },
});
scope.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => { event.preventDefault(); report(event.reason); });

const steps: { line: number; values: [string, string][]; returned?: string }[] = [];
const look = (names: Names) => names().flatMap(([name, read]): [string, string][] => {
    // Reading a variable before its own line throws. It just doesn't exist yet.
    try { const value = read(); return value === undefined ? [] : [[name, inspect(value, 2, [0]).slice(0, 400)]]; } catch { return []; }
});
const note = (line: number, names: Names) => { if (steps.length < MAX_STEPS) steps.push({ line, values: look(names) }); };
const back = (line: number, names: Names, value: unknown) => { if (steps.length < MAX_STEPS) steps.push({ line, values: look(names), returned: inspect(value, 2, [0]).slice(0, 400) }); return value; };
let result: { value: unknown } | undefined;

scope.onmessage = async ({ data }: MessageEvent<string>) => {
    await probe;
    const start = performance.now();
    over = () => { over = () => {}; send({ kind: 'done', time: performance.now() - start, steps, cut: steps.length >= MAX_STEPS }); };
    try {
        const run = new AsyncFunction('console', '__t', '__v', '__r', `"use strict";${data}\n//# sourceURL=${FILE}`);
        const returned = await run(fake, note, back, (value: unknown) => { result = { value }; return value; });
        const value = returned !== undefined ? returned : result?.value;
        if (value !== undefined) write('result', inspect(value instanceof Promise ? await value : value));
    } catch (error) {
        report(error);
    }
    finished = true;
    settle(0);
};
