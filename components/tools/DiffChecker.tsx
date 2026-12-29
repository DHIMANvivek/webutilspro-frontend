'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { createTwoFilesPatch } from 'diff';
import { compareTexts, foldRows } from '@/lib/diff';
import { CopyButton, SaveButton, Tick } from '@/components/bench/controls';
import { InputPane } from '@/components/bench/panes';

const OLD = `server:
  host: localhost
  port: 80
  timeout: 30s

logging:
  level: info
  file: app.log`;
const NEW = `server:
  host: localhost
  port: 8080
  timeout: 30s
  compress: true

logging:
  level: warn
  file: app.log`;

export default function DiffChecker() {
    const [before, setBefore] = useState('');
    const [after, setAfter] = useState('');
    const [ignoreCase, setIgnoreCase] = useState(false);
    const [ignoreSpaces, setIgnoreSpaces] = useState(false);
    const [showAll, setShowAll] = useState(false);
    const old = useDeferredValue(before);
    const fresh = useDeferredValue(after);

    const rows = useMemo(() => (old || fresh ? compareTexts(old, fresh, { ignoreCase, ignoreSpaces }) : []), [old, fresh, ignoreCase, ignoreSpaces]);
    const added = rows.filter((row) => row.kind === 'added').length;
    const removed = rows.filter((row) => row.kind === 'removed').length;
    const shown = useMemo(() => (showAll ? rows : foldRows(rows)), [rows, showAll]);
    const patch = useMemo(() => (added || removed ? createTwoFilesPatch('old.txt', 'new.txt', old, fresh) : ''), [added, removed, old, fresh]);
    const lines = (count: number) => `${count} ${count === 1 ? 'line' : 'lines'}`;

    const example = () => { setBefore(OLD); setAfter(NEW); };
    const swap = () => { setBefore(after); setAfter(before); };

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-1">
                <Tick checked={ignoreSpaces} onChange={setIgnoreSpaces}>Ignore spaces</Tick>
                <Tick checked={ignoreCase} onChange={setIgnoreCase}>Ignore capitals</Tick>
                <span className="flex gap-1 sm:ml-auto">
                    <button type="button" onClick={example} className="btn-small !text-white hover:!bg-white/10">Example</button>
                    <button type="button" onClick={swap} disabled={!before && !after} className="btn-small !text-white hover:!bg-white/10">Swap sides</button>
                </span>
            </div>
            <div className="wup-bench [&_.wup-field]:md:min-h-[16rem]">
                <InputPane label="Old version" value={before} onChange={setBefore} accept="*" placeholder="Paste the old text, or drop a file" />
                <InputPane label="New version" value={after} onChange={setAfter} accept="*" placeholder="Paste the new text, or drop a file" paste={false} />
            </div>

            {rows.length > 0 && (
                <section className="wup-sheet mt-4" aria-live="polite">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 px-5 pt-2">
                        <h2 className="py-2.5 font-display text-[1.0625rem] font-bold">
                            {added || removed ? <>{lines(added)} added, {lines(removed)} removed</> : 'No differences'}
                        </h2>
                        {patch && (
                            <div className="flex flex-wrap items-center">
                                {rows.length > shown.length || showAll ? <button type="button" onClick={() => setShowAll(!showAll)} className="btn-small">{showAll ? 'Only show changes' : 'Show every line'}</button> : null}
                                <CopyButton text={patch} label="Copy as patch" />
                                <SaveButton text={patch} fileName="changes.patch" />
                            </div>
                        )}
                    </div>
                    {(added > 0 || removed > 0) && (
                        <div className="overflow-x-auto pb-3" tabIndex={0}>
                            <table className="min-w-full border-collapse font-mono text-sm leading-6">
                                <tbody>
                                    {shown.map((row) => (row.kind === 'fold' ? (
                                        <tr key={`fold-${row.at}`}><td colSpan={4} className="bg-canvas px-5 py-1 font-sans text-muted">{lines(row.count)} without changes</td></tr>
                                    ) : (
                                        <tr key={`${row.kind}-${row.from}-${row.to}`} className={row.kind === 'added' ? 'bg-[#dff3e4]' : row.kind === 'removed' ? 'bg-[#fdeceb]' : ''}>
                                            <td className="w-px select-none whitespace-nowrap py-0 pl-5 pr-2 text-right text-muted">{row.from}</td>
                                            <td className="w-px select-none whitespace-nowrap px-2 py-0 text-right text-muted">{row.to}</td>
                                            <td className="w-px select-none px-2 py-0 font-bold"><span aria-hidden="true">{row.kind === 'added' ? '+' : row.kind === 'removed' ? '−' : ''}</span><span className="sr-only">{row.kind === 'same' ? '' : row.kind}</span></td>
                                            <td className="whitespace-pre-wrap break-words py-0 pr-5">
                                                {row.parts.map((part, index) => (part.marked
                                                    ? <mark key={index} className={`rounded-sm text-ink ${row.kind === 'added' ? 'bg-[#9fdcb0]' : 'bg-[#f6b8b1]'}`}>{part.text}</mark>
                                                    : <span key={index}>{part.text}</span>))}
                                                {row.parts.every((part) => !part.text) && '\u00a0'}
                                            </td>
                                        </tr>
                                    )))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}
