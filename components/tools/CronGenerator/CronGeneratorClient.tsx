'use client';

import { useEffect, useMemo, useState } from 'react';
import { describeCron, nextRuns, parseCron } from '@/lib/cron';
import { localZone } from '@/lib/time';
import { CopyButton, SelectField, TextField, Tick } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';

type Every = 'minutes' | 'hour' | 'day' | 'week' | 'month';

const EVERY: [Every, string][] = [['minutes', 'Every few minutes'], ['hour', 'Every hour'], ['day', 'Every day'], ['week', 'On certain weekdays'], ['month', 'Once a month']];
const DAYS: [number, string][] = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];
const two = (n: number) => String(n).padStart(2, '0');
const numbers = (from: number, to: number, text: (n: number) => string = String): [string, string][] => Array.from({ length: to - from + 1 }, (_, i) => [String(from + i), text(from + i)]);
const ORDINAL = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n > 10 && n < 14 ? 0 : n % 10] ?? 'th'}`;

const PRESETS: [string, string][] = [
    ['*/5 * * * *', 'Every 5 minutes'], ['0 * * * *', 'Every hour'], ['30 4 * * *', 'Every night at 4:30'], ['0 9 * * 1-5', 'Weekdays at 9:00'],
    ['0 9-17 * * 1-5', 'Hourly in office hours'], ['0 0 1 * *', 'First of the month'], ['0 6 1 1,4,7,10 *', 'Each quarter'],
];

/** A crontab follows the clock of its computer. The other two have to be told which clock you mean. */
const WRAPPERS: [string, (line: string, zone: string) => string][] = [
    ['Crontab line', (line) => `${line} /path/to/command`],
    ['GitHub Actions', (line, zone) => `on:\n  schedule:\n    - cron: '${line}'${zone === 'UTC' ? '' : `\n      timezone: '${zone}'`}`],
    ['Kubernetes CronJob', (line, zone) => `spec:\n  schedule: "${line}"\n  timeZone: "${zone === 'UTC' ? 'Etc/UTC' : zone}"`],
];

export default function CronGeneratorClient() {
    const [line, setLine] = useState('0 9 * * 1-5');
    const [every, setEvery] = useState<Every>('week');
    const [step, setStep] = useState('5');
    const [hour, setHour] = useState('9');
    const [minute, setMinute] = useState('0');
    const [days, setDays] = useState([1, 2, 3, 4, 5]);
    const [monthDay, setMonthDay] = useState('1');
    const [utc, setUtc] = useState(false);
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    /** Writes the line from the menus. Called with the one setting that just changed. */
    const build = (change: Partial<{ every: Every; step: string; hour: string; minute: string; days: number[]; monthDay: string }>) => {
        const all = { every, step, hour, minute, days, monthDay, ...change };
        setEvery(all.every); setStep(all.step); setHour(all.hour); setMinute(all.minute); setDays(all.days); setMonthDay(all.monthDay);
        const sorted = [...all.days].sort((a, b) => a - b);
        const isRun = sorted.length > 2 && sorted.every((day, i) => !i || day === sorted[i - 1] + 1);
        const weekdays = sorted.length === 7 || !sorted.length ? '*' : isRun ? `${sorted[0]}-${sorted[sorted.length - 1]}` : sorted.join(',');
        setLine({
            minutes: `*/${all.step} * * * *`,
            hour: `${all.minute} * * * *`,
            day: `${all.minute} ${all.hour} * * *`,
            week: `${all.minute} ${all.hour} * * ${weekdays}`,
            month: `${all.minute} ${all.hour} ${all.monthDay} * *`,
        }[all.every]);
    };

    const cron = useMemo(() => parseCron(line), [line]);
    const isValid = typeof cron !== 'string';
    const runs = useMemo(() => (mounted && typeof cron !== 'string' ? nextRuns(cron, 5, new Date(), utc) : []), [cron, mounted, utc]);
    const zone = utc || !mounted ? 'UTC' : localZone();
    const format = (date: Date) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);

    return (
        <div>
            <div className="wup-bench">
                <div className="space-y-5 p-5">
                    <SelectField label="How often" onSheet value={every} onChange={(value) => build({ every: value as Every })} options={EVERY} />
                    {every === 'minutes' && <SelectField label="Minutes between runs" onSheet value={step} onChange={(value) => build({ step: value })} options={[2, 5, 10, 15, 20, 30].map((n) => [String(n), `${n} minutes`])} />}
                    {every === 'hour' && <SelectField label="At this minute" onSheet value={minute} onChange={(value) => build({ minute: value })} options={numbers(0, 59, (n) => `:${two(n)}`)} />}
                    {every === 'month' && <SelectField label="On this day" onSheet value={monthDay} onChange={(value) => build({ monthDay: value })} options={numbers(1, 31, ORDINAL)} hint={Number(monthDay) > 28 ? 'Months without this day are skipped.' : undefined} />}
                    {every === 'week' && (
                        <fieldset>
                            <legend className="field-label">On these days</legend>
                            <div className="flex flex-wrap gap-1.5">
                                {DAYS.map(([day, name]) => (
                                    <label key={day} className="cursor-pointer">
                                        <input type="checkbox" className="peer sr-only" checked={days.includes(day)} onChange={() => build({ days: days.includes(day) ? days.filter((other) => other !== day) : [...days, day] })} />
                                        <span className="flex h-11 min-w-12 items-center justify-center rounded-md bg-accent-soft px-2 text-[0.9375rem] font-bold peer-checked:bg-mat peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">{name}</span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                    )}
                    {(every === 'day' || every === 'week' || every === 'month') && (
                        <label className="block">
                            <span className="field-label">At this time</span>
                            <input type="time" value={`${two(Number(hour))}:${two(Number(minute))}`} onChange={(event) => { const [h, m] = event.target.value.split(':'); if (m !== undefined) build({ hour: String(Number(h)), minute: String(Number(m)) }); }} className="input-field h-11 w-auto py-0 font-mono" />
                        </label>
                    )}
                    <div>
                        <p className="field-label">Or start from one of these</p>
                        <div className="flex flex-wrap gap-2">
                            {PRESETS.map(([value, label]) => <button key={value} type="button" onClick={() => setLine(value)} className="btn-secondary !px-3.5 !py-1.5 !font-medium">{label}</button>)}
                        </div>
                    </div>
                </div>
                <div className={`p-5 ${isValid ? 'bg-rule-soft' : ''}`}>
                    <div className="flex items-end gap-1">
                        <TextField label="Cron schedule" onSheet mono paste value={line} onChange={setLine} className="flex-1 [&_input]:h-14 [&_input]:text-xl [&_input]:font-bold" />
                        <CopyButton text={isValid ? line.trim() : ''} className="btn-small mb-1.5" />
                    </div>
                    <div className="mt-4" aria-live="polite">
                        {typeof cron === 'string' ? <div className="-mx-5"><Problem>{cron}</Problem></div> : <p className="font-display text-2xl font-extrabold leading-tight">{describeCron(cron)}</p>}
                    </div>
                    {isValid && mounted && (
                        <>
                            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4">
                                <h2 className="font-display text-[1.0625rem] font-bold">Next runs, in your time</h2>
                                <Tick onSheet checked={utc} onChange={setUtc}>The server runs on UTC</Tick>
                            </div>
                            {runs.length ? (
                                <ol className="divide-y divide-ink/10 font-mono text-[0.9375rem]">
                                    {runs.map((run) => <li key={run.getTime()} className="py-1.5">{format(run)}</li>)}
                                </ol>
                            ) : <p className="text-[0.9375rem]">It never runs. That day doesn&apos;t exist in the months you chose.</p>}
                        </>
                    )}
                </div>
            </div>
            {isValid && (
                <div className="mt-4 grid gap-4 lg:grid-cols-3">
                    {WRAPPERS.map(([name, wrap]) => (
                        <div key={name} className="wup-sheet p-4">
                            <div className="flex items-center justify-between"><h2 className="font-display font-bold">{name}</h2><CopyButton text={wrap(line.trim(), zone)} /></div>
                            <pre className="overflow-x-auto font-mono text-sm leading-6" tabIndex={0}>{wrap(line.trim(), zone)}</pre>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
