'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { combine, ENTRIES, openDoors, Rules } from '@/lib/visa';
import { countryName } from '@/lib/world';
import { Choice, SelectField } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';
import WorldMap from '@/components/bench/WorldMap';

interface Overview { doors: Record<string, number>; updated: string | null; here: string | null }

const get = async (query: string) => {
    const response = await fetch(`/api/passport/data${query}`);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error ?? 'The visa data could not be loaded. Try again in a moment.');
    return data;
};

export default function PassportMap() {
    const [overview, setOverview] = useState<Overview | null>(null);
    const [rules, setRules] = useState<Record<string, Rules>>({});
    const [first, setFirst] = useState('');
    const [second, setSecond] = useState('');
    const [how, setHow] = useState<'either' | 'both'>('either');
    const [query, setQuery] = useState('');
    const [picked, setPicked] = useState('');
    const [problem, setProblem] = useState('');

    useEffect(() => {
        get('').then((data: Overview) => { setOverview(data); setFirst(data.here && data.doors[data.here] !== undefined ? data.here : 'US'); }).catch((error) => setProblem(error.message));
    }, []);

    useEffect(() => {
        [first, second].filter((code) => code && !rules[code]).forEach((code) => {
            get(`?code=${code}`).then((data) => setRules((all) => ({ ...all, [code]: data.rules }))).catch((error) => setProblem(error.message));
        });
    }, [first, second, rules]);

    const passports = useMemo(() => Object.keys(overview?.doors ?? {}).map((code) => [code, countryName(code)] as [string, string]).sort(([, a], [, b]) => a.localeCompare(b, 'en')), [overview]);
    const shown = useMemo(() => {
        if (!rules[first]) return null;
        return second && rules[second] ? combine(rules[first], rules[second], [first, second], how) : rules[first];
    }, [first, second, how, rules]);

    const homes = useMemo(() => new Set([first, second]), [first, second]);
    const colour = useCallback((code: string) => (homes.has(code) ? '#ffffff' : ENTRIES.find(([entry]) => entry === shown?.[code]?.[0])?.[2] ?? '#2c6659'), [shown, homes]);
    const say = useCallback((code: string) => {
        const rule = shown?.[code];
        if (!rule) return homes.has(code) ? 'home' : 'no data';
        const text = ENTRIES.find(([entry]) => entry === rule[0])![1];
        return rule[1] ? `${text}, up to ${rule[1]} days` : text;
    }, [shown, homes]);

    const doors = shown ? openDoors(shown) : 0;
    const better = overview && !second ? Object.values(overview.doors).filter((count) => count > doors).length + 1 : null;
    const wanted = query.trim().toLowerCase();
    const list = shown ? Object.keys(shown).map((code) => [code, countryName(code)]).filter(([, name]) => name.toLowerCase().includes(wanted)).sort(([, a], [, b]) => a.localeCompare(b, 'en')) : [];

    return (
        <div>
            <div className="flex flex-wrap items-end gap-4">
                <SelectField label="Your passport" value={first} onChange={setFirst} options={passports} className="w-full sm:w-64" />
                <SelectField label="Second passport" value={second} onChange={setSecond} options={[['', 'None'], ...passports.filter(([code]) => code !== first)]} className="w-full sm:w-64" />
                {second && <Choice label="Who travels" options={[['either', 'One person has both'], ['both', 'Two people together']]} value={how} onChange={setHow} />}
            </div>

            {problem && <div className="wup-sheet mt-4 pt-5"><Problem>{problem}</Problem></div>}

            <div aria-live="polite" className="mt-6 min-h-[4.5rem]">
                {shown && (
                    <p className="font-display text-xl font-bold leading-snug md:text-2xl">
                        {second && how === 'both' ? 'Together you can' : 'You can'} go to <span className="rounded-sm bg-rule px-1.5 text-ink">{doors} places</span> without applying for a visa first.
                        {better && <span className="mt-1 block font-sans text-[1.0625rem] font-normal text-mat-text">That is rank {better} of the {passports.length} passports in this data.</span>}
                    </p>
                )}
            </div>

            <div className="mt-2"><WorldMap label="Map of the world, coloured by what you need to enter each country. The list below holds the same information." colour={colour} note={say} onPick={setPicked} /></div>
            <p className="min-h-7 text-center text-[1.0625rem]" aria-live="polite">{picked ? <><strong>{countryName(picked)}</strong>: {say(picked)}</> : <span className="text-mat-text">Point at a country, or tap it.</span>}</p>

            {shown && (
                <div className="wup-sheet mt-4">
                    <div className="flex items-center gap-3 border-b border-line px-5"><Search className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a country" aria-label="Find a country" className="h-14 w-full bg-transparent text-[1.0625rem] outline-none placeholder:text-slate-500" /></div>
                    {ENTRIES.map(([entry, name, fill, about]) => {
                        const rows = list.filter(([code]) => shown[code][0] === entry);
                        if (!rows.length) return null;
                        return (
                            <section key={entry} className="grid gap-x-8 gap-y-3 border-b border-line px-5 py-5 last:border-0 md:grid-cols-[13rem_1fr]">
                                <div>
                                    <h2 className="flex items-center gap-2.5 font-display text-lg font-bold"><span className="h-4 w-4 shrink-0 rounded-full border border-ink/25" style={{ background: fill }} aria-hidden="true" />{name}<span className="font-mono text-base font-normal text-muted">{rows.length}</span></h2>
                                    <p className="mt-1 text-sm leading-5 text-muted">{about}</p>
                                </div>
                                <ul className="grid gap-x-6 gap-y-1 text-[0.9375rem] sm:grid-cols-2 lg:grid-cols-3">
                                    {rows.map(([code, country]) => <li key={code} className="flex items-baseline justify-between gap-2"><span>{country}</span>{shown[code][1] && <span className="whitespace-nowrap text-sm text-muted">{shown[code][1]} days</span>}</li>)}
                                </ul>
                            </section>
                        );
                    })}
                    {!list.length && <p className="px-5 py-6 text-muted">No country with that name.</p>}
                </div>
            )}
            <p className="mt-4 max-w-3xl text-[0.9375rem] leading-6 text-mat-text">
                {overview?.updated && `Data of ${overview.updated}. `}Rules for tourist trips, collected from <a className="text-white underline decoration-mat-text underline-offset-4 hover:decoration-rule" href="https://github.com/imorte/passport-index-data" target="_blank" rel="noopener noreferrer">Passport Index</a>. They can change overnight, so check with the embassy before you book.
            </p>
        </div>
    );
}
