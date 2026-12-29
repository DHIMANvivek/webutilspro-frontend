'use client';

import { CopyButton } from './controls';
import { Problem } from './panes';

interface InboxHeadProps {
    address: string;
    label: string;
    state: 'idle' | 'busy' | 'live' | 'offline';
    problem: string;
    start: string;
    about: string;
    onCreate: () => void;
    children?: React.ReactNode;
}

/** The address strip on top of the webhook and telemetry tools, or the button that creates one. */
export default function InboxHead({ address, label, state, problem, start, about, onCreate, children }: InboxHeadProps) {
    return (
        <div className="wup-sheet p-5 md:p-6">
            {address ? (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-x-4">
                        <h2 className="font-display text-[1.0625rem] font-bold">{label}</h2>
                        <p className="flex items-center gap-2 text-sm text-muted" aria-live="polite">
                            <span className={`h-2.5 w-2.5 rounded-full ${state === 'live' ? 'bg-[#2f9e5b]' : 'bg-rule'}`} aria-hidden="true" />
                            {state === 'live' ? 'Listening' : 'Connecting…'}
                        </p>
                    </div>
                    <div className="mt-2 flex flex-col gap-2 rounded-md bg-rule-soft py-1.5 pl-4 pr-2 sm:flex-row sm:items-center">
                        <span className="min-w-0 flex-1 break-all py-1 font-mono text-[0.9375rem] font-bold">{address}</span>
                        <CopyButton text={address} label="Copy address" />
                    </div>
                    {children}
                </>
            ) : (
                <div className="flex flex-col items-start gap-5 md:flex-row md:items-center md:justify-between">
                    <p className="max-w-xl text-[1.0625rem] leading-7">{about}</p>
                    <button type="button" onClick={onCreate} disabled={state === 'busy'} className="btn-primary shrink-0 !px-7 !py-3.5 !text-lg">{state === 'busy' ? 'One moment…' : start}</button>
                </div>
            )}
            {problem && <div className="-mx-5 mt-4 -mb-4"><Problem>{problem}</Problem></div>}
        </div>
    );
}

export const timeOf = (date: string) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(date));
export const dayOf = (date: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(date));

/** Names and values, with a button that copies them all. */
export function Pairs({ title, rows }: { title: string; rows: [string, string][] }) {
    if (!rows.length) return null;
    return (
        <div className="mt-5">
            <div className="flex items-center justify-between"><h3 className="font-bold">{title}</h3><CopyButton text={rows.map(([name, value]) => `${name}: ${value}`).join('\n')} /></div>
            <table className="wup-table table-fixed border-t border-line">
                <colgroup><col className="w-[38%]" /><col /></colgroup>
                <tbody>{rows.map(([name, value], index) => <tr key={index}><th scope="row" className="!pl-0 break-words font-mono text-sm">{name}</th><td className="break-all font-mono text-sm">{value}</td></tr>)}</tbody>
            </table>
        </div>
    );
}
