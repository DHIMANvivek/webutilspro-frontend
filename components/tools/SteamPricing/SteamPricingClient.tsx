'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Link2, Loader2, Search } from 'lucide-react';
import { REGIONS, REGION_BY_CODE, steamImage, type GamePrices, type PopularGame, type RegionGroup } from '@/lib/steam';

interface SearchResult {
    id: number;
    name: string;
    image: string;
    priced: boolean;
}

interface Props {
    popular: PopularGame[];
    initialGame: PopularGame;
    initialData: GamePrices;
}

const GROUPS: RegionGroup[] = ['Americas', 'Europe', 'CIS', 'Middle East & Africa', 'Asia-Pacific'];
const COLLAPSED_ROWS = 12;

// Blue = cheaper than the comparison country, grey = about the same, orange = dearer.
const SCALE = [
    { max: 0.6, label: '40%+ cheaper', className: 'bg-[#1b33b8] text-white' },
    { max: 0.8, label: '20–40% cheaper', className: 'bg-[#4059e6] text-white' },
    { max: 0.95, label: '5–20% cheaper', className: 'bg-[#c6d0ff] text-ink' },
    { max: 1.05, label: 'About the same', className: 'bg-[#e6e8ee] text-ink' },
    { max: 1.2, label: '5–20% dearer', className: 'bg-[#f7d3b5] text-ink' },
    { max: Infinity, label: '20%+ dearer', className: 'bg-[#e9964f] text-ink' },
];

const usd = (value: number) => `$${value.toFixed(2)}`;

const local = (value: number, currency: string) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'code', minimumFractionDigits: 0 }).format(value);

function difference(price: number, base: number) {
    const percent = Math.round((price / base - 1) * 100);
    if (percent === 0) return 'Same price';
    return percent < 0 ? `${-percent}% cheaper` : `${percent}% dearer`;
}

export default function SteamPricingClient({ popular, initialGame, initialData }: Props) {
    const [game, setGame] = useState<PopularGame>(initialGame);
    const [data, setData] = useState<GamePrices>(initialData);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [baseCode, setBaseCode] = useState('US');
    const [activeCode, setActiveCode] = useState<string | null>(null);
    const [group, setGroup] = useState<RegionGroup | 'All'>('All');
    const [showAll, setShowAll] = useState(false);
    const [copied, setCopied] = useState(false);
    const request = useRef(0);

    const loadGame = useCallback(async (next: PopularGame, updateUrl = true) => {
        const current = ++request.current;
        setGame(next);
        setLoading(true);
        setError(null);
        setActiveCode(null);
        if (updateUrl) window.history.replaceState(null, '', `?app=${next.id}`);

        try {
            const res = await fetch(`/api/steam/prices?id=${next.id}`);
            if (!res.ok) throw new Error();
            const result: GamePrices = await res.json();
            if (current === request.current) setData(result);
        } catch {
            if (current === request.current) {
                setData({ prices: [], ratesUpdated: null });
                setError("We couldn't load prices from Steam. Wait a minute, then try again.");
            }
        } finally {
            if (current === request.current) setLoading(false);
        }
    }, []);

    useEffect(() => {
        const saved = localStorage.getItem('steam-base-region');
        if (saved && REGION_BY_CODE[saved]) setBaseCode(saved);

        const id = Number(new URLSearchParams(window.location.search).get('app'));
        if (id && id !== initialGame.id) {
            const known = popular.find((item) => item.id === id);
            loadGame(known ?? { id, name: `Steam app ${id}` }, false);
        } else if (!initialData.prices.length) {
            loadGame(initialGame, false);
        }
    }, [initialData, initialGame, loadGame, popular]);

    const priceByCode = useMemo(() => Object.fromEntries(data.prices.map((p) => [p.code, p])), [data]);
    const base = priceByCode[baseCode] ?? priceByCode.US ?? data.prices[0];
    const baseRegion = base && REGION_BY_CODE[base.code];
    const cheapest = data.prices[0];
    const dearest = data.prices[data.prices.length - 1];
    const active = (activeCode && priceByCode[activeCode]) || cheapest;

    const rows = data.prices.filter((p) => group === 'All' || REGION_BY_CODE[p.code].group === group);
    const visibleRows = showAll || group !== 'All' ? rows : rows.slice(0, COLLAPSED_ROWS);

    const chooseBase = (code: string) => {
        setBaseCode(code);
        localStorage.setItem('steam-base-region', code);
    };

    const copyLink = async () => {
        await navigator.clipboard.writeText(`${window.location.origin}${window.location.pathname}?app=${game.id}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="space-y-5">
            <div className="wup-panel p-4 md:p-6">
                <GameSearch onSelect={loadGame} />
                <div className="-mx-4 mt-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">
                    <span className="mr-1 text-sm text-muted">Popular:</span>
                    {popular.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => loadGame(item)}
                            aria-pressed={item.id === game.id}
                            className={`shrink-0 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${item.id === game.id
                                ? 'border-accent bg-accent text-white'
                                : 'border-line bg-surface text-ink hover:border-accent'}`}
                        >
                            {item.name}
                        </button>
                    ))}
                </div>
            </div>

            <div className="wup-panel overflow-hidden" aria-busy={loading}>
                <div className="flex flex-col gap-5 border-b border-line p-4 md:flex-row md:items-center md:p-6">
                    <img
                        key={game.id}
                        src={steamImage(game.id)}
                        alt=""
                        onError={(event) => { event.currentTarget.style.display = 'none'; }}
                        width={460}
                        height={215}
                        className="aspect-[460/215] w-full rounded-lg bg-canvas object-cover md:w-56"
                    />
                    <div className="min-w-0 flex-1">
                        <h2 className="font-display text-2xl font-semibold text-ink md:text-3xl">{game.name}</h2>
                        {cheapest && base && baseRegion && !loading && (
                            <p className="mt-2 text-base leading-7 text-muted">
                                Cheapest in <strong className="font-semibold text-ink">{REGION_BY_CODE[cheapest.code].name}</strong> at{' '}
                                <strong className="font-semibold text-ink">{usd(cheapest.usdPrice)}</strong>
                                {cheapest.usdPrice < base.usdPrice && `, ${difference(cheapest.usdPrice, base.usdPrice)} than ${baseRegion.name}`}.
                                {' '}Highest in {REGION_BY_CODE[dearest.code].name} at {usd(dearest.usdPrice)}.
                                {base.discount > 0 && ` On sale now: ${base.discount}% off in ${baseRegion.name}.`}
                            </p>
                        )}
                        {loading && (
                            <p className="mt-2 flex items-center gap-2 text-base text-muted" role="status">
                                <Loader2 className="h-4 w-4 animate-spin" /> Checking {REGIONS.length} Steam stores…
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap items-end gap-3 md:flex-col md:items-stretch">
                        <label className="text-sm font-medium text-ink">
                            Compare with
                            <select
                                value={base?.code ?? baseCode}
                                onChange={(event) => chooseBase(event.target.value)}
                                className="mt-1 block w-48 rounded-lg border border-line px-3 py-2 text-sm"
                            >
                                {[...REGIONS].sort((a, b) => a.name.localeCompare(b.name)).map((region) => (
                                    <option key={region.code} value={region.code} disabled={data.prices.length > 0 && !priceByCode[region.code]}>
                                        {region.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <button
                            type="button"
                            onClick={copyLink}
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink hover:border-accent"
                        >
                            {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                            {copied ? 'Link copied' : 'Copy link'}
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="m-4 flex items-center gap-3 rounded-lg border border-line bg-canvas p-4 text-sm text-ink md:m-6" role="alert">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <span className="flex-1">{error}</span>
                        <button type="button" onClick={() => loadGame(game)} className="font-semibold underline underline-offset-4">Try again</button>
                    </div>
                )}

                {!loading && !error && !data.prices.length && (
                    <p className="p-6 text-base leading-7 text-muted">
                        Steam doesn&apos;t list a price for this game. It may be free, not released yet, or only sold in a bundle.
                    </p>
                )}

                {base && baseRegion && active && (
                    <div className={loading ? 'pointer-events-none opacity-40 transition-opacity' : 'transition-opacity'}>
                        <div className="border-b border-line p-4 md:p-6">
                            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                                <h3 className="font-display text-lg font-semibold text-ink">Price map, compared with {baseRegion.name}</h3>
                                <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
                                    {SCALE.map((step) => (
                                        <li key={step.label} className="flex items-center gap-1.5">
                                            <span className={`h-3 w-3 rounded-sm ${step.className}`} /> {step.label}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="mt-5 grid grid-cols-12 gap-0.5 sm:gap-1" onMouseLeave={() => setActiveCode(null)}>
                                {REGIONS.map((region) => {
                                    const price = priceByCode[region.code];
                                    const step = price && SCALE.find((s) => price.usdPrice / base.usdPrice <= s.max);
                                    return (
                                        <button
                                            key={region.code}
                                            type="button"
                                            disabled={!price}
                                            onMouseEnter={() => setActiveCode(region.code)}
                                            onFocus={() => setActiveCode(region.code)}
                                            onClick={() => setActiveCode(region.code)}
                                            aria-label={price
                                                ? `${region.name}: ${usd(price.usdPrice)}, ${difference(price.usdPrice, base.usdPrice)}`
                                                : `${region.name}: not sold`}
                                            style={{ gridColumn: region.col, gridRow: region.row }}
                                            className={`flex aspect-square flex-col items-center justify-center rounded leading-tight outline-offset-2 hover:outline hover:outline-2 hover:outline-ink sm:aspect-[5/3] sm:rounded-md ${step
                                                ? step.className
                                                : 'border border-dashed border-line text-muted'}`}
                                        >
                                            <span className="text-[10px] font-semibold sm:text-xs">{region.code}</span>
                                            <span className="hidden text-xs tabular-nums sm:block">{price ? usd(price.usdPrice) : 'n/a'}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="mt-4 text-sm text-ink" aria-live="polite">
                                <strong className="font-semibold">{REGION_BY_CODE[active.code].flag} {REGION_BY_CODE[active.code].name}</strong>
                                {': '}{usd(active.usdPrice)} ({local(active.localPrice, active.localCurrency)}).{' '}
                                <span className="text-muted">
                                    {active.code === base.code ? 'This is your comparison country.' : `${difference(active.usdPrice, base.usdPrice)} compared with ${baseRegion.name}.`}
                                </span>
                            </p>
                        </div>

                        <div className="p-4 md:p-6">
                            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                                <h3 className="font-display text-lg font-semibold text-ink">All countries, cheapest first</h3>
                                <label className="flex items-center gap-2 text-sm text-muted">
                                    Region
                                    <select
                                        value={group}
                                        onChange={(event) => setGroup(event.target.value as RegionGroup | 'All')}
                                        className="rounded-lg border border-line px-3 py-2 text-sm"
                                    >
                                        <option value="All">All regions</option>
                                        {GROUPS.map((name) => <option key={name}>{name}</option>)}
                                    </select>
                                </label>
                            </div>

                            <table className="mt-4 w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-line text-xs text-muted">
                                        <th className="py-2 pr-3 font-medium">Country</th>
                                        <th className="hidden w-2/5 py-2 pr-3 font-medium md:table-cell"><span className="sr-only">Price bar</span></th>
                                        <th className="py-2 pr-3 text-right font-medium">In USD</th>
                                        <th className="hidden py-2 pr-3 text-right font-medium sm:table-cell">Store price</th>
                                        <th className="py-2 text-right font-medium">vs {baseRegion.name}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visibleRows.map((price) => (
                                        <tr key={price.code} className={`border-b border-line/70 ${price.code === base.code ? 'bg-accent-soft' : ''}`}>
                                            <th scope="row" className="py-2.5 pr-3 font-medium text-ink">
                                                <span className="mr-2" aria-hidden="true">{REGION_BY_CODE[price.code].flag}</span>
                                                {REGION_BY_CODE[price.code].name}
                                            </th>
                                            <td className="hidden py-2.5 pr-3 md:table-cell" aria-hidden="true">
                                                <span className="block h-2 rounded-r bg-accent" style={{ width: `${(price.usdPrice / dearest.usdPrice) * 100}%` }} />
                                            </td>
                                            <td className="py-2.5 pr-3 text-right font-semibold tabular-nums text-ink">{usd(price.usdPrice)}</td>
                                            <td className="hidden py-2.5 pr-3 text-right tabular-nums text-muted sm:table-cell">{local(price.localPrice, price.localCurrency)}</td>
                                            <td className="py-2.5 text-right tabular-nums text-ink">{price.code === base.code ? 'Comparing' : difference(price.usdPrice, base.usdPrice)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {visibleRows.length < rows.length && (
                                <button
                                    type="button"
                                    onClick={() => setShowAll(true)}
                                    className="mt-4 h-11 w-full rounded-lg border border-line bg-surface text-sm font-semibold text-ink hover:border-accent"
                                >
                                    Show all {rows.length} countries
                                </button>
                            )}

                            <p className="mt-4 text-xs leading-5 text-muted">
                                {data.ratesUpdated
                                    ? `Exchange rates from ${new Date(data.ratesUpdated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}. `
                                    : 'Live exchange rates are unavailable, so USD prices are approximate. '}
                                <a href="https://www.exchangerate-api.com" className="underline underline-offset-2">Rates By Exchange Rate API</a>.
                                Prices include any current sale. Your bank&apos;s rate may differ.
                            </p>
                        </div>
                    </div>
                )}
            </div>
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
                if (!controller.signal.aborted) {
                    setResults([]);
                    setStatus('error');
                }
            }
        }, 300);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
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
        } else if (event.key === 'Escape') {
            setOpen(false);
        }
    };

    const showList = open && status !== 'idle';

    return (
        <div className="relative" onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}>
            <label htmlFor="steam-game-search" className="block text-sm font-semibold text-ink">Find a Steam game</label>
            <div className="relative mt-2">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                <input
                    id="steam-game-search"
                    type="search"
                    role="combobox"
                    aria-expanded={showList}
                    aria-controls="steam-game-results"
                    aria-activedescendant={showList && results[highlight] ? `steam-game-${results[highlight].id}` : undefined}
                    autoComplete="off"
                    placeholder="Search by game name"
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    onKeyDown={onKeyDown}
                    className="h-14 w-full rounded-xl border border-line pl-12 pr-12 text-base"
                />
                {status === 'loading' && <Loader2 className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-muted" />}
            </div>

            {showList && (
                <ul
                    id="steam-game-results"
                    role="listbox"
                    className="absolute inset-x-0 top-full z-20 mt-2 max-h-96 overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-lg"
                >
                    {results.map((result, index) => (
                        <li
                            key={result.id}
                            id={`steam-game-${result.id}`}
                            role="option"
                            aria-selected={index === highlight}
                            onMouseDown={(event) => event.preventDefault()}
                            onMouseEnter={() => setHighlight(index)}
                            onClick={() => select(result)}
                            className={`flex cursor-pointer items-center gap-3 rounded-lg p-2 ${index === highlight ? 'bg-accent-soft' : ''}`}
                        >
                            <img src={result.image} alt="" width={92} height={35} className="h-9 w-24 rounded object-cover" />
                            <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{result.name}</span>
                            {!result.priced && <span className="text-xs text-muted">Free or no price</span>}
                        </li>
                    ))}
                    {!results.length && (
                        <li className="p-3 text-sm text-muted">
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
