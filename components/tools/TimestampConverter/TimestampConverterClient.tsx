'use client';

import { useEffect, useMemo, useState } from 'react';
import { CopyButton, SelectField, TextField } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';
import { ago, isoIn, localZone, parseTime, UNITS, zoneName, type TimeUnit } from '@/lib/time';

export default function TimestampConverterClient() {
    const [input, setInput] = useState('');
    const [unit, setUnit] = useState<TimeUnit>('auto');
    // The time and the zone belong to the reader, so they are only known in the browser.
    const [now, setNow] = useState<number | null>(null);
    const [home, setHome] = useState('UTC');
    const [zone, setZone] = useState('UTC');

    useEffect(() => {
        const here = localZone();
        setHome(here);
        setZone(here);
        setNow(Date.now());
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);

    const zones = useMemo<[string, string][]>(() => {
        const all = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
        return Array.from(new Set(['UTC', home, zone, ...all.map(zoneName).sort()])).map((name) => [name, `${name.replace(/_/g, ' ')}${name === home && name !== 'UTC' ? ' (yours)' : ''}`]);
    }, [home, zone]);

    const result = useMemo(() => (input.trim() ? parseTime(input, unit, zone) : null), [input, unit, zone]);
    const time = typeof result === 'object' && result ? result.time : null;
    const seconds = now === null ? '' : String(Math.floor(now / 1000));

    const long = (at: number, timeZone: string) => new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(at);
    const rows: [string, string][] = time === null ? [] : [
        [zone === 'UTC' ? 'Date in UTC' : `Date in ${zone.replace(/_/g, ' ')}`, long(time, zone)],
        ...(zone === 'UTC' ? [] : [['Date in UTC', long(time, 'UTC')] as [string, string]]),
        ['Seconds', String(Math.floor(time / 1000))],
        ['Milliseconds', String(Math.floor(time))],
        ['ISO 8601', new Date(time).toISOString()],
        ...(zone === 'UTC' ? [] : [['ISO 8601 with time zone', isoIn(time, zone)] as [string, string]]),
        ['Email and HTTP headers', new Date(time).toUTCString()],
    ];

    return (
        <div>
            <div className="mb-4 flex min-h-[3.25rem] flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-mat-text">Unix time now</span>
                <span className="font-mono text-2xl font-bold tabular-nums text-rule">{seconds || '\u2026'}</span>
                {seconds && (
                    <span className="flex">
                        <CopyButton text={seconds} className="btn-small !text-white hover:!bg-white/10" />
                        <button type="button" onClick={() => setInput(seconds)} className="btn-small !text-white hover:!bg-white/10">Use it</button>
                    </span>
                )}
            </div>
            <div className="wup-bench">
                <div className="space-y-5 p-5">
                    <TextField label="Timestamp or date" onSheet mono paste value={input} onChange={setInput} placeholder="1798761600 or 2027-01-01 09:30" className="[&_input]:h-14 [&_input]:text-lg" />
                    <SelectField label="Time zone" onSheet value={zone} onChange={setZone} options={zones} />
                    <SelectField label="If it is a number, it counts" onSheet value={unit} onChange={(value) => setUnit(value as TimeUnit)} options={UNITS} />
                    <div>
                        <p className="field-label">Try one</p>
                        <div className="flex flex-wrap gap-2">
                            {[['1798761600', 'Seconds'], ['1798761600000', 'Milliseconds'], ['2027-01-01 09:30', 'A date'], ['2147483647', 'The 2038 limit']].map(([value, label]) => (
                                <button key={value} type="button" onClick={() => { setInput(value); setUnit('auto'); }} className="btn-secondary !px-3.5 !py-1.5">{label}</button>
                            ))}
                        </div>
                    </div>
                </div>
                <div className={`p-5 ${time !== null ? 'bg-rule-soft' : ''}`} aria-live="off">
                    {typeof result === 'string' ? <Problem>{result}</Problem> : result && time !== null ? (
                        <>
                            <p className="font-display text-2xl font-extrabold leading-tight">{ago(time, now ?? Date.now())}</p>
                            <p className="mt-1 text-[0.9375rem] text-[#5b5335]">{result.note}.</p>
                            <dl className="mt-4 divide-y divide-ink/10">
                                {rows.map(([label, value]) => (
                                    <div key={label} className="flex items-center justify-between gap-3 py-1.5">
                                        <div className="min-w-0">
                                            <dt className="text-sm text-[#5b5335]">{label}</dt>
                                            <dd className="break-words font-mono text-[0.9375rem]">{value}</dd>
                                        </div>
                                        <CopyButton text={value} label="Copy" />
                                    </div>
                                ))}
                            </dl>
                        </>
                    ) : <p className="text-[0.9375rem] leading-6 text-muted">Type a timestamp to see its date, or a date to see its timestamp.</p>}
                </div>
            </div>
        </div>
    );
}
