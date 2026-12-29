'use client';

import { useMemo, useState } from 'react';
import { formatJson } from '@/lib/json-format';
import { repairJson } from '@/lib/json-repair';
import { Choice } from '@/components/bench/controls';
import { InputPane, ResultPane } from '@/components/bench/panes';

const EXAMPLE = `// copied from a chat answer
{
  name: 'Ana Silva',
  "email": "ana@example.com"
  "roles": ["admin", "editor",],
  active: True,
  lastLogin: None,
  "notes": "Prefers "short" emails`;

const SHOWN = 50;

export default function JsonRepair() {
    const [text, setText] = useState('');
    const [compact, setCompact] = useState<'pretty' | 'compact'>('pretty');
    const result = useMemo(() => (text.trim() ? repairJson(text) : null), [text]);
    const output = useMemo(() => (result?.ok ? formatJson(result.text, compact === 'pretty' ? '  ' : '') : ''), [result, compact]);

    return (
        <div>
            <div className="mb-4">
                <Choice label="How to write the result" options={[['pretty', 'Easy to read'], ['compact', 'On one line']]} value={compact} onChange={setCompact} />
            </div>
            <div className="wup-bench">
                <InputPane label="Broken JSON" value={text} onChange={setText} example={EXAMPLE} accept=".json,.txt,.log" placeholder="{name: 'Ana', tags: [1, 2,],}" />
                <ResultPane
                    label="Repaired JSON"
                    text={output}
                    fileName="repaired.json"
                    wrap={false}
                    problem={result && !result.ok ? 'There is nothing here that looks like JSON. It should contain at least one { or [.' : undefined}
                />
            </div>
            {result?.ok && (
                <div className="wup-sheet mt-4 p-5">
                    <h2 className="font-display text-[1.0625rem] font-bold">
                        {result.fixes.length ? `${result.fixes.length} ${result.fixes.length === 1 ? 'thing' : 'things'} changed` : 'Nothing to repair. This was valid JSON already.'}
                    </h2>
                    {result.fixes.length > 0 && (
                        <>
                            <ol className="mt-2 divide-y divide-line">
                                {result.fixes.slice(0, SHOWN).map((fix, index) => (
                                    <li key={index} className="grid gap-x-5 py-2 text-[0.9375rem] leading-6 sm:grid-cols-[9rem_1fr]">
                                        <span className="text-muted">Line {fix.line}, column {fix.column}</span>
                                        <span>{fix.message}</span>
                                    </li>
                                ))}
                            </ol>
                            {result.fixes.length > SHOWN && <p className="mt-3 text-muted">and {result.fixes.length - SHOWN} more</p>}
                            <p className="mt-3 text-[0.9375rem] leading-6 text-muted">Check the list before you use the result. A repair can only guess what was meant where text is missing.</p>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
