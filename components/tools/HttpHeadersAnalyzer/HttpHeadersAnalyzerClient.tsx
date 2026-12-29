'use client';

import { useMemo, useState } from 'react';
import { ArrowRight, Check, Minus, X } from 'lucide-react';
import { auditHeaders, HEADER_MEANINGS, SERVERS } from '@/lib/security-headers';
import { CopyButton, SelectField } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';

interface Report {
    url: string;
    status: number;
    headers: Record<string, string>;
    cookies: string[];
    steps: { url: string; status: number }[];
    upgrades: boolean | null;
}

const LOOK = {
    good: { Icon: Check, colour: 'bg-accent text-white', word: 'Good' },
    weak: { Icon: Minus, colour: 'bg-rule text-ink', word: 'Could be better' },
    missing: { Icon: X, colour: 'bg-[#b42318] text-white', word: 'Missing' },
};
const VERDICT = { A: 'Well protected', B: 'Good, with small gaps', C: 'The basics are there', D: 'Several gaps', E: 'Little protection', F: 'Almost no protection' };

export default function HttpHeadersAnalyzerClient() {
    const [address, setAddress] = useState('');
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState('');
    const [report, setReport] = useState<Report | null>(null);

    const check = async (input: string) => {
        setAddress(input);
        setBusy(true);
        setProblem('');
        try {
            const response = await fetch('/api/analyze-headers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: input }) });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error);
            setReport(data);
        } catch (error) {
            setReport(null);
            setProblem(error instanceof Error && error.message && !/JSON|fetch/i.test(error.message) ? error.message : 'The check could not be done. Try again in a moment.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div>
            <form onSubmit={(event) => { event.preventDefault(); if (address.trim()) check(address); }} className="flex flex-col gap-3 sm:flex-row">
                <label className="sr-only" htmlFor="headers-address">Website</label>
                <input id="headers-address" data-paste="" value={address} onChange={(event) => setAddress(event.target.value)} inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="example.com" className="input-field h-14 flex-1 font-mono text-lg" />
                <button type="submit" disabled={busy || !address.trim()} className="btn-rule h-14 px-8 text-lg">{busy ? 'Checking…' : 'Check'}</button>
            </form>
            <div className="mt-3 flex flex-wrap items-center gap-x-2 text-[0.9375rem] text-mat-text">
                Try
                {['github.com', 'wikipedia.org', 'web.dev'].map((site) => <button key={site} type="button" disabled={busy} onClick={() => check(site)} className="min-h-11 px-1.5 font-mono text-white underline decoration-mat-text underline-offset-4 hover:decoration-rule">{site}</button>)}
            </div>
            <div aria-live="polite" aria-busy={busy}>
                {problem && <div className="wup-sheet mt-4 pt-5"><Problem>{problem}</Problem></div>}
                {report && <Result report={report} />}
            </div>
        </div>
    );
}

function Result({ report }: { report: Report }) {
    const audit = useMemo(() => auditHeaders(report), [report]);
    const [server, setServer] = useState(SERVERS[0][0]);
    const [allShown, setAllShown] = useState(false);
    const fixes = audit.checks.flatMap(({ fix }) => (fix && fix[0] !== 'Set-Cookie' ? [fix] : []));
    const snippet = SERVERS.find(([id]) => id === server)![2](fixes);
    const headers = Object.entries(report.headers).sort(([a], [b]) => a.localeCompare(b));

    return (
        <div className="mt-4 space-y-4">
            <div className="wup-bench md:!grid-cols-[17rem_1fr]">
                <div className="p-6">
                    <p className="font-display text-[7rem] font-extrabold leading-[0.85]">{audit.grade}</p>
                    <p className="mt-4 text-lg font-bold">{VERDICT[audit.grade]}</p>
                    <p className="text-[0.9375rem] text-muted">{audit.score} of 100 points</p>
                    <dl className="mt-5 space-y-3 border-t border-line pt-4 text-[0.9375rem]">
                        <div><dt className="text-sm text-muted">Page checked</dt><dd className="break-all font-mono text-sm">{report.url}</dd></div>
                        <div><dt className="text-sm text-muted">Status</dt><dd className="font-mono">{report.status}</dd></div>
                        {report.upgrades !== null && <div><dt className="text-sm text-muted">http:// address</dt><dd>{report.upgrades ? 'leads to https' : 'stays on http'}</dd></div>}
                    </dl>
                    {report.status >= 400 && <p className="mt-4 rounded-md bg-rule-soft p-3 text-sm leading-5">The website answered with an error page, perhaps because it blocks automatic checks. Its real pages may send other headers.</p>}
                </div>
                <ul className="divide-y divide-line">
                    {audit.checks.map(({ id, name, level, found, points, max }) => {
                        const { Icon, colour, word } = LOOK[level];
                        return (
                            <li key={id} className="flex gap-3.5 px-5 py-4">
                                <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${colour}`}><Icon className="h-4 w-4" aria-hidden="true" /><span className="sr-only">{word}</span></span>
                                <div className="min-w-0 flex-1"><h2 className="font-bold">{name}</h2><p className="break-words text-[0.9375rem] leading-6 text-muted">{found}</p></div>
                                <span className="whitespace-nowrap text-sm tabular-nums text-muted">{points} / {max}</span>
                            </li>
                        );
                    })}
                </ul>
            </div>

            {report.steps.length > 1 && (
                <div className="wup-sheet p-5">
                    <h2 className="font-display text-[1.0625rem] font-bold">Redirects on the way</h2>
                    <ol className="mt-2 space-y-1 font-mono text-sm">
                        {report.steps.map((step) => <li key={step.url} className="flex items-start gap-2"><span className="font-bold">{step.status}</span><ArrowRight className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><span className="break-all">{step.url}</span></li>)}
                    </ol>
                </div>
            )}

            {(fixes.length > 0 || audit.remove.length > 0) && (
                <div className="wup-sheet p-5">
                    {fixes.length > 0 && (
                        <>
                            <div className="flex flex-wrap items-end justify-between gap-4">
                                <SelectField label="Lines to add, for" onSheet value={server} onChange={setServer} options={SERVERS.map(([id, name]) => [id, name] as const)} className="w-full max-w-sm" />
                                <CopyButton text={snippet} label="Copy lines" className="btn-secondary" />
                            </div>
                            <pre className="mt-4 overflow-x-auto whitespace-pre rounded-md bg-rule-soft p-4 font-mono text-sm leading-6" tabIndex={0}>{snippet}</pre>
                        </>
                    )}
                    {audit.remove.length > 0 && (
                        <div className={fixes.length ? 'mt-5' : ''}>
                            <h2 className="font-bold">You can remove</h2>
                            <ul className="mt-1 space-y-1 text-[0.9375rem] leading-6">{audit.remove.map(({ name, why }) => <li key={name}><span className="font-mono font-bold">{name}</span>: {why}</li>)}</ul>
                        </div>
                    )}
                </div>
            )}

            <div className="wup-sheet overflow-x-auto p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-[1.0625rem] font-bold">All {headers.length} headers</h2>
                    <CopyButton text={headers.map(([name, value]) => `${name}: ${value}`).join('\n')} label="Copy all" />
                </div>
                <table className="wup-table mt-1 table-fixed">
                    <colgroup><col className="w-[42%] md:w-[30%]" /><col /></colgroup>
                    <tbody>
                        {(allShown ? headers : headers.slice(0, 12)).map(([name, value]) => (
                            <tr key={name}>
                                <th scope="row" className="font-normal"><span className="break-words font-mono text-sm font-bold">{name}</span>{HEADER_MEANINGS[name] && <span className="block text-sm leading-5 text-muted">{HEADER_MEANINGS[name]}</span>}</th>
                                <td className="break-all font-mono text-sm">{value.length > 600 ? `${value.slice(0, 600)}…` : value}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {headers.length > 12 && <button type="button" onClick={() => setAllShown(!allShown)} className="btn-secondary mt-4">{allShown ? 'Show fewer' : `Show the other ${headers.length - 12}`}</button>}
            </div>
        </div>
    );
}
