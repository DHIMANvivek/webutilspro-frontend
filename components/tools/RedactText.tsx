'use client';

import { useMemo, useState } from 'react';
import { redact, REDACT_GROUPS, restore, type RedactGroup } from '@/lib/redact';
import { Tick } from '@/components/bench/controls';
import { InputPane, ResultPane } from '@/components/bench/panes';

// Put together from pieces, so that secret scanners don't mistake the example for a real key.
const EXAMPLE = `2026-12-28 10:22:33 ERROR checkout failed for ana.silva@example.com
  client 203.0.113.42 -> api 10.0.4.17:8443
  Authorization: Bearer ${['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiI0MiJ9', 'q7kPmZc1T0'].join('.')}
  STRIPE_KEY=${'sk_live_' + '51Hx7Qw2eZvKYlo2C'}
  DATABASE_URL=postgres://shop:${'Tr0ub4dor&3'}@db.internal:5432/orders
  at charge (/home/ana/shop/src/pay.js:88:14)
Retry for ana.silva@example.com from 203.0.113.42 also failed`;

const DEFAULTS: RedactGroup[] = ['keys', 'passwords', 'emails', 'addresses', 'cards', 'phones', 'names'];

export default function RedactText() {
    const [text, setText] = useState('');
    const [groups, setGroups] = useState(new Set(DEFAULTS));
    const [kept, setKept] = useState(new Set<string>());
    const [reply, setReply] = useState('');

    const all = useMemo(() => redact(text, groups), [text, groups]);
    const { text: output, found } = useMemo(() => redact(text, groups, kept), [text, groups, kept]);
    const answer = useMemo(() => restore(reply, found), [reply, found]);

    const toggle = <T,>(set: Set<T>, value: T) => {
        const next = new Set(set);
        if (!next.delete(value)) next.add(value);
        return next;
    };

    return (
        <div>
            <fieldset className="mb-4">
                <legend className="field-label !text-white">Hide these</legend>
                <div className="flex flex-wrap gap-x-6">
                    {REDACT_GROUPS.map(([id, label]) => <Tick key={id} checked={groups.has(id)} onChange={() => setGroups(toggle(groups, id))}>{label}</Tick>)}
                </div>
            </fieldset>
            <div className="wup-bench">
                <InputPane label="Text with secrets" value={text} onChange={setText} example={EXAMPLE} accept=".log,.txt,.json,.env,.yml,.yaml,.csv,.conf,.md" placeholder="Paste a log, a config file or some code" />
                <ResultPane label="Safe to share" text={output} fileName="redacted.txt" />
            </div>

            {text.trim() && (
                <div className="wup-sheet mt-4 p-5">
                    <h2 className="font-display text-[1.0625rem] font-bold">{all.found.length ? `${all.found.length} hidden. Untick what you want to keep.` : 'Nothing found that looks like a secret'}</h2>
                    {all.found.length > 0 && (
                        <ul className="mt-2 grid gap-x-8 lg:grid-cols-2">
                            {all.found.map((item) => (
                                <li key={item.value} className="flex min-w-0 items-center gap-3 border-b border-line">
                                    <Tick onSheet checked={!kept.has(item.value)} onChange={() => setKept(toggle(kept, item.value))}>
                                        <span className="font-mono text-sm font-bold">{found.find((other) => other.value.toLowerCase() === item.value.toLowerCase())?.label ?? 'kept'}</span>
                                    </Tick>
                                    <span className="min-w-0 flex-1 truncate font-mono text-sm text-muted">{item.value.split('\n')[0]}</span>
                                    {item.count > 1 && <span className="shrink-0 text-sm text-muted">{item.count} times</span>}
                                </li>
                            ))}
                        </ul>
                    )}
                    <p className="mt-3 text-[0.9375rem] leading-6 text-muted">Read the result once before you share it. Patterns can&apos;t recognise everything, such as a person&apos;s name or a secret in an unusual form.</p>
                </div>
            )}

            {found.length > 0 && (
                <>
                    <h2 className="mt-8 font-display text-xl font-bold">Got an answer back? Put the real values in again</h2>
                    <div className="wup-bench mt-3 [&_.wup-field]:md:min-h-[9rem]">
                        <InputPane label="Answer with labels" value={reply} onChange={setReply} paste={false} placeholder={`Block ${found[0].label} and try again`} />
                        <ResultPane label="With your values" text={answer} fileName="answer.txt" />
                    </div>
                </>
            )}
        </div>
    );
}
