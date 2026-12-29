'use client';

import { useMemo, useState } from 'react';
import { duration, GitError, loadHistory, readLog, report, RULES, type History, type Report, type Rule } from '@/lib/git-report';
import { Choice } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const percent = (share: number) => `${Math.round(share * 100)}%`;
const day = (time: number) => new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const words = (score: number) => (score >= 90 ? 'Very clear' : score >= 80 ? 'Clear' : score >= 65 ? 'Mostly clear' : score >= 45 ? 'Often unclear' : 'Hard to follow');

export default function GitInsights() {
    const [mode, setMode] = useState<'project' | 'log'>('project');
    const [address, setAddress] = useState('');
    const [log, setLog] = useState('');
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState('');
    const [history, setHistory] = useState<History | null>(null);

    const load = async (text: string) => {
        setAddress(text);
        setProblem('');
        setBusy(true);
        try { setHistory(await loadHistory(text)); } catch (error) { setHistory(null); setProblem(error instanceof GitError ? error.message : 'This project could not be read. Try again in a moment.'); }
        setBusy(false);
    };
    const read = (text: string) => {
        setLog(text);
        setProblem('');
        if (!text.trim()) return setHistory(null);
        try { setHistory(readLog(text)); } catch (error) { setHistory(null); setProblem((error as Error).message); }
    };

    return (
        <div>
            <div className="mb-4"><Choice label="Where the history comes from" value={mode} onChange={(value) => { setMode(value); setHistory(null); setProblem(''); }} options={[['project', 'A public project'], ['log', 'My own git log']]} /></div>
            {mode === 'project' ? (
                <>
                    <form onSubmit={(event) => { event.preventDefault(); if (address.trim()) load(address); }} className="flex flex-col gap-3 sm:flex-row">
                        <label className="sr-only" htmlFor="git-project">Project</label>
                        <input id="git-project" data-paste="" value={address} onChange={(event) => setAddress(event.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="owner/name or a GitHub or GitLab address" className="input-field h-14 flex-1 font-mono text-lg" />
                        <button type="submit" disabled={busy || !address.trim()} className="btn-rule h-14 px-8 text-lg">{busy ? 'Reading…' : 'Read history'}</button>
                    </form>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 text-[0.9375rem] text-mat-text">
                        Try
                        {['git/git', 'facebook/react', 'gitlab.com/inkscape/inkscape'].map((name) => <button key={name} type="button" disabled={busy} onClick={() => load(name)} className="min-h-11 px-1.5 font-mono text-white underline decoration-mat-text underline-offset-4 hover:decoration-rule">{name}</button>)}
                    </div>
                </>
            ) : (
                <div className="wup-sheet p-5">
                    <label htmlFor="git-log" className="font-display text-[1.0625rem] font-bold">Output of git log</label>
                    <p className="mt-1 text-[0.9375rem] leading-6 text-muted">Run <code className="rounded bg-canvas px-1.5 py-0.5 text-ink">git log -200</code> in your project and paste what it prints. It is read in your browser and not sent anywhere, so private projects are fine.</p>
                    <textarea id="git-log" value={log} onChange={(event) => read(event.target.value)} spellCheck={false} placeholder={'commit 3f2a9c1…\nAuthor: Ada\nDate:   Mon Mar 2 10:14:03 2026 +0100\n\n    Add search to the order list'} className="textarea-field mt-3 min-h-[12rem] font-mono text-sm leading-6" />
                </div>
            )}
            <div aria-live="polite" aria-busy={busy}>
                {problem && <div className="wup-sheet mt-4 pt-5"><Problem>{problem}</Problem></div>}
                {history && <Result history={history} />}
            </div>
        </div>
    );
}

/** A labelled bar. All bars on this page show amounts, so they share one colour. */
function Bar({ label, value, max, text }: { label: string; value: number; max: number; text: string }) {
    return (
        <div className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3 py-1 text-[0.9375rem]">
            <span className="truncate" title={label}>{label}</span>
            <span className="h-3"><span className="block h-3 rounded-r-[4px] bg-accent" style={{ width: `${max ? Math.max((value / max) * 100, value ? 1 : 0) : 0}%` }} aria-hidden="true" /></span>
            <span className="tabular-nums text-muted">{text}</span>
        </div>
    );
}

function Result({ history }: { history: History }) {
    const result: Report = useMemo(() => report(history), [history]);
    const [only, setOnly] = useState<Rule | 'all' | 'broken'>('broken');
    const [shown, setShown] = useState(25);
    const list = result.commits.filter(({ broken }) => (only === 'all' ? true : only === 'broken' ? broken.length > 0 : broken.includes(only)));
    const { pulls } = result;
    const busiest = Math.max(...result.days);

    if (!result.total) return <div className="wup-sheet mt-4 p-5"><p>There is nothing to score. All of these commits ({history.commits.length}) are merges or were made by bots.</p></div>;
    return (
        <div className="mt-4 space-y-4">
            <div className="wup-bench md:!grid-cols-[17rem_1fr]">
                <div className="p-6">
                    <p className="break-words font-bold">{history.link ? <a href={history.link} target="_blank" rel="noopener noreferrer" className="underline decoration-line decoration-2 underline-offset-4 hover:decoration-accent">{history.name}</a> : history.name}</p>
                    <p className="mt-3 font-display text-[5.5rem] font-extrabold leading-[0.9] tabular-nums">{result.score}</p>
                    <p className="mt-2 text-lg font-bold">{words(result.score)}</p>
                    <p className="mt-1 text-[0.9375rem] leading-6 text-muted">out of 100, from {result.total} commit messages written by people{result.from && result.to ? `, ${day(result.from)} to ${day(result.to)}` : ''}</p>
                </div>
                <div className="p-6">
                    <h2 className="font-display text-[1.0625rem] font-bold">Of these messages</h2>
                    <ul className="mt-2 divide-y divide-line">
                        {result.rules.map(({ rule, share }) => (
                            <li key={rule} className="flex flex-wrap items-baseline gap-x-3 py-2.5">
                                <span className="w-14 font-display text-xl font-extrabold tabular-nums">{percent(share)}</span>
                                <span className="font-bold">{RULES[rule].good}</span>
                                <span className="w-full pl-[4.25rem] text-[0.9375rem] leading-6 text-muted">{RULES[rule].help}</span>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-3 text-[0.9375rem] leading-6 text-muted">{percent(result.body)} also explain more below the first line, and {percent(result.conventional)} follow the Conventional Commits style (feat:, fix:). Both are a matter of taste and don&apos;t change the score.</p>
                </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                {pulls && (
                    <section className="wup-sheet p-5">
                        <h2 className="font-display text-[1.0625rem] font-bold">Half of the {pulls.word} are merged within {duration(pulls.wait)}</h2>
                        <p className="mb-3 mt-1 text-[0.9375rem] leading-6 text-muted">Of the {pulls.merged + pulls.dropped} closed last, {pulls.merged} were merged and {pulls.dropped} were not.</p>
                        {pulls.merged > 0 && pulls.steps.map(({ label, count }) => <Bar key={label} label={label} value={count} max={Math.max(...pulls.steps.map((step) => step.count))} text={String(count)} />)}
                        {pulls.open.length > 0 && (
                            <>
                                <h3 className="mt-5 font-bold">{pulls.openMore ? 'More than 100' : pulls.open.length} are open. Waiting longest:</h3>
                                <ul className="mt-1.5 space-y-1.5 text-[0.9375rem] leading-6">
                                    {pulls.open.slice(0, 4).map((pull) => <li key={pull.number} className="flex gap-3"><span className="shrink-0 text-muted">{duration((Date.now() - Date.parse(pull.opened)) / 3_600_000)}</span><a href={pull.link} target="_blank" rel="noopener noreferrer" className="min-w-0 truncate underline decoration-line underline-offset-4 hover:decoration-accent">{pull.title}</a></li>)}
                                </ul>
                            </>
                        )}
                    </section>
                )}
                {result.authors.length > 0 && (
                    <section className="wup-sheet p-5">
                        <h2 className="font-display text-[1.0625rem] font-bold">{result.authors.length === 1 ? 'One person wrote all of it' : result.half === 1 ? 'One person wrote half of these commits' : `${result.half} of ${result.authors.length} people wrote half of these commits`}</h2>
                        <p className="mb-3 mt-1 text-[0.9375rem] leading-6 text-muted">Merges are counted here too ({result.merges}){result.bots ? `, and commits by bots are left out (${result.bots})` : ''}.</p>
                        {result.authors.slice(0, 8).map(([name, count]) => <Bar key={name} label={name} value={count} max={result.authors[0][1]} text={String(count)} />)}
                    </section>
                )}
                {busiest > 0 && (
                    <section className="wup-sheet p-5">
                        <h2 className="font-display text-[1.0625rem] font-bold">Commits by weekday</h2>
                        <p className="mb-3 mt-1 text-[0.9375rem] leading-6 text-muted">{percent((result.days[5] + result.days[6]) / result.days.reduce((sum, number) => sum + number, 0))} were written on a weekend, in UTC.</p>
                        {DAYS.map((name, index) => <Bar key={name} label={name} value={result.days[index]} max={busiest} text={String(result.days[index])} />)}
                    </section>
                )}
            </div>

            <section className="wup-sheet p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-[1.0625rem] font-bold">Messages</h2>
                    <select value={only} onChange={(event) => { setOnly(event.target.value as typeof only); setShown(25); }} aria-label="Which messages to show" className="input-field w-full sm:w-80">
                        <option value="broken">All that could be clearer</option>
                        {(Object.keys(RULES) as Rule[]).map((rule) => <option key={rule} value={rule}>{RULES[rule].bad}</option>)}
                        <option value="all">Every message</option>
                    </select>
                </div>
                <ul className="mt-2 divide-y divide-line">
                    {list.slice(0, shown).map((commit) => (
                        <li key={commit.id} className="grid gap-x-4 py-2.5 sm:grid-cols-[3rem_1fr]">
                            <span className="font-display text-lg font-extrabold tabular-nums">{commit.score}</span>
                            <div className="min-w-0">
                                <p className="break-words font-mono text-[0.9375rem] leading-6">{commit.link ? <a href={commit.link} target="_blank" rel="noopener noreferrer" className="hover:underline">{commit.subject}</a> : commit.subject}</p>
                                {commit.broken.length > 0 && <p className="text-sm leading-6 text-muted">{commit.broken.map((rule) => RULES[rule].bad).join(', ')}</p>}
                            </div>
                        </li>
                    ))}
                </ul>
                {!list.length && <p className="py-4 text-[0.9375rem] text-muted">None.</p>}
                {list.length > shown && <button type="button" onClick={() => setShown(shown + 50)} className="btn-secondary mt-3">Show more ({list.length - shown} left)</button>}
            </section>
        </div>
    );
}
