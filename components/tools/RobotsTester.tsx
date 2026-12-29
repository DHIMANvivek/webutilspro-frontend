'use client';

import { useMemo, useState } from 'react';
import { checkRobots, CRAWLERS, parseRobots } from '@/lib/robots';
import { TextField } from '@/components/bench/controls';
import { InputPane, Problem } from '@/components/bench/panes';

const EXAMPLE = `User-agent: *
Disallow: /cart
Disallow: /*?sort=
Allow: /cart/help

User-agent: GPTBot
User-agent: CCBot
Disallow: /

Sitemap: https://example.com/sitemap.xml`;

export default function RobotsTester() {
    const [text, setText] = useState('');
    const [site, setSite] = useState('');
    const [path, setPath] = useState('/cart/help');
    const [own, setOwn] = useState('');
    const [busy, setBusy] = useState(false);
    const [note, setNote] = useState<{ problem?: string; from?: string }>({});

    const robots = useMemo(() => parseRobots(text), [text]);
    const verdicts = useMemo(() => {
        const agents: [string, string][] = own.trim() ? [[own.trim(), 'Your own'], ...CRAWLERS] : CRAWLERS;
        return agents.map(([agent, use]) => ({ agent, use, ...checkRobots(robots, agent, path.trim() || '/') }));
    }, [robots, path, own]);
    const lines = text.split(/\r\n|\r|\n/);

    const load = async () => {
        setBusy(true);
        setNote({});
        try {
            const response = await fetch(`/api/robots?url=${encodeURIComponent(site)}`);
            const data = await response.json();
            if (!response.ok) throw new Error(data.error);
            setText(data.text);
            setNote({ from: data.url });
            // A page address was given, so test that page too.
            const page = new URL(/^https?:/i.test(site) ? site : `https://${site}`);
            if (page.pathname !== '/' && page.pathname !== '/robots.txt') setPath(page.pathname + page.search);
        } catch (error) {
            setNote({ problem: error instanceof Error && !/JSON|fetch/i.test(error.message) ? error.message : 'The file could not be loaded. Paste it instead.' });
        } finally {
            setBusy(false);
        }
    };

    return (
        <div>
            <form onSubmit={(event) => { event.preventDefault(); if (site.trim()) load(); }} className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                <TextField label="Load it from a website" value={site} onChange={setSite} mono inputMode="url" placeholder="example.com" className="flex-1 sm:max-w-md" />
                <button type="submit" disabled={busy || !site.trim()} className="btn-rule">{busy ? 'Loading…' : 'Load robots.txt'}</button>
                {note.from && <p className="self-center break-all text-sm text-mat-text">Loaded from {note.from}</p>}
            </form>
            {note.problem && <div className="wup-sheet mb-4 pt-5"><Problem>{note.problem}</Problem></div>}
            <div className="wup-bench">
                <InputPane label="robots.txt" value={text} onChange={(value) => { setText(value); setNote({}); }} example={EXAMPLE} accept=".txt" placeholder="Paste a robots.txt file" />
                <div className="min-w-0 p-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <TextField label="Page to test" onSheet mono value={path} onChange={setPath} placeholder="/shop/shoes?size=42" />
                        <TextField label="Another crawler" onSheet mono value={own} onChange={setOwn} placeholder="its name (optional)" />
                    </div>
                    <div className="mt-4 overflow-x-auto" aria-live="polite">
                        <table className="wup-table">
                            <thead><tr><th scope="col" className="!pl-0">Crawler</th><th scope="col">May visit</th><th scope="col">Decided by</th></tr></thead>
                            <tbody>
                                {verdicts.map(({ agent, use, allowed, rule }) => (
                                    <tr key={`${agent}-${use}`}>
                                        <th scope="row" className="!pl-0 font-normal"><span className="font-mono text-sm font-bold">{agent}</span><span className="block text-sm leading-5 text-muted">{use}</span></th>
                                        <td><span className={`inline-block rounded px-2 py-0.5 text-sm font-bold ${allowed ? 'bg-accent-soft text-accent-strong' : 'bg-[#fdeceb] text-[#7a1f16]'}`}>{allowed ? 'Yes' : 'Blocked'}</span></td>
                                        <td className="break-words text-sm">{rule ? <>Line {rule.line}: <span className="font-mono">{lines[rule.line - 1]?.trim()}</span></> : <span className="text-muted">No rule fits</span>}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            {(robots.problems.length > 0 || robots.sitemaps.length > 0) && (
                <div className="wup-sheet mt-4 p-5">
                    {robots.problems.length > 0 && (
                        <>
                            <h2 className="font-display text-[1.0625rem] font-bold">Lines to look at</h2>
                            <ul className="mt-2 space-y-1.5 text-[0.9375rem] leading-6">{robots.problems.map(({ line, message }) => <li key={`${line}-${message}`}><span className="wup-mark font-mono text-sm font-bold">Line {line}</span> {message}</li>)}</ul>
                        </>
                    )}
                    {robots.sitemaps.length > 0 && <p className={`break-all text-[0.9375rem] ${robots.problems.length ? 'mt-4' : ''}`}><strong>Sitemaps:</strong> {robots.sitemaps.join(', ')}</p>}
                </div>
            )}
        </div>
    );
}
