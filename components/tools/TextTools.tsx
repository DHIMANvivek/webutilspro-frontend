'use client';

import { useMemo, useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { measureText, TEXT_ACTIONS } from '@/lib/text';
import { InputPane, ResultPane } from '@/components/bench/panes';

const EXAMPLE = `the  quick brown fox jumps over the lazy dog.
it was — frankly — “not impressed”…

userFirstName
userFirstName`;

const GROUPS = Array.from(new Set(TEXT_ACTIONS.map((action) => action.group)));

const readingTime = (minutes: number) => (minutes === 0 ? '0' : minutes < 1 ? `${Math.max(1, Math.round(minutes * 60))} sec` : `${Math.round(minutes)} min`);

export default function TextTools() {
    const [text, setText] = useState('');
    const [actionId, setActionId] = useState('title');
    const action = TEXT_ACTIONS.find((item) => item.id === actionId)!;
    const stats = useMemo(() => measureText(text), [text]);
    const output = useMemo(() => (text ? action.run(text) : ''), [text, action]);

    const numbers: [string, string][] = [
        ['Words', stats.words.toLocaleString('en')],
        ['Characters', stats.characters.toLocaleString('en')],
        ['Without spaces', stats.noSpaces.toLocaleString('en')],
        ['Sentences', stats.sentences.toLocaleString('en')],
        ['Paragraphs', stats.paragraphs.toLocaleString('en')],
        ['Time to read', readingTime(stats.minutes)],
    ];

    return (
        <div>
            <dl className="mb-5 grid grid-cols-3 gap-x-5 gap-y-4 sm:grid-cols-6" aria-live="polite">
                {numbers.map(([label, value]) => (
                    <div key={label} className="flex flex-col-reverse border-t-4 border-rule pt-2">
                        <dt className="text-sm text-mat-text">{label}</dt>
                        <dd className="font-display text-2xl font-extrabold tabular-nums md:text-[1.75rem]">{value}</dd>
                    </div>
                ))}
            </dl>
            <div className="wup-bench">
                <InputPane label="Your text" value={text} onChange={setText} example={EXAMPLE} accept=".txt,.md,.csv,.log" placeholder="Type or paste text" />
                <div className="flex min-w-0 flex-col">
                    <label className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 pt-4">
                        <span className="font-display text-[1.0625rem] font-bold">Change it to</span>
                        <select value={actionId} onChange={(event) => setActionId(event.target.value)} className="input-field h-11 w-auto min-w-0 flex-1 py-0">
                            {GROUPS.map((group) => (
                                <optgroup key={group} label={group}>
                                    {TEXT_ACTIONS.filter((item) => item.group === group).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                                </optgroup>
                            ))}
                        </select>
                    </label>
                    <div className="mt-2 flex flex-1 [&>*]:flex-1">
                        <ResultPane
                            label="Result"
                            text={output}
                            fileName="text.txt"
                            actions={
                                <button type="button" onClick={() => setText(output)} className="btn-small">
                                    <ArrowUpDown className="h-4 w-4 md:rotate-90" aria-hidden="true" /> Use as text
                                </button>
                            }
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
