'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { formatJson, jsonWarnings } from '@/lib/json-format';
import { firstJsonProblem } from '@/lib/json-repair';
import { byteLength, formatBytes } from '@/lib/browser';
import { saveHandoff } from '@/lib/handoff';
import { Choice } from '@/components/bench/controls';
import { InputPane, ResultPane } from '@/components/bench/panes';

type Indent = '2' | '4' | 'tab' | 'none';

const EXAMPLE = `{
  "order": 1042,
  "customer": { "name": "Ana Silva", "vip": true },
  "items": [
    { "sku": "A-1", "qty": 2 }
    { "sku": "B-7", "qty": 1 }
  ]
}`;

const SHOWN = 20;

/** Counts what is inside, so a glance shows whether the data is complete. */
function measure(value: unknown) {
    let keys = 0, lists = 0, depth = 0;
    const walk = (item: unknown, level: number) => {
        depth = Math.max(depth, level);
        if (Array.isArray(item)) {
            lists++;
            item.forEach((child) => walk(child, level + 1));
        } else if (item && typeof item === 'object') {
            const children = Object.values(item);
            keys += children.length;
            children.forEach((child) => walk(child, level + 1));
        }
    };
    walk(value, 0);
    return { keys, lists, depth };
}

export default function JsonValidator() {
    const [text, setText] = useState('');
    const [indent, setIndent] = useState<Indent>('2');
    const field = useRef<HTMLTextAreaElement>(null);

    const result = useMemo(() => {
        if (!text.trim()) return null;
        const problem = firstJsonProblem(text);
        if (problem) return { problem, output: '', facts: '', warnings: [] };
        const value = JSON.parse(text);
        const output = formatJson(text, { 2: '  ', 4: '    ', tab: '\t', none: '' }[indent]);
        const { keys, lists, depth } = measure(value);
        const plural = (count: number, word: string) => `${count.toLocaleString('en')} ${word}${count === 1 ? '' : 's'}`;
        return { problem: null, output, warnings: jsonWarnings(text), facts: `${plural(keys, 'key')}, ${plural(lists, 'list')}, ${plural(depth, 'level')} deep. ${formatBytes(byteLength(text))} in, ${formatBytes(byteLength(output))} out.` };
    }, [text, indent]);

    const problem = result?.problem;
    const lines = text.split('\n');

    const jump = () => {
        const input = field.current;
        if (!input || !problem) return;
        const at = lines.slice(0, problem.line - 1).join('\n').length + (problem.line > 1 ? 1 : 0) + problem.column - 1;
        input.focus();
        input.setSelectionRange(at, at + 1);
        input.scrollTop = Math.max(0, (problem.line - 4) * 24);
    };

    return (
        <div>
            <div className="mb-4">
                <Choice label="Spaces per level" options={[['2', '2 spaces'], ['4', '4 spaces'], ['tab', 'Tabs'], ['none', 'Minified']]} value={indent} onChange={setIndent} />
            </div>
            <div className="wup-bench">
                <InputPane label="Your JSON" value={text} onChange={setText} example={EXAMPLE} accept=".json,.txt,.map,.geojson,.webmanifest" placeholder='{"id": 7, "ok": true}' inputRef={field} />
                {problem ? (
                    <ResultPane label="Not valid JSON" problem="">
                        <div className="px-5 pb-6 pt-1">
                            <p className="text-lg font-bold leading-7 text-[#7a1f16]" role="alert">Line {problem.line}: {problem.message}</p>
                            <pre className="mt-4 overflow-x-auto rounded-md bg-surface py-3 font-mono text-sm leading-6">
                                {lines.slice(Math.max(0, problem.line - 3), problem.line + 1).map((line, index) => {
                                    const number = Math.max(0, problem.line - 3) + index + 1;
                                    const isWrong = number === problem.line;
                                    // Long lines are shown around the mistake only.
                                    const from = isWrong ? Math.max(0, problem.column - 45) : 0;
                                    return (
                                        <span key={number} className={`block px-3 ${isWrong ? 'bg-[#fdeceb]' : ''}`}>
                                            <span className="mr-3 inline-block w-8 select-none text-right text-muted">{number}</span>{line.slice(from, from + 110)}
                                            {isWrong && <span className="block text-[#b42318]" aria-hidden="true">{' '.repeat(problem.column - 1 - from)}<span className="ml-11">▲</span></span>}
                                        </span>
                                    );
                                })}
                            </pre>
                            <div className="mt-5 flex flex-wrap gap-3">
                                <button type="button" onClick={jump} className="btn-secondary">Go to line {problem.line}</button>
                                <Link href="/tools/json-repair" onClick={() => saveHandoff('json-repair', text)} className="btn-primary">Repair it for me</Link>
                            </div>
                        </div>
                    </ResultPane>
                ) : (
                    <ResultPane label={result ? 'Valid JSON' : 'Result'} text={result?.output} fileName="data.json" wrap={false} empty="Paste JSON on the left. You see at once whether it is valid." />
                )}
            </div>
            {result?.facts && <p className="mt-3 text-[0.9375rem] text-mat-text">{result.facts}</p>}
            {result && result.warnings.length > 0 && (
                <div className="wup-sheet mt-4 p-5">
                    <h2 className="font-display text-[1.0625rem] font-bold">Valid, but check this</h2>
                    <ul className="mt-2 divide-y divide-line">
                        {result.warnings.slice(0, SHOWN).map(({ line, message }, index) => <li key={index} className="grid gap-x-5 py-2 text-[0.9375rem] leading-6 sm:grid-cols-[5rem_1fr]"><span className="text-muted">Line {line}</span><span className="[overflow-wrap:anywhere]">{message}</span></li>)}
                    </ul>
                    {result.warnings.length > SHOWN && <p className="mt-3 text-muted">and {result.warnings.length - SHOWN} more</p>}
                </div>
            )}
        </div>
    );
}
