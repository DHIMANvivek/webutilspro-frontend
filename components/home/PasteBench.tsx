'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, ClipboardPaste, Lock, X } from 'lucide-react';
import { detect } from '@/lib/detect';
import { saveHandoff } from '@/lib/handoff';
import { getTool } from '@/lib/tools';

const token = () => {
    const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
    return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: '42', name: 'Ana', exp: Math.floor(Date.now() / 1000) + 86400 * 3 })}.k3xqUe1mPZ0dG8wQ`;
};

const EXAMPLES: [string, () => string][] = [
    ['broken JSON', () => "{name: 'Ana', tags: ['new', 'vip',], active: True"],
    ['a login token', token],
    ['a timestamp', () => String(Math.floor(Date.now() / 1000))],
    ['an error', () => "TypeError: Cannot read properties of undefined (reading 'map')\n    at UserList (UserList.jsx:14:22)"],
    ['a cron line', () => '*/15 9-17 * * 1-5'],
    ['a network', () => '192.168.4.0/22'],
    ['a colour', () => '#0F5147'],
    ['a link', () => 'https://shop.com/search?q=caf%C3%A9%20%26%20bar&utm_source=mail'],
];

/** The homepage box: paste anything, see what it is, open it in the right tool. */
export default function PasteBench() {
    const [text, setText] = useState('');
    const [ready, setReady] = useState(false);
    const field = useRef<HTMLTextAreaElement>(null);
    const router = useRouter();
    const found = useMemo(() => (ready ? detect(text) : null), [ready, text]);

    // Dates are read in the visitor's time zone, so wait until we're in their browser.
    useEffect(() => setReady(true), []);

    // The browser may ask first, or refuse. Then the box is ready for a paste by hand.
    const paste = async () => {
        field.current?.focus();
        try {
            setText(await navigator.clipboard.readText());
        } catch {}
    };

    const open = (toolId: string) => {
        const steam = text.match(/\/app\/(\d+)/);
        if (toolId === 'steam-region-pricing' && steam) return router.push(`${getTool(toolId).href}?app=${steam[1]}`);
        saveHandoff(toolId, text.trim());
        router.push(getTool(toolId).href);
    };

    const [best, ...others] = found?.toolIds ?? [];

    return (
        <div className="wup-sheet grid min-w-0 transition-shadow has-[textarea:focus]:ring-4 has-[textarea:focus]:ring-rule md:grid-cols-[1.1fr_1fr]">
            <div className="flex min-w-0 flex-col border-b-2 border-dashed border-line md:border-b-0 md:border-r-2">
                <div className="flex min-h-14 items-center justify-between gap-3 pl-5 pr-2.5 pt-1.5 md:pl-6">
                    <label htmlFor="paste-anything" className="font-display text-xl font-extrabold tracking-[-0.01em]">Paste anything</label>
                    {text ? (
                        <button type="button" onClick={() => { setText(''); field.current?.focus(); }} className="btn-small"><X className="h-4 w-4" aria-hidden="true" /> Clear</button>
                    ) : (
                        <button type="button" onClick={paste} className="btn-small"><ClipboardPaste className="h-4 w-4" aria-hidden="true" /> Paste</button>
                    )}
                </div>
                <textarea
                    ref={field}
                    id="paste-anything"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    spellCheck={false}
                    autoCapitalize="off"
                    placeholder="JSON, a token, an error, a date…"
                    className="min-h-[6.5rem] w-full flex-1 resize-none bg-transparent px-5 pb-4 pt-1 font-mono text-base leading-6 text-ink outline-none placeholder:text-slate-500 md:min-h-[14rem] md:px-6"
                />
            </div>

            <div className={`flex min-w-0 flex-col p-5 transition-colors md:px-6 md:pb-6 md:pt-4 ${found ? 'bg-rule-soft' : 'bg-surface'}`} aria-live="polite">
                {found ? (
                    <>
                        <p className="flex items-center gap-3 font-display text-[1.375rem] font-extrabold leading-tight">
                            {found.swatch && <span className="h-8 w-8 shrink-0 rounded-md ring-1 ring-ink/20" style={{ background: found.swatch }} />}
                            {found.title}
                        </p>
                        <dl className="mt-4 space-y-2 text-[0.9375rem] leading-6">
                            {found.facts.map(([label, value]) => (
                                <div key={label} className="grid grid-cols-[7.5rem_1fr] gap-3">
                                    <dt className="text-[#5b5335]">{label}</dt>
                                    <dd className="min-w-0 break-words font-mono text-ink">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <div className="mt-auto pt-6">
                            <button type="button" onClick={() => open(best)} className="btn-primary w-full sm:w-auto">
                                Open in {getTool(best).name} <ArrowRight className="h-4 w-4" />
                            </button>
                            {others.length > 0 && (
                                <p className="mt-3 text-[0.9375rem] text-[#5b5335]">
                                    Or try{' '}
                                    {others.map((id, index) => (
                                        <span key={id}>
                                            {index > 0 && (index === others.length - 1 ? ' or ' : ', ')}
                                            <button type="button" onClick={() => open(id)} className="font-bold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink">{getTool(id).name}</button>
                                        </span>
                                    ))}
                                </p>
                            )}
                        </div>
                    </>
                ) : (
                    <>
                        <p className="font-display text-lg font-bold md:leading-8">Or try an example</p>
                        <ul className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 py-0.5 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
                            {EXAMPLES.map(([label, make]) => (
                                <li key={label} className="shrink-0">
                                    <button type="button" onClick={() => setText(make())} className="min-h-11 rounded-md border border-[#a9bab3] px-3.5 text-[0.9375rem] font-medium text-ink hover:border-accent hover:bg-accent-soft">
                                        {label}
                                    </button>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-auto flex items-start gap-2 pt-4 text-[0.9375rem] leading-6 text-muted md:pt-6">
                            <Lock className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" /> Your text stays in your browser. It isn&apos;t sent to us.
                        </p>
                    </>
                )}
            </div>
        </div>
    );
}
