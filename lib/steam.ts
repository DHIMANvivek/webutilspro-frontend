// Steam regional pricing: shared by the price API, the Steam page and the homepage.

export type RegionGroup = 'Europe' | 'Americas' | 'Asia-Pacific' | 'Middle East & Africa' | 'CIS';

export interface Region {
    code: string;
    name: string;
    flag: string;
    group: RegionGroup;
    /** Position on the tile map (12 columns, 6 rows). */
    col: number;
    row: number;
    /** The name of this price list, when it is a group. */
    tier?: string;
    /** The other countries that get this price. Found by asking Steam for 8 games in all 249 countries on 29 December 2026. */
    countries?: string[];
}

export interface RegionPrice {
    code: string;
    /** Current price in the store's own currency. */
    localPrice: number;
    localCurrency: string;
    /** Price before any discount, in the store's own currency. */
    localRegularPrice: number;
    usdPrice: number;
    usdRegularPrice: number;
    discount: number;
}

export interface GamePrices {
    prices: RegionPrice[];
    /** When the exchange rates were published. Null when only the backup rates were available. */
    ratesUpdated: string | null;
    /** Only when it was asked for. */
    name?: string;
}

export interface RegionIndexRow {
    code: string;
    currency: string;
    /** Average regular price compared with the US store, e.g. 0.62 = 38% cheaper. */
    ratio: number;
    games: number;
}

export interface PopularGame {
    id: number;
    name: string;
}

/** Everybody without a price list of their own and outside the groups below. */
const US_PRICE = 'AF AG AI AO AQ AS AW BB BF BI BJ BL BM BN BQ BS BV BW CC CD CF CG CI CK CM CU CV CW CX DJ DM DO EH ER ET FJ FK FM GA GD GH GL GM GN GQ GU GW HM HT IO IR IS JM KE KH KI KM KN KP KY LA LC LR LS MF MG MH ML MM MN MO MP MR MS MU MV MW MZ NA NE NF NG NR NU PG PM PN PR PW RW SB SC SH SL SN SO SS ST SX SZ TC TD TF TG TK TL TO TT TV TZ UG UM VC VG VI VU WF WS YT ZM ZW';

export const REGIONS: Region[] = [
    { code: 'US', name: 'United States', flag: '🇺🇸', group: 'Americas', col: 1, row: 2, countries: US_PRICE.split(' ') },
    { code: 'CA', name: 'Canada', flag: '🇨🇦', group: 'Americas', col: 1, row: 1 },
    { code: 'MX', name: 'Mexico', flag: '🇲🇽', group: 'Americas', col: 1, row: 3 },
    { code: 'CR', name: 'Costa Rica', flag: '🇨🇷', group: 'Americas', col: 2, row: 3 },
    { code: 'CO', name: 'Colombia', flag: '🇨🇴', group: 'Americas', col: 2, row: 4 },
    { code: 'BR', name: 'Brazil', flag: '🇧🇷', group: 'Americas', col: 3, row: 4 },
    { code: 'PE', name: 'Peru', flag: '🇵🇪', group: 'Americas', col: 2, row: 5 },
    { code: 'UY', name: 'Uruguay', flag: '🇺🇾', group: 'Americas', col: 3, row: 5 },
    { code: 'CL', name: 'Chile', flag: '🇨🇱', group: 'Americas', col: 2, row: 6 },
    { code: 'AR', name: 'Argentina', flag: '🇦🇷', group: 'Americas', col: 3, row: 6, tier: 'LATAM-USD', countries: ['BO', 'BZ', 'EC', 'GT', 'GY', 'HN', 'NI', 'PA', 'PY', 'SR', 'SV', 'VE'] },
    { code: 'NO', name: 'Norway', flag: '🇳🇴', group: 'Europe', col: 6, row: 1 },
    { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', group: 'Europe', col: 5, row: 2, tier: 'pound', countries: ['GG', 'GS', 'IM', 'JE'] },
    { code: 'DE', name: 'Eurozone', flag: '🇪🇺', group: 'Europe', col: 6, row: 2, tier: 'euro', countries: ['AD', 'AL', 'AT', 'AX', 'BA', 'BE', 'BG', 'CY', 'CZ', 'DK', 'EE', 'ES', 'FI', 'FO', 'FR', 'GF', 'GI', 'GP', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MC', 'ME', 'MK', 'MQ', 'MT', 'NC', 'NL', 'PF', 'PT', 'RE', 'RO', 'RS', 'SE', 'SI', 'SJ', 'SK', 'SM', 'VA'] },
    { code: 'PL', name: 'Poland', flag: '🇵🇱', group: 'Europe', col: 7, row: 2 },
    { code: 'CH', name: 'Switzerland', flag: '🇨🇭', group: 'Europe', col: 6, row: 3, tier: 'Swiss franc', countries: ['LI'] },
    { code: 'UA', name: 'Ukraine', flag: '🇺🇦', group: 'Europe', col: 8, row: 2 },
    { code: 'RU', name: 'Russia', flag: '🇷🇺', group: 'CIS', col: 9, row: 1 },
    { code: 'KZ', name: 'Kazakhstan', flag: '🇰🇿', group: 'CIS', col: 9, row: 2 },
    { code: 'AZ', name: 'Azerbaijan', flag: '🇦🇿', group: 'CIS', col: 8, row: 3, tier: 'CIS-USD', countries: ['AM', 'BY', 'GE', 'KG', 'MD', 'TJ', 'TM', 'UZ'] },
    { code: 'TR', name: 'Turkey', flag: '🇹🇷', group: 'Middle East & Africa', col: 7, row: 3, tier: 'MENA-USD', countries: ['BH', 'DZ', 'EG', 'IQ', 'JO', 'LB', 'LY', 'MA', 'OM', 'PS', 'SD', 'SY', 'TN', 'YE'] },
    { code: 'IL', name: 'Israel', flag: '🇮🇱', group: 'Middle East & Africa', col: 7, row: 4 },
    { code: 'KW', name: 'Kuwait', flag: '🇰🇼', group: 'Middle East & Africa', col: 8, row: 4 },
    { code: 'QA', name: 'Qatar', flag: '🇶🇦', group: 'Middle East & Africa', col: 9, row: 4 },
    { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', group: 'Middle East & Africa', col: 8, row: 5 },
    { code: 'AE', name: 'UAE', flag: '🇦🇪', group: 'Middle East & Africa', col: 9, row: 5 },
    { code: 'ZA', name: 'South Africa', flag: '🇿🇦', group: 'Middle East & Africa', col: 7, row: 6 },
    { code: 'PK', name: 'Pakistan', flag: '🇵🇰', group: 'Asia-Pacific', col: 9, row: 3, tier: 'SASIA-USD', countries: ['BD', 'BT', 'LK', 'NP'] },
    { code: 'IN', name: 'India', flag: '🇮🇳', group: 'Asia-Pacific', col: 10, row: 3 },
    { code: 'CN', name: 'China', flag: '🇨🇳', group: 'Asia-Pacific', col: 10, row: 2 },
    { code: 'KR', name: 'South Korea', flag: '🇰🇷', group: 'Asia-Pacific', col: 11, row: 2 },
    { code: 'JP', name: 'Japan', flag: '🇯🇵', group: 'Asia-Pacific', col: 12, row: 2 },
    { code: 'HK', name: 'Hong Kong', flag: '🇭🇰', group: 'Asia-Pacific', col: 11, row: 3 },
    { code: 'TW', name: 'Taiwan', flag: '🇹🇼', group: 'Asia-Pacific', col: 12, row: 3 },
    { code: 'TH', name: 'Thailand', flag: '🇹🇭', group: 'Asia-Pacific', col: 10, row: 4 },
    { code: 'VN', name: 'Vietnam', flag: '🇻🇳', group: 'Asia-Pacific', col: 11, row: 4 },
    { code: 'PH', name: 'Philippines', flag: '🇵🇭', group: 'Asia-Pacific', col: 12, row: 4 },
    { code: 'MY', name: 'Malaysia', flag: '🇲🇾', group: 'Asia-Pacific', col: 10, row: 5 },
    { code: 'SG', name: 'Singapore', flag: '🇸🇬', group: 'Asia-Pacific', col: 11, row: 5 },
    { code: 'ID', name: 'Indonesia', flag: '🇮🇩', group: 'Asia-Pacific', col: 10, row: 6 },
    { code: 'AU', name: 'Australia', flag: '🇦🇺', group: 'Asia-Pacific', col: 11, row: 6 },
    { code: 'NZ', name: 'New Zealand', flag: '🇳🇿', group: 'Asia-Pacific', col: 12, row: 6 },
];

export const REGION_BY_CODE: Record<string, Region> = Object.fromEntries(REGIONS.map((r) => [r.code, r]));

const STORES: Record<string, string> = Object.fromEntries(REGIONS.flatMap((region) => [region.code, ...(region.countries ?? [])].map((country) => [country, region.code])));

/** The region whose prices a country gets. Steam charges the United States price wherever it has no other. */
export const storeOf = (country: string) => STORES[country] ?? 'US';

/** What people also type when they look for a country. */
export const OTHER_NAMES: Record<string, string> = {
    US: 'usa america', GB: 'uk great britain england scotland wales northern ireland', DE: 'deutschland europe', AE: 'united arab emirates dubai',
    TR: 'turkiye', KR: 'korea', CZ: 'czech republic', NL: 'holland', CI: 'ivory coast', CD: 'dr congo', CV: 'cape verde', MM: 'burma', SZ: 'swaziland', MO: 'macao', HK: 'hongkong', BR: 'brasil', VA: 'holy see',
};

/** These use their group's price, but some games aren't sold there at all. */
export const PARTLY_SOLD = ['BY', 'VE'];

export const POPULAR_GAMES: PopularGame[] = [
    { id: 1245620, name: 'ELDEN RING' },
    { id: 1091500, name: 'Cyberpunk 2077' },
    { id: 1086940, name: "Baldur's Gate 3" },
    { id: 413150, name: 'Stardew Valley' },
    { id: 1174180, name: 'Red Dead Redemption 2' },
    { id: 292030, name: 'The Witcher 3: Wild Hunt' },
    { id: 990080, name: 'Hogwarts Legacy' },
    { id: 2358720, name: 'Black Myth: Wukong' },
];

export const steamImage = (id: number | string) =>
    `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${id}/header.jpg`;

const PRICE_TTL = 60 * 60 * 3;
const RATES_TTL = 60 * 60 * 12;

// Units of each currency per US dollar on 29 Dec 2026. Only used when the live rates can't be loaded.
const BACKUP_RATES: Record<string, number> = {
    USD: 1, EUR: 0.93644, GBP: 0.78283, CNY: 6.6916, INR: 93.525, BRL: 5.6668, JPY: 162.57, RUB: 82.081, CHF: 0.86483,
    CAD: 1.4353, AUD: 1.537, NZD: 1.8597, PLN: 4.155, KRW: 1338.6, HKD: 7.8383, TWD: 33.112, SGD: 1.3011, IDR: 18462,
    MYR: 4.1676, PHP: 64.353, THB: 34.05, VND: 25974, ZAR: 17.842, MXN: 19.907, CLP: 1015, COP: 3408.5, PEN: 3.4955,
    UYU: 41.461, CRC: 443.78, SAR: 3.75, AED: 3.6725, QAR: 3.64, KWD: 0.31225, ILS: 3.3208, KZT: 455.24, UAH: 44.969,
    NOK: 9.9471,
};

async function getRates(): Promise<{ rates: Record<string, number>; updated: string | null }> {
    try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD', {
            next: { revalidate: RATES_TTL },
            signal: AbortSignal.timeout(8000),
        });
        const data = await res.json();
        if (data.result === 'success' && data.rates?.EUR) {
            return { rates: data.rates, updated: new Date(data.time_last_update_unix * 1000).toISOString() };
        }
    } catch {
        // fall through to the backup rates
    }
    return { rates: BACKUP_RATES, updated: null };
}

type PriceOverview = { currency: string; initial: number; final: number; discount_percent: number };
type AppDetails = Record<string, { success: boolean; data?: { price_overview?: PriceOverview } | [] }>;

async function fetchRegion(ids: string, code: string): Promise<AppDetails | null> {
    // Steam drops the odd connection, so each region gets a second try.
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const res = await fetch(
                `https://store.steampowered.com/api/appdetails?appids=${ids}&cc=${code}&filters=price_overview`,
                { next: { revalidate: PRICE_TTL }, signal: AbortSignal.timeout(8000) },
            );
            if (res.ok) return await res.json();
            if (res.status === 429) return null;
        } catch {
            // retry
        }
    }
    return null;
}

/** Loads every region for one or more games, a few requests at a time. */
async function fetchAllRegions(ids: string): Promise<Record<string, AppDetails>> {
    const out: Record<string, AppDetails> = {};
    const queue = [...REGIONS];
    // Give up on slow regions so a Steam outage can't stall a page build.
    const deadline = Date.now() + 20_000;
    const worker = async () => {
        for (let region = queue.shift(); region && Date.now() < deadline; region = queue.shift()) {
            const data = await fetchRegion(ids, region.code);
            if (data) out[region.code] = data;
        }
    };
    await Promise.all(Array.from({ length: 10 }, worker));
    return out;
}

const priceOf = (details: AppDetails | undefined, id: number | string): PriceOverview | undefined => {
    const data = details?.[id]?.data;
    return data && !Array.isArray(data) ? data.price_overview : undefined;
};

export async function getGamePrices(id: number | string): Promise<GamePrices> {
    const [{ rates, updated }, byRegion] = await Promise.all([getRates(), fetchAllRegions(String(id))]);

    const prices = REGIONS.flatMap((region) => {
        const price = priceOf(byRegion[region.code], id);
        const rate = price && rates[price.currency];
        if (!price || !rate) return [];
        const local = price.final / 100;
        const regular = price.initial / 100;
        return [{
            code: region.code,
            localPrice: local,
            localCurrency: price.currency,
            localRegularPrice: regular,
            usdPrice: Number((local / rate).toFixed(2)),
            usdRegularPrice: Number((regular / rate).toFixed(2)),
            discount: price.discount_percent,
        }];
    }).sort((a, b) => a.usdPrice - b.usdPrice);

    return { prices, ratesUpdated: updated };
}

/** The title of a game, for links that only carry its number. */
export async function getGameName(id: string): Promise<string | undefined> {
    try {
        const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${id}&filters=basic&l=english`, { next: { revalidate: 60 * 60 * 24 * 7 }, signal: AbortSignal.timeout(8000) });
        return (await res.json())?.[id]?.data?.name;
    } catch {
        return undefined;
    }
}

/** Average regular price in each region compared with the US, across the popular games. */
export async function getRegionIndex(): Promise<{ rows: RegionIndexRow[]; ratesUpdated: string | null }> {
    const ids = POPULAR_GAMES.map((game) => game.id).join(',');
    const [{ rates, updated }, byRegion] = await Promise.all([getRates(), fetchAllRegions(ids)]);

    const rows = REGIONS.flatMap((region) => {
        let currency = '';
        const ratios = POPULAR_GAMES.flatMap((game) => {
            const here = priceOf(byRegion[region.code], game.id);
            const us = priceOf(byRegion.US, game.id);
            const rate = here && rates[here.currency];
            if (!here || !us || !rate) return [];
            currency = here.currency;
            return [here.initial / rate / us.initial];
        });
        if (!ratios.length) return [];
        return [{
            code: region.code,
            currency,
            ratio: ratios.reduce((sum, r) => sum + r, 0) / ratios.length,
            games: ratios.length,
        }];
    }).sort((a, b) => a.ratio - b.ratio);

    return { rows, ratesUpdated: updated };
}
