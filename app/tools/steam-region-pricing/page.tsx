import { Metadata } from 'next';
import Link from 'next/link';
import SteamPricingClient from '@/components/tools/SteamPricing/SteamPricingClient';
import ToolContentSection from '@/components/shared/ToolContentSection';
import Breadcrumbs from '@/components/Breadcrumbs';
import RelatedTools from '@/components/RelatedTools';
import { getGamePrices, getRegionIndex, POPULAR_GAMES, REGIONS, REGION_BY_CODE, type RegionIndexRow } from '@/lib/steam';
import { generateBreadcrumb, SITE_URL } from '@/lib/seo';

const PATH = '/tools/steam-region-pricing';

// Refresh the prices built into the page every 3 hours.
export const revalidate = 10800;

export const metadata: Metadata = {
    title: 'Steam Prices by Country: Regional Price Checker',
    description: `Compare Steam prices by country for any game. See the price in ${REGIONS.length} regional stores, including Argentina and Turkey, converted to USD with daily exchange rates.`,
    keywords: 'steam prices by country, steam regional pricing, steam price comparison by country, steam region prices, cheapest steam region, steam turkey price, steam argentina price',
    alternates: { canonical: PATH },
    openGraph: {
        type: 'website',
        siteName: 'WebUtilsPro',
        url: PATH,
        title: 'Steam Prices by Country',
        description: `Compare any Steam game's price across ${REGIONS.length} regional stores.`,
        images: ['/og-image.png'],
    },
};

const versusUs = (ratio: number) => {
    const percent = Math.round((ratio - 1) * 100);
    if (percent === 0) return 'Same as US';
    return percent < 0 ? `${-percent}% cheaper` : `${percent}% dearer`;
};

const versusUsSentence = (row?: RegionIndexRow) => {
    if (!row) return '';
    const percent = Math.round((row.ratio - 1) * 100);
    const name = REGION_BY_CODE[row.code].name;
    if (percent === 0) return ` Across the popular games we track, ${name} currently averages about the same as the US.`;
    return ` Across the popular games we track, ${name} currently averages ${Math.abs(percent)}% ${percent < 0 ? 'less' : 'more'} than the US.`;
};

export default async function SteamPricingPage() {
    const initialGame = POPULAR_GAMES[0];
    const [initialData, index] = await Promise.all([getGamePrices(initialGame.id), getRegionIndex()]);

    // Only rank regions where most of the popular games are sold.
    const ranked = index.rows.filter((row) => row.games >= 6);
    const row = (code: string) => index.rows.find((item) => item.code === code);
    const cheapest = ranked.slice(0, 3).map((item) => REGION_BY_CODE[item.code].name);

    return (
        <div className="wup-page-shell">
            <section className="wup-page-hero">
                <div className="container-custom">
                    <Breadcrumbs items={[{ name: 'Tools', href: '/#tools' }, { name: 'Steam prices by country', href: PATH }]} />
                    <h1 className="wup-title">Steam Global Pricing Map</h1>
                    <p className="wup-lead">
                        Games cost different amounts in different countries. Compare Steam prices by country for any game, across {REGIONS.length} regional stores.
                    </p>
                </div>
            </section>

            <section id="pricing-explorer" className="container-custom py-6 md:py-8">
                <SteamPricingClient popular={POPULAR_GAMES} initialGame={initialGame} initialData={initialData} />
            </section>

            {ranked.length > 0 && (
                <section id="cheapest-region" className="container-custom py-10 md:py-14">
                    <h2 className="wup-heading">Which Steam region is the cheapest?</h2>
                    <p className="mt-3 max-w-3xl text-base leading-7 text-muted">
                        Right now the lowest regular prices are in {cheapest[0]}, followed by {cheapest[1]} and {cheapest[2]}. This is the average regular price
                        of {POPULAR_GAMES.length} popular games, before any sale, compared with the US store. A single game can differ a lot, so check yours above.
                    </p>
                    <ol className="wup-panel mt-6 columns-1 gap-8 p-4 sm:columns-2 md:p-6 lg:columns-3">
                        {ranked.map((item, position) => (
                            <li key={item.code} className="flex break-inside-avoid items-baseline gap-3 border-b border-line/70 py-2.5 text-sm">
                                <span className="w-6 shrink-0 tabular-nums text-muted">{position + 1}</span>
                                <span className="flex-1 font-medium text-ink">
                                    {REGION_BY_CODE[item.code].name} <span className="text-xs font-normal text-muted">{item.currency}</span>
                                </span>
                                <span className="tabular-nums text-ink">{item.code === 'US' ? 'US price' : versusUs(item.ratio)}</span>
                            </li>
                        ))}
                    </ol>
                    <p className="mt-3 text-sm leading-6 text-muted">
                        Based on {POPULAR_GAMES.map((game) => game.name).join(', ')}. Countries that sell fewer than 6 of these games aren&apos;t ranked.
                    </p>
                </section>
            )}

            <section className="container-custom grid gap-5 pb-14 md:grid-cols-2">
                <article className="wup-panel p-5 md:p-7">
                    <h2 className="font-display text-xl font-semibold text-ink">Steam prices in Argentina</h2>
                    <p className="mt-3 text-base leading-7 text-muted">
                        Argentina was one of the cheapest Steam regions for years. In November 2023 Steam stopped selling in pesos there and moved the store to
                        US dollars, with its own Latin America price tier (LATAM-USD). Prices rose for many games, though some publishers still set lower ones.
                        {versusUsSentence(row('AR'))}
                    </p>
                </article>
                <article className="wup-panel p-5 md:p-7">
                    <h2 className="font-display text-xl font-semibold text-ink">Steam prices in Turkey</h2>
                    <p className="mt-3 text-base leading-7 text-muted">
                        Turkey changed at the same time. Steam replaced the lira with US dollars under a Middle East and North Africa tier (MENA-USD), because the
                        lira&apos;s value moved too quickly for publishers to keep prices steady.
                        {versusUsSentence(row('TR'))}
                    </p>
                </article>
            </section>

            <ToolContentSection
                title="Understanding Steam Regional Pricing"
                intro="Steam games are not priced equally across the globe. Publishers set different prices for different regions based on local purchasing power, economic conditions, and currency stability. This tool helps you visualize these disparities, so you can see at a glance where a game costs far less, or more, than it does in your country."
                features={[
                    {
                        title: 'Purchasing Power Parity (PPP)',
                        description: 'Valve suggests regional prices that take local purchasing power into account, so games are often cheaper in countries with lower average incomes. Publishers can follow the suggestion or set their own price.',
                    },
                    {
                        title: "The 'Argentina' & 'Turkey' Effect",
                        description: 'Historically, Argentina and Turkey had the lowest Steam prices due to currency devaluation. In late 2023, Steam switched these regions to USD pricing (LATAM-USD and MENA-USD), significantly changing the global pricing landscape.',
                    },
                    {
                        title: 'Region Locking',
                        description: 'To prevent abuse, Steam restricts gifting between regions with very different prices, and you cannot switch your store region without a valid local payment method.',
                    },
                    {
                        title: 'Currency Conversion Realities',
                        description: 'Exchange rates here update daily. Banks may add foreign transaction fees, so the real cost to you can be a few percent higher than the conversion shown.',
                    },
                ]}
                howTo={[
                    'Type the name of the game you want to check in the search box.',
                    'Select the correct game from the results.',
                    'Choose the country you want to compare with. We start with the United States.',
                    'Read the map: blue countries are cheaper than yours, orange ones cost more.',
                    'Use the list to see every country from cheapest to most expensive, with the price in its own currency.',
                ]}
                faqs={[
                    {
                        question: 'Are Steam prices different in different countries?',
                        answer: `Yes. Steam runs separate regional stores, and publishers can set a different price in each one. This page compares ${REGIONS.length} of them.`,
                    },
                    {
                        question: 'Why are games cheaper in some countries?',
                        answer: 'Publishers lower prices in developing economies to maximize sales volume where disposable income is lower. If they charged US prices everywhere, they would sell very few copies in those regions.',
                    },
                    {
                        question: 'How do I check if a Steam game has regional pricing?',
                        answer: 'Search for the game above. If the USD prices differ between countries by more than a few percent, the publisher is using regional pricing.',
                    },
                    {
                        question: 'Can I use a VPN to buy games cheaper?',
                        answer: "Doing that breaks Steam's Subscriber Agreement, and Valve can restrict accounts that hide their location to get a lower price. This tool is for price research only.",
                    },
                    {
                        question: 'How often is the price data updated?',
                        answer: 'Steam prices refresh about every 3 hours, and exchange rates refresh daily.',
                    },
                ]}
            />

            <RelatedTools
                tools={[
                    { name: 'Passport Visa Map', href: '/tools/passport-visa-map' },
                    { name: 'QR Code Generator', href: '/tools/qr-code-generator' },
                    { name: 'Timestamp Converter', href: '/tools/timestamp-converter' },
                ]}
            />

            <p className="container-custom pb-10 text-sm text-muted">
                WebUtilsPro isn&apos;t affiliated with Valve or Steam. See our <Link href="/disclaimer" className="underline underline-offset-2">disclaimer</Link>.
            </p>

            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(generateBreadcrumb([
                        { name: 'Home', url: SITE_URL },
                        { name: 'Tools', url: `${SITE_URL}/#tools` },
                        { name: 'Steam prices by country', url: `${SITE_URL}${PATH}` },
                    ])),
                }}
            />
        </div>
    );
}
