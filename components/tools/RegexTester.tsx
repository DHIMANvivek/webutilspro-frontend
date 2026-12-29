'use client';

import { useEffect, useMemo, useState } from 'react';
import { runRegex, type RegexRun } from '@/lib/regex-worker';
import { CopyButton, TextField, Tick } from '@/components/bench/controls';
import { InputPane, Problem } from '@/components/bench/panes';

const FLAGS: [string, string][] = [['g', 'Find all'], ['i', 'Ignore capitals'], ['m', '^ and $ match every line'], ['s', 'Dot matches line breaks'], ['u', 'Unicode']];

const PATTERNS: [string, string, string, string][] = [
    ['Email', String.raw`[\w.+-]+@[a-z\d-]+(?:\.[a-z\d-]+)+`, 'gi', 'Write to ana.silva+news@example.com or help@shop.example.co.uk, not to @ana.'],
    ['Date', String.raw`(?<year>\d{4})-(?<month>0[1-9]|1[0-2])-(?<day>0[1-9]|[12]\d|3[01])`, 'g', 'Ordered 2026-12-29, sent 2027-01-04. 2026-13-40 is not a date.'],
    ['Link', String.raw`https?:\/\/[^\s<>"')\]]+`, 'g', 'See https://example.com/a?b=1 and (http://test.example/page).'],
    ['Price', String.raw`([€$£₹])\s?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)`, 'g', 'From €12.50 to ₹1,299.00, or $ 5 on sale.'],
    ['IPv4', String.raw`\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b`, 'g', '10.0.0.1 answered, 203.0.113.42 did not, 999.1.1.1 is not an address.'],
    ['Hex colour', String.raw`#(?:[\da-f]{3}){1,2}\b`, 'gi', 'color: #0f5147; border: 1px solid #FC1; id="#12"'],
    ['Repeated word', String.raw`\b(\w+)\s+\1\b`, 'gi', 'This is is a test. The the cat sat.'],
];

const SHOWN = 100;

export default function RegexTester() {
    const [pattern, setPattern] = useState(PATTERNS[1][1]);
    const [flags, setFlags] = useState('g');
    const [text, setText] = useState(PATTERNS[1][3]);
    const [replacing, setReplacing] = useState(false);
    const [replacement, setReplacement] = useState('$<day>.$<month>.$<year>');
    const [run, setRun] = useState<RegexRun | null>(null);
    const [problem, setProblem] = useState('');

    useEffect(() => {
        let stale = false;
        if (!pattern || !text) { setRun(null); setProblem(''); return; }
        const timer = setTimeout(async () => {
            try {
                // Checks the pattern here first, because errors from a worker lose their wording in some browsers.
                new RegExp(pattern, flags);
                const result = await runRegex({ pattern, flags, text, replacement: replacing ? replacement : null });
                if (stale || result === 'cancelled') return;
                setRun(result === 'slow' ? null : result);
                setProblem(result === 'slow' ? 'Stopped after one second. This pattern can try a huge number of combinations, usually because of a repeat inside a repeat, such as (a+)+. On a server, one long text could keep it busy for hours.' : '');
            } catch (error) {
                if (stale) return;
                setRun(null);
                setProblem((error as Error).message.replace(/^Invalid regular expression: /, '').replace(/^\/.*\/\w*: /s, '').replace(/\.?$/, '.'));
            }
        }, 60);
        return () => { stale = true; clearTimeout(timer); };
    }, [pattern, flags, text, replacing, replacement]);

    const pieces = useMemo(() => {
        if (!run) return [{ text, hit: -1 }];
        const list: { text: string; hit: number }[] = [];
        let at = 0;
        run.matches.forEach((match, hit) => {
            if (match.at > at) list.push({ text: text.slice(at, match.at), hit: -1 });
            if (match.text) list.push({ text: match.text, hit });
            at = match.at + match.text.length;
        });
        list.push({ text: text.slice(at), hit: -1 });
        return list;
    }, [run, text]);

    const toggle = (flag: string) => setFlags(flags.includes(flag) ? flags.replace(flag, '') : FLAGS.map(([id]) => id).filter((id) => id === flag || flags.includes(id)).join(''));
    const count = run?.matches.length ?? 0;
    const literal = `/${pattern.replace(/(^|[^\\])\//g, '$1\\/')}/${flags}`;

    return (
        <div>
            <div className="wup-sheet p-5">
                <label htmlFor="regex-pattern" className="field-label">Pattern</label>
                <div className="flex items-center rounded-md border border-[#a9bab3] bg-surface pl-3 font-mono text-lg focus-within:border-accent">
                    <span className="text-muted" aria-hidden="true">/</span>
                    <input id="regex-pattern" value={pattern} onChange={(event) => setPattern(event.target.value)} spellCheck={false} autoCapitalize="off" autoCorrect="off" className="h-14 min-w-0 flex-1 bg-transparent px-1 outline-none" placeholder="\d+" />
                    <span className="text-muted" aria-hidden="true">/{flags}</span>
                    <CopyButton text={pattern ? literal : ''} className="btn-small ml-1" />
                </div>
                <div className="mt-2 flex flex-wrap gap-x-6">{FLAGS.map(([flag, label]) => <Tick key={flag} onSheet checked={flags.includes(flag)} onChange={() => toggle(flag)}><span className="font-mono font-bold">{flag}</span> {label}</Tick>)}</div>
                <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    <span className="mr-1 text-sm font-bold">Start from</span>
                    {PATTERNS.map(([name, source, itsFlags, sample]) => <button key={name} type="button" onClick={() => { setPattern(source); setFlags(itsFlags); setText(sample); }} className="btn-secondary !px-3 !py-1.5 !font-medium">{name}</button>)}
                </div>
            </div>

            <div className="wup-bench mt-4 [&_.wup-field]:md:min-h-[14rem]">
                <InputPane label="Text to search" value={text} onChange={setText} accept="*" placeholder="Paste some text" />
                <div className="wup-pane">
                    <div className="wup-pane-head"><h2 className="py-2.5 font-display text-[1.0625rem] font-bold">{run ? `${run.more ? 'More than ' : ''}${count.toLocaleString('en')} ${count === 1 ? 'match' : 'matches'}` : 'Matches'}</h2></div>
                    <div aria-live="polite">
                        {problem ? <Problem>{problem}</Problem> : (
                            <div className="max-h-[60vh] overflow-auto whitespace-pre-wrap break-words px-5 pb-5 pt-1 font-mono text-[0.9375rem] leading-7">
                                {pieces.map((piece, index) => (piece.hit < 0 ? <span key={index}>{piece.text}</span> : <mark key={index} className={`rounded-sm text-ink ${piece.hit % 2 ? 'bg-[#ffe384]' : 'bg-rule'}`}>{piece.text}</mark>))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {run && count > 0 && run.matches[0].groups.length > 0 && (
                <div className="wup-sheet mt-4 overflow-x-auto p-5" tabIndex={0}>
                    <table className="wup-table">
                        <thead><tr><th scope="col">Match</th>{run.matches[0].groups.map(([name]) => <th key={name} scope="col">{/^\d+$/.test(name) ? `Group ${name}` : name}</th>)}<th scope="col" className="num">Position</th></tr></thead>
                        <tbody className="font-mono text-sm">
                            {run.matches.slice(0, SHOWN).map((match, index) => <tr key={index}><td>{match.text}</td>{match.groups.map(([name, value]) => <td key={name}>{value ?? <span className="font-sans text-muted">empty</span>}</td>)}<td className="num">{match.at}</td></tr>)}
                        </tbody>
                    </table>
                    {count > SHOWN && <p className="mt-2 text-sm text-muted">The first {SHOWN} are listed.</p>}
                </div>
            )}

            <div className="wup-sheet mt-4 p-5">
                <Tick onSheet checked={replacing} onChange={setReplacing}>Replace the matches</Tick>
                {replacing && (
                    <div className="mt-2 grid gap-5 lg:grid-cols-2">
                        <TextField label="With" onSheet mono value={replacement} onChange={setReplacement} hint="$1 is the first group, $<name> a named one, $& the whole match" />
                        <div className="rounded-md bg-rule-soft p-4">
                            <div className="flex items-center justify-between"><h2 className="font-bold">Result</h2><CopyButton text={run?.replaced ?? ''} /></div>
                            <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words font-mono text-sm leading-6">{run?.replaced}</pre>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
