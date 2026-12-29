'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Loader2, Search } from 'lucide-react';
import { OTHER_NAMES, PARTLY_SOLD, REGIONS, REGION_BY_CODE, steamImage, storeOf, type GamePrices, type PopularGame, type RegionPrice } from '@/lib/steam';
import { CopyButton, SelectField } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';

// The dots of the map are only drawn in the browser. The table below holds the same prices.
const WorldMap = dynamic(() => import('@/components/bench/WorldMap'), { ssr: false, loading: () => <div className="aspect-[2.05]" /> });

interface SearchResult { id: number; name: string; image: string; priced: boolean }
interface Props { popular: PopularGame[]; initialGame: PopularGame; initialData: GamePrices }

const COLLAPSED_ROWS = 12;

// Yellow = cheaper than the comparison country, grey = about the same, red = dearer.
const SCALE = [
    { max: 0.6, label: '40% cheaper or more', fill: '#ffcc1a' },
    { max: 0.8, label: '20–40% cheaper', fill: '#e9c75c' },
    { max: 0.95, label: '5–20% cheaper', fill: '#cfc79a' },
    { max: 1.05, label: 'About the same', fill: '#8fb3a9' },
    { max: 1.2, label: '5–20% dearer', fill: '#e5a18b' },
    { max: Infinity, label: '20% dearer or more', fill: '#f4714d' },
];
const NOT_SOLD = '#2c6659';

const usd = (value: number) => `$${value.toFixed(2)}`;
const local = (value: number, currency: string) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'code', minimumFractionDigits: 0 }).format(value);

function difference(price: number, base: number) {
    const percent = Math.round((price / base - 1) * 100);
    if (percent === 0) return 'Same price';
    return percent < 0 ? `${-percent}% cheaper` : `${percent}% dearer`;
}

const NAMES = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames('en', { type: 'region' }) : null;
const nameOf = (country: string) => NAMES?.of(country) ?? country;
/** Small letters without accents, so that "reunion" finds Réunion. */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export default function SteamPricingClient({ popular, initialGame, initialData }: Props) {
    const [game, setGame] = useState<PopularGame>(initialGame);
    const [data, setData] = useState<GamePrices>(initialData);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);
    const [baseCode, setBaseCode] = useState('US');
    const [picked, setPicked] = useState('');
    const [query, setQuery] = useState('');
    const [showAll, setShowAll] = useState(false);
    const request = useRef(0);

    /** Without a name, the server looks it up. */
    const loadGame = useCallback(async ({ id, name }: { id: number; name?: string }, updateUrl = true) => {
        const current = ++request.current;
        setGame({ id, name: name ?? '' });
        setLoading(true);
        setError(false);
        setPicked('');
        if (updateUrl) window.history.replaceState(null, '', `?app=${id}`);
        try {
            const res = await fetch(`/api/steam/prices?id=${id}${name ? '' : '&name=1'}`);
            if (!res.ok) throw new Error();
            const result: GamePrices = await res.json();
            if (current !== request.current) return;
            setData(result);
            if (!name) setGame({ id, name: result.name ?? '' });
        } catch {
            if (current === request.current) {
                setData({ prices: [], ratesUpdated: null });
                setError(true);
            }
        } finally {
            if (current === request.current) setLoading(false);
        }
    }, []);

    useEffect(() => {
        const saved = localStorage.getItem('steam-base-region');
        if (saved && REGION_BY_CODE[saved]) setBaseCode(saved);
        const id = Number(new URLSearchParams(window.location.search).get('app'));
        if (id && id !== initialGame.id) loadGame(popular.find((item) => item.id === id) ?? { id }, false);
        else if (!initialData.prices.length) loadGame(initialGame, false);
    }, [initialData, initialGame, loadGame, popular]);

    const priceByCode = useMemo<Record<string, RegionPrice | undefined>>(() => Object.fromEntries(data.prices.map((price) => [price.code, price])), [data]);
    const base = priceByCode[baseCode] ?? priceByCode.US ?? data.prices[0];
    const baseName = base ? REGION_BY_CODE[base.code].name : '';
    const cheapest = data.prices[0];
    const dearest = data.prices[data.prices.length - 1];

    const title = game.name || `Steam app ${game.id}`;

    const wanted = plain(query.trim());
    const fits = (country: string) => plain(`${nameOf(country)} ${OTHER_NAMES[country] ?? ''}`).includes(wanted);
    /** The countries that pay this store's price and fit the search. The euro store itself is Germany's. */
    const alsoIn = (code: string) => (wanted ? [...(code === 'DE' ? [code] : []), ...(REGION_BY_CODE[code].countries ?? [])].filter(fits).map(nameOf) : []);
    const rows = data.prices.filter(({ code }) => !wanted || plain(REGION_BY_CODE[code].name).includes(wanted) || fits(code) || alsoIn(code).length > 0);
    const visibleRows = showAll || wanted ? rows : rows.slice(0, COLLAPSED_ROWS);

    const chooseBase = (code: string) => { setBaseCode(code); localStorage.setItem('steam-base-region', code); };

    const colour = useCallback((country: string) => {
        const price = priceByCode[storeOf(country)];
        return price && base ? SCALE.find(({ max }) => price.usdPrice / base.usdPrice <= max)!.fill : NOT_SOLD;
    }, [priceByCode, base]);
    const say = useCallback((country: string) => {
        const store = storeOf(country);
        const price = priceByCode[store];
        if (!price || !base) return 'not sold here';
        return `${usd(price.usdPrice)}${store === base.code ? '' : `, ${difference(price.usdPrice, base.usdPrice).toLowerCase()}`}`;
    }, [priceByCode, base]);
    const shared = picked && storeOf(picked) !== picked && priceByCode[storeOf(picked)];

    return (
        <div>
            <GameSearch onSelect={loadGame} />
            <div className="mt-3 flex items-center gap-x-4 overflow-x-auto pb-1 text-[0.9375rem] text-mat-text md:flex-wrap md:overflow-visible">
                Popular
                {popular.map((item) => (
                    <button key={item.id} type="button" onClick={() => loadGame(item)} aria-pressed={item.id === game.id} className={`min-h-11 shrink-0 text-white underline underline-offset-4 ${item.id === game.id ? 'font-bold decoration-rule decoration-2' : 'decoration-mat-text hover:decoration-rule'}`}>{item.name}</button>
                ))}
            </div>

            <div className="mt-6 flex flex-col gap-5 md:flex-row md:items-center" aria-busy={loading}>
                <img key={game.id} src={steamImage(game.id)} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; }} width={460} height={215} className="aspect-[460/215] w-full max-w-sm rounded-lg bg-mat-deep object-cover md:w-64" />
                <div className="min-w-0 flex-1" aria-live="polite">
                    <h2 className="font-display text-2xl font-extrabold leading-tight md:text-3xl">{title}</h2>
                    {loading ? <p className="mt-2 flex items-center gap-2 text-[1.0625rem] text-mat-text" role="status"><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Checking {REGIONS.length} Steam stores…</p>
                        : cheapest && base && (
                            <p className="mt-2 max-w-2xl text-[1.0625rem] leading-7 text-mat-text md:text-lg md:leading-8">
                                Cheapest in <strong className="text-white">{REGION_BY_CODE[cheapest.code].name}</strong> at <strong className="rounded-sm bg-rule px-1.5 text-ink">{usd(cheapest.usdPrice)}</strong>
                                {cheapest.usdPrice < base.usdPrice && `, ${difference(cheapest.usdPrice, base.usdPrice)} than ${baseName}`}. Highest in {REGION_BY_CODE[dearest.code].name} at {usd(dearest.usdPrice)}.
                                {base.discount > 0 && ` On sale now: ${base.discount}% off in ${baseName}.`}
                            </p>
                        )}
                </div>
                <div className="flex flex-wrap items-end gap-3 md:w-56 md:flex-col md:items-stretch">
                    <SelectField label="Compare with" value={base?.code ?? baseCode} onChange={chooseBase} options={REGIONS.filter(({ code }) => !data.prices.length || priceByCode[code]).map(({ code, name }) => [code, name] as const).sort(([, a], [, b]) => a.localeCompare(b, 'en'))} className="w-52 md:w-full" />
                    <CopyButton text={() => `${window.location.origin}${window.location.pathname}?app=${game.id}`} label="Copy link to this game" className="btn-small !text-white hover:!bg-white/10" />
                </div>
            </div>

            {error && <div className="wup-sheet mt-5 pt-5"><Problem>We couldn&apos;t load prices from Steam. <button type="button" onClick={() => loadGame(game)} className="font-bold underline underline-offset-4">Try again</button> in a minute.</Problem></div>}
            {!loading && !error && !data.prices.length && <p className="wup-sheet mt-5 p-5 text-base leading-7 text-ink">Steam doesn&apos;t list a price for this game. It may be free, not released yet, or only sold in a bundle.</p>}

            {base && (
                <div className={`transition-opacity ${loading ? 'pointer-events-none opacity-40' : ''}`}>
                    <div className="mt-5"><WorldMap label={`Map of the world, coloured by the price of ${title} compared with ${baseName}. The table below holds the same prices.`} colour={colour} note={say} onPick={setPicked} /></div>
                    <p className="min-h-7 text-center text-[1.0625rem] leading-7" aria-live="polite">
                        {picked ? <><strong>{nameOf(picked)}</strong>: {say(picked)}{shared && `. Steam uses its ${REGION_BY_CODE[storeOf(picked)].tier ?? REGION_BY_CODE[storeOf(picked)].name} price here${PARTLY_SOLD.includes(picked) ? ', although some games aren\'t sold there' : ''}.`}</> : <span className="text-mat-text">Point at a country, or tap it.</span>}
                    </p>
                    <ul className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-sm text-mat-text" aria-label={`Colours, compared with ${baseName}`}>
                        {SCALE.map(({ label, fill }) => <li key={label} className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-full" style={{ background: fill }} aria-hidden="true" />{label}</li>)}
                    </ul>

                    <div className="wup-sheet mt-6 px-4 pb-5 pt-5 md:px-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h3 className="font-display text-xl font-bold">All countries, cheapest first</h3>
                            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a country" aria-label="Find a country" className="input-field w-full sm:w-64" />
                        </div>
                        <table className="wup-table mt-3">
                            <thead>
                                <tr>
                                    <th scope="col">Country</th>
                                    <th scope="col" className="hidden w-2/5 md:table-cell"><span className="sr-only">Price bar</span></th>
                                    <th scope="col" className="num">In USD</th>
                                    <th scope="col" className="num hidden sm:table-cell">Store price</th>
                                    <th scope="col" className="num">Compared</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibleRows.map((price) => (
                                    <tr key={price.code} className={price.code === base.code ? 'bg-rule-soft' : undefined}>
                                        <th scope="row" className="font-bold">
                                            {REGION_BY_CODE[price.code].name}
                                            {alsoIn(price.code).length > 0 && <span className="block text-sm font-normal text-muted">also {alsoIn(price.code).slice(0, 4).join(', ')}{alsoIn(price.code).length > 4 && ` and ${alsoIn(price.code).length - 4} more`}</span>}
                                        </th>
                                        <td className="hidden !align-middle md:table-cell" aria-hidden="true"><span className="block h-2.5 rounded-r-sm bg-accent" style={{ width: `${(price.usdPrice / dearest.usdPrice) * 100}%` }} /></td>
                                        <td className="num font-bold">{usd(price.usdPrice)}</td>
                                        <td className="num hidden text-muted sm:table-cell">{local(price.localPrice, price.localCurrency)}</td>
                                        <td className="num">{price.code === base.code ? 'your choice' : difference(price.usdPrice, base.usdPrice)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {!rows.length && <p className="py-4 text-muted">No country with that name. Check the spelling, or try its English name.</p>}
                        {visibleRows.length < rows.length && <button type="button" onClick={() => setShowAll(true)} className="btn-secondary mt-4 w-full">Show all {rows.length} countries</button>}
                        <p className="mt-4 text-sm leading-6 text-muted">
                            {data.ratesUpdated ? `Exchange rates from ${new Date(data.ratesUpdated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}. ` : 'Live exchange rates are unavailable, so USD prices are approximate. '}
                            <a href="https://www.exchangerate-api.com" className="underline underline-offset-2">Rates By Exchange Rate API</a>. Prices include any current sale. Your bank&apos;s rate may differ.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}

function GameSearch({ onSelect }: { onSelect: (game: PopularGame) => void }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
    const [open, setOpen] = useState(false);
    const [highlight, setHighlight] = useState(0);

    useEffect(() => {
        const term = query.trim();
        if (term.length < 2) {
            setResults([]);
            setStatus('idle');
            return;
        }
        const controller = new AbortController();
        setStatus('loading');
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`/api/steam/search?q=${encodeURIComponent(term)}`, { signal: controller.signal });
                if (!res.ok) throw new Error();
                setResults(await res.json());
                setHighlight(0);
                setStatus('done');
            } catch {
                if (controller.signal.aborted) return;
                setResults([]);
                setStatus('error');
            }
        }, 300);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [query]);

    const select = (result: SearchResult) => {
        onSelect({ id: result.id, name: result.name });
        setQuery('');
        setOpen(false);
    };

    const onKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            setHighlight((i) => (results.length ? (i + step + results.length) % results.length : 0));
        } else if (event.key === 'Enter') {
            event.preventDefault();
            if (results[highlight]) select(results[highlight]);
        } else if (event.key === 'Escape') setOpen(false);
    };

    const showList = open && status !== 'idle';

    return (
        <div className="relative" onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}>
            <label htmlFor="steam-game-search" className="mb-1.5 block text-[0.9375rem] font-bold">Find a Steam game</label>
            <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                    id="steam-game-search" type="search" role="combobox" autoComplete="off" placeholder="Search by game name"
                    aria-expanded={showList} aria-controls="steam-game-results" aria-activedescendant={showList && results[highlight] ? `steam-game-${results[highlight].id}` : undefined}
                    value={query} onChange={(event) => { setQuery(event.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKeyDown}
                    className="input-field h-14 !pl-12 !pr-12 text-lg"
                />
                {status === 'loading' && <Loader2 className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-muted" aria-hidden="true" />}
            </div>

            {showList && (
                <ul id="steam-game-results" role="listbox" className="absolute inset-x-0 top-full z-20 mt-2 max-h-96 overflow-y-auto rounded-lg border border-line bg-surface p-1.5 text-ink shadow-xl">
                    {results.map((result, index) => (
                        <li key={result.id} id={`steam-game-${result.id}`} role="option" aria-selected={index === highlight} onMouseDown={(event) => event.preventDefault()} onMouseEnter={() => setHighlight(index)} onClick={() => select(result)} className={`flex cursor-pointer items-center gap-3 rounded-md p-2 ${index === highlight ? 'bg-rule-soft' : ''}`}>
                            <img src={result.image} alt="" width={92} height={35} onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }} className="h-9 w-24 rounded-sm object-cover" />
                            <span className="min-w-0 flex-1 truncate font-bold">{result.name}</span>
                            {!result.priced && <span className="text-sm text-muted">Free or no price</span>}
                        </li>
                    ))}
                    {!results.length && (
                        <li className="p-3 text-[0.9375rem] text-muted">
                            {status === 'loading' && 'Searching Steam…'}
                            {status === 'done' && `No Steam games match "${query.trim()}". Check the spelling or try a shorter name.`}
                            {status === 'error' && "Steam search isn't responding. Try again in a minute."}
                        </li>
                    )}
                </ul>
            )}
        </div>
    );
}
