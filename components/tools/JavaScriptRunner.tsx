'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Square } from 'lucide-react';
import { runCode, type Line, type Run, type Step } from '@/lib/run-js';
import CodeArea from '@/components/bench/CodeArea';
import { CopyButton, SelectField } from '@/components/bench/controls';

const EXAMPLES: Record<string, [string, string]> = {
    total: ['Adding up an order', `const order = [
  { item: 'Coffee', price: 3.5, quantity: 2 },
  { item: 'Bagel', price: 4.25, quantity: 1 },
  { item: 'Juice', price: 2.75, quantity: 3 },
];

let total = 0;
for (const { price, quantity } of order) {
  const cost = price * quantity;
  total += cost;
}

console.table(order);
console.log('Total:', total.toFixed(2));`],
    bug: ['Find the bug: why is the largest number wrong?', `// This should print 9, but it doesn't. Step through it to see why.
function largest(numbers) {
  let best = numbers[0];
  for (let i = 1; i < numbers.length; i++) {
    if (numbers[i] > best) best = i;
  }
  return best;
}

largest([4, 9, 2, 7]);`],
    order: ['What runs first?', `console.log('1: now');

setTimeout(() => console.log('4: timer'), 0);
Promise.resolve().then(() => console.log('3: promise'));

console.log('2: still now');`],
    fetch: ['Loading data from an API', `const response = await fetch('https://api.github.com/repos/nodejs/node');
const { full_name, stargazers_count, open_issues_count } = await response.json();

({ full_name, stargazers_count, open_issues_count });`],
};
const LIMITS = [['3000', '3 seconds'], ['10000', '10 seconds'], ['30000', '30 seconds']] as const;
const SHOWN = { log: '', note: 'text-muted', warn: 'bg-rule-soft', error: 'bg-[#fdeceb] text-[#7a1f16]', result: 'bg-accent-soft font-bold', table: '' };

interface Outcome { time: number; steps: Step[]; cut: boolean; stopped: boolean; code: string }

export default function JavaScriptRunner() {
    const [code, setCode] = useState(EXAMPLES.total[1]);
    const [limit, setLimit] = useState('3000');
    const [lines, setLines] = useState<Line[]>([]);
    const [outcome, setOutcome] = useState<Outcome | null>(null);
    const [busy, setBusy] = useState(false);
    const [at, setAt] = useState(0);
    const run = useRef<Run>();

    useEffect(() => () => run.current?.stop(), []);

    const start = () => {
        run.current?.stop();
        setLines([]);
        setOutcome(null);
        setAt(0);
        setBusy(true);
        const mine = runCode(code, Number(limit), {
            onLine: (line) => setLines((all) => [...all, line]),
            onClear: () => setLines([]),
            onDone: (result) => { if (run.current && run.current !== mine) return; setOutcome({ ...result, code }); setBusy(false); },
        });
        run.current = mine;
    };

    const fresh = outcome?.code === code;
    const steps = fresh ? outcome.steps : [];
    const step = steps[Math.min(at, steps.length - 1)];
    const failed = lines.find(({ level, line }) => level === 'error' && line)?.line;
    const text = lines.map((line) => (line.table ? [line.table.columns, ...line.table.rows].map((row) => row.join('\t')).join('\n') : line.text)).join('\n');

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-end gap-4">
                <SelectField label="Example" value={Object.entries(EXAMPLES).find(([, [, example]]) => example === code)?.[0] ?? ''} onChange={(id) => { if (id) { setCode(EXAMPLES[id][1]); setLines([]); setOutcome(null); } }} options={[['', 'Your own code'], ...Object.entries(EXAMPLES).map(([id, [name]]) => [id, name] as const)]} className="w-full sm:w-80" />
                <SelectField label="Stop after" value={limit} onChange={setLimit} options={LIMITS} className="w-full sm:w-40" />
                {busy
                    ? <button type="button" onClick={() => run.current?.stop()} className="btn-secondary h-12 w-full sm:w-32"><Square className="h-4 w-4 fill-current" aria-hidden="true" /> Stop</button>
                    : <button type="button" onClick={start} disabled={!code.trim()} className="btn-rule h-12 w-full sm:w-32"><Play className="h-4 w-4 fill-current" aria-hidden="true" /> Run</button>}
                <p className="hidden pb-3 text-sm text-mat-text lg:block">or press Ctrl + Enter</p>
            </div>

            <div className="wup-bench">
                <CodeArea label="Your code" value={code} onChange={setCode} onRun={start} marked={fresh && step && at > 0 ? step.line : failed && fresh ? failed : null} actions={<button type="button" onClick={() => setCode('')} disabled={!code} className="btn-small">Clear</button>} />
                <div className="wup-pane">
                    <div className="wup-pane-head">
                        <h2 className="py-2.5 font-display text-[1.0625rem] font-bold">Output</h2>
                        {lines.length > 0 && <CopyButton text={text} />}
                    </div>
                    <div className="max-h-[32rem] min-h-[10rem] flex-1 overflow-auto pb-4 font-mono text-[0.9375rem] leading-6" aria-live="polite" aria-busy={busy} tabIndex={0}>
                        {lines.map((line, index) => (line.table ? <Table key={index} {...line.table} /> : (
                            <div key={index} className={`flex gap-3 px-5 py-0.5 ${SHOWN[line.level]}`}>
                                {line.level === 'result' && <span aria-hidden="true">=</span>}
                                <pre className="min-w-0 flex-1 whitespace-pre-wrap break-words">{line.level === 'result' && <span className="sr-only">Result: </span>}{line.text}</pre>
                                {line.line ? <span className="shrink-0 text-sm">line {line.line}</span> : null}
                            </div>
                        )))}
                        {outcome && !lines.length && <p className="px-5 font-sans text-muted">The code ran and printed nothing. Use console.log(…) or end with a value.</p>}
                        {!outcome && !busy && !lines.length && <p className="px-5 font-sans text-muted">Press Run. What the code prints and its last value appear here.</p>}
                        {outcome && !outcome.stopped && <p className="mt-2 px-5 font-sans text-sm text-muted">Finished in {outcome.time < 1 ? 'less than 1' : Math.round(outcome.time)} ms</p>}
                    </div>
                </div>
            </div>

            {steps.length > 1 && step && <Replay steps={steps} at={Math.min(at, steps.length - 1)} onMove={setAt} code={code} cut={outcome!.cut} />}
        </div>
    );
}

function Table({ columns, rows }: { columns: string[]; rows: string[][] }) {
    return (
        <div className="overflow-x-auto px-5 py-2">
            <table className="border-collapse text-sm">
                <thead><tr>{columns.map((column, index) => <th key={index} className="border border-line bg-canvas px-2.5 py-1 text-left font-bold">{column || <span className="sr-only">Row</span>}</th>)}</tr></thead>
                <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={column} className="border border-line px-2.5 py-1">{cell}</td>)}</tr>)}</tbody>
            </table>
        </div>
    );
}

/** Goes back through a finished run, one line at a time. */
function Replay({ steps, at, onMove, code, cut }: { steps: Step[]; at: number; onMove: (at: number) => void; code: string; cut: boolean }) {
    const step = steps[at];
    const before = new Map(steps[at - 1]?.values);
    const names = step.values.filter(([name], index) => step.values.findIndex(([other]) => other === name) === index);

    return (
        <section className="wup-sheet mt-4 p-5" aria-label="Step through the run">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <h2 className="font-display text-[1.0625rem] font-bold">Step through it</h2>
                <div className="flex items-center">
                    <button type="button" onClick={() => onMove(Math.max(0, at - 1))} disabled={at === 0} className="btn-small" aria-label="Step back"><ChevronLeft className="h-5 w-5" aria-hidden="true" /></button>
                    <button type="button" onClick={() => onMove(Math.min(steps.length - 1, at + 1))} disabled={at === steps.length - 1} className="btn-small" aria-label="Step forward"><ChevronRight className="h-5 w-5" aria-hidden="true" /></button>
                </div>
                <input type="range" min={0} max={steps.length - 1} value={at} onChange={(event) => onMove(Number(event.target.value))} aria-label="Step" className="h-11 min-w-[10rem] flex-1 cursor-pointer accent-mat" />
                <span className="w-32 text-right text-sm tabular-nums text-muted">Step {at + 1} of {steps.length}</span>
            </div>
            <div className="mt-3 grid gap-5 md:grid-cols-2" aria-live="polite">
                <div className="min-w-0">
                    <h3 className="text-sm font-bold">{step.returned !== undefined ? `Line ${step.line} gives back ${step.returned}` : step.line ? `About to run line ${step.line}` : 'The end'}</h3>
                    <pre className="mt-2 overflow-x-auto rounded-md bg-rule-soft px-4 py-3 font-mono text-[0.9375rem] leading-6">{step.line ? code.split('\n')[step.line - 1]?.trim() || ' ' : 'Every line has run.'}</pre>
                </div>
                <div className="min-w-0">
                    <h3 className="text-sm font-bold">Variables at this moment</h3>
                    {names.length ? (
                        <dl className="mt-2 max-h-72 divide-y divide-line overflow-auto rounded-md border border-line font-mono text-[0.9375rem] leading-6">
                            {names.map(([name, value]) => (
                                <div key={name} className={`grid grid-cols-[minmax(4rem,30%)_1fr] gap-3 px-3 py-1.5 ${at > 0 && before.get(name) !== value ? 'bg-rule-soft' : ''}`}>
                                    <dt className="break-words font-bold">{name}</dt>
                                    <dd className="min-w-0 whitespace-pre-wrap break-words">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    ) : <p className="mt-2 text-[0.9375rem] text-muted">None yet.</p>}
                </div>
            </div>
            <p className="mt-3 text-sm text-muted">Yellow marks what changed since the step before.{cut && ' Only the first 3,000 steps are kept.'}</p>
        </section>
    );
}
