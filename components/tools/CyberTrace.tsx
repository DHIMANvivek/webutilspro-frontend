'use client';

import { useState } from 'react';
import { countryName, distance } from '@/lib/world';
import { Problem } from '@/components/bench/panes';
import WorldMap, { MapPoint } from '@/components/bench/WorldMap';

interface Place { city: string | null; country: string | null; latitude: number | null; longitude: number | null }
interface Trace { host: string; ip: string; v4: string[]; v6: string[]; names: string[]; mail: string[]; reverse: string | null; place: (Place & { network: string | null; asn: number | null }) | null; you: Place | null }

/** Networks that answer from many cities at once, so one location says little. */
const SPREAD = /cloudflare|fastly|akamai(?! connected)|cloudfront|bunny|datacamp|edgio|stackpath|imperva|google(?!.?cloud)|vercel|netlify/i;
/** Light covers about 200 km of glass fibre in a millisecond. */
const FIBRE = 200;

const townOf = (place: Place) => [place.city, place.country && countryName(place.country)].filter(Boolean).join(', ');

/** The quickest of a few tiny requests, sent from this browser. The first one also has to set up the connection, so it doesn't count. */
async function measure(host: string) {
    const times: number[] = [];
    for (let round = 0; round < 5; round += 1) {
        const start = performance.now();
        await fetch(`https://${host}/favicon.ico?check=${round}`, { mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(5000) });
        times.push(performance.now() - start);
    }
    return Math.min(...times.slice(1));
}

export default function CyberTrace() {
    const [input, setInput] = useState('');
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState('');
    const [trace, setTrace] = useState<Trace | null>(null);
    const [time, setTime] = useState<number | 'busy' | 'none'>('none');

    const look = async (address: string) => {
        setInput(address);
        setBusy(true);
        setProblem('');
        setTime('none');
        try {
            const response = await fetch(`/api/geoip?domain=${encodeURIComponent(address)}`);
            const data = await response.json();
            if (!response.ok) throw new Error(data.error);
            setTrace(data);
            if (data.host !== data.ip) {
                setTime('busy');
                measure(data.host).then(setTime, () => setTime('none'));
            }
        } catch (error) {
            setTrace(null);
            setProblem(error instanceof Error && error.message && !/JSON|fetch/i.test(error.message) ? error.message : 'The lookup did not work. Try again in a moment.');
        } finally {
            setBusy(false);
        }
    };

    const place = trace?.place;
    const you = trace?.you;
    const known = place?.latitude != null && place.longitude != null;
    const points: MapPoint[] = [];
    if (known) points.push({ latitude: place!.latitude!, longitude: place!.longitude!, label: place!.city!, colour: '#ffcc1a' });
    if (you && known) points.push({ latitude: you.latitude!, longitude: you.longitude!, label: 'You', colour: '#e5484d' });
    const km = you && known ? distance([you.latitude!, you.longitude!], [place!.latitude!, place!.longitude!]) : null;
    const least = km === null ? null : (2 * km) / FIBRE;
    const tooFast = typeof time === 'number' && least !== null && time < least;

    return (
        <div>
            <form onSubmit={(event) => { event.preventDefault(); if (input.trim()) look(input); }} className="flex flex-col gap-3 sm:flex-row">
                <label className="sr-only" htmlFor="trace-address">Website or IP address</label>
                <input id="trace-address" data-paste="" value={input} onChange={(event) => setInput(event.target.value)} inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="example.com or 140.82.121.4" className="input-field h-14 flex-1 font-mono text-lg" />
                <button type="submit" disabled={busy || !input.trim()} className="btn-rule h-14 px-8 text-lg">{busy ? 'Looking…' : 'Find it'}</button>
            </form>
            {problem && <div className="wup-sheet mt-4 pt-5"><Problem>{problem}</Problem></div>}

            <div className="mt-6"><WorldMap label={known ? `Map of the world with a mark in ${townOf(place!)}` : 'Map of the world'} points={points} line /></div>

            {trace && (
                <div className="wup-bench mt-4" aria-live="polite">
                    <div className="p-5 md:p-6">
                        <p className="font-display text-2xl font-extrabold leading-tight md:text-3xl">{known ? townOf(place!) : place?.country ? `Somewhere in ${countryName(place.country)}` : 'No single place'}</p>
                        <p className="mt-2 leading-7">
                            {place?.network ? <>The address belongs to <strong>{place.network}</strong>{place.asn ? ` (AS${place.asn})` : ''}. </> : ''}
                            {place?.network && SPREAD.test(place.network) ? 'This company answers from many cities at once, so you probably reach a server much nearer to you than the map shows.' : !known ? 'The location data has no city for it.' : ''}
                        </p>
                        <dl className="mt-5 space-y-3 border-t border-line pt-4 text-[0.9375rem]">
                            <Row name="IPv4">{trace.v4}</Row>
                            <Row name="IPv6">{trace.v6.length || trace.host === trace.ip ? trace.v6 : ['none, so visitors with only IPv6 need a translator']}</Row>
                            <Row name="Server name">{trace.reverse ? [trace.reverse] : []}</Row>
                            <Row name="Name servers">{trace.names}</Row>
                            <Row name="Mail goes to">{trace.mail}</Row>
                        </dl>
                    </div>
                    <div className={`p-5 md:p-6 ${typeof time === 'number' ? 'bg-rule-soft' : ''}`}>
                        <h2 className="font-display text-[1.0625rem] font-bold">Can that be right?</h2>
                        {typeof time === 'number' ? (
                            <>
                                <p className="mt-3 font-display text-5xl font-extrabold tabular-nums">{time < 10 ? time.toFixed(1) : Math.round(time)} ms</p>
                                <p className="mt-1 text-[#5b5335]">Quickest answer to your browser, measured just now</p>
                                {least !== null && km !== null && (
                                    <div className="mt-5 border-t border-ink/15 pt-4 leading-7">
                                        <p>{place!.city} is about {Math.round(km).toLocaleString('en')} km from you{you?.city ? ` (${you.city})` : ''}. Light in a glass fibre needs at least <strong>{least < 10 ? least.toFixed(1) : Math.round(least)} ms</strong> to go there and back.</p>
                                        <p className="mt-2 font-bold">{tooFast ? 'The answer was faster than that. It can\'t have come from there: a server closer to you must have sent it.' : 'So the location is possible.'}</p>
                                    </div>
                                )}
                            </>
                        ) : (
                            <p className="mt-2 leading-7 text-muted">{time === 'busy' ? 'Measuring how fast it answers you…' : trace.host === trace.ip ? 'Enter a website name instead of a number to measure how fast it answers you.' : 'The website didn\'t answer a direct request from your browser, so there is no time to compare.'}</p>
                        )}
                    </div>
                </div>
            )}
            <p className="mt-4 text-sm text-mat-text">Locations from GeoLite2 data created by <a href="https://www.maxmind.com" target="_blank" rel="noopener noreferrer" className="text-white underline decoration-mat-text underline-offset-4">MaxMind</a>, served by <a href="https://www.geojs.io" target="_blank" rel="noopener noreferrer" className="text-white underline decoration-mat-text underline-offset-4">GeoJS</a>.</p>
        </div>
    );
}

function Row({ name, children }: { name: string; children: string[] }) {
    if (!children.length) return null;
    return <div className="grid gap-x-4 sm:grid-cols-[8.5rem_1fr]"><dt className="text-muted">{name}</dt><dd className="min-w-0 font-mono text-sm leading-6 [overflow-wrap:anywhere]">{children.map((line) => <span key={line} className="block">{line}</span>)}</dd></div>;
}
