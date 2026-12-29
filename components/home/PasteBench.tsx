'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, X } from 'lucide-react';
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
    const router = useRouter();
    const found = useMemo(() => (ready ? detect(text) : null), [ready, text]);

    // Dates are read in the visitor's time zone, so wait until we're in their browser.
    useEffect(() => setReady(true), []);

    const open = (toolId: string) => {
        const steam = text.match(/\/app\/(\d+)/);
        if (toolId === 'steam-region-pricing' && steam) return router.push(`${getTool(toolId).href}?app=${steam[1]}`);
        saveHandoff(toolId, text.trim());
        router.push(getTool(toolId).href);
    };

    const [best, ...others] = found?.toolIds ?? [];

    return (
        <div className="wup-sheet grid md:grid-cols-[1.1fr_1fr]">
            <div className="relative flex flex-col border-b-2 border-dashed border-line md:border-b-0 md:border-r-2">
                <label htmlFor="paste-anything" className="px-5 pt-4 font-display text-lg font-bold md:px-6">Paste anything</label>
                <textarea
                    id="paste-anything"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    spellCheck={false}
                    autoCapitalize="off"
                    placeholder="A token, some JSON, a date, an error, a link…"
                    className="min-h-[8.5rem] w-full flex-1 resize-none bg-transparent px-5 pb-4 pt-2 font-mono text-[0.9375rem] leading-6 text-ink outline-none placeholder:text-slate-500 md:min-h-[15rem] md:px-6"
                />
                {text && (
                    <button type="button" onClick={() => setText('')} className="absolute right-3 top-2.5 flex h-11 items-center gap-1 rounded-md px-2.5 text-sm font-bold text-muted hover:text-ink">
                        <X className="h-4 w-4" /> Clear
                    </button>
                )}
            </div>

            <div className={`flex flex-col p-5 transition-colors md:p-6 ${found ? 'bg-rule-soft' : 'bg-surface'}`} aria-live="polite">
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
                        <p className="font-display text-lg font-bold">Nothing to hand? Try one of these</p>
                        <ul className="mt-3 flex flex-wrap gap-2">
                            {EXAMPLES.map(([label, make]) => (
                                <li key={label}>
                                    <button type="button" onClick={() => setText(make())} className="min-h-11 rounded-md border border-[#a9bab3] px-3.5 text-[0.9375rem] font-medium text-ink hover:border-accent hover:bg-accent-soft">
                                        {label}
                                    </button>
                                </li>
                            ))}
                        </ul>
                        <p className="mt-auto pt-6 text-[0.9375rem] leading-6 text-muted">
                            Your text is read here in your browser. It isn&apos;t sent to us.
                        </p>
                    </>
                )}
            </div>
        </div>
    );
}
