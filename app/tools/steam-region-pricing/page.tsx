import { Metadata } from 'next';
import Link from 'next/link';
import SteamPricingClient from '@/components/tools/SteamPricing/SteamPricingClient';
import Breadcrumbs from '@/components/Breadcrumbs';
import RelatedTools from '@/components/RelatedTools';
import ToolVideo from '@/components/ToolVideo';
import { getGamePrices, getRegionIndex, POPULAR_GAMES, REGIONS, REGION_BY_CODE, type RegionIndexRow } from '@/lib/steam';
import { generateBreadcrumb, generateToolSchema, SITE_URL } from '@/lib/seo';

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

const NAMES = new Intl.DisplayNames('en', { type: 'region' });
const SHARED = REGIONS.filter((region) => region.tier);

const FAQS = [
    ['Are Steam prices different in different countries?', `Yes. Steam runs separate regional stores, and publishers can set a different price in each one. This page compares ${REGIONS.length} of them.`],
    ['Why are games cheaper in some countries?', 'Publishers lower prices in developing economies to maximize sales volume where disposable income is lower. If they charged US prices everywhere, they would sell very few copies in those regions.'],
    ['How do I check if a Steam game has regional pricing?', 'Search for the game above. If the USD prices differ between countries by more than a few percent, the publisher is using regional pricing.'],
    ['Can I use a VPN to buy games cheaper?', 'Doing that breaks Steam\'s Subscriber Agreement, which forbids "IP proxying or other methods to disguise the place of your residence". Valve can end access to accounts that do it. This tool is for price research only.'],
    ['How often is the price data updated?', 'Steam prices refresh about every 3 hours, and exchange rates refresh daily.'],
    ['Why is a game missing in my country?', 'Publishers choose where they sell. Some games aren\'t offered in a region because of licences or local age rating rules, and then Steam lists no price for it. Those countries stay dark on the map.'],
];

export default async function SteamPricingPage() {
    const initialGame = POPULAR_GAMES[0];
    const [initialData, index] = await Promise.all([getGamePrices(initialGame.id), getRegionIndex()]);

    // Only rank regions where most of the popular games are sold.
    const ranked = index.rows.filter((row) => row.games >= 6);
    const row = (code: string) => index.rows.find((item) => item.code === code);
    const cheapest = ranked.slice(0, 3).map((item) => REGION_BY_CODE[item.code].name);

    return (
        <div className="wup-page-shell">
            <section className="wup-mat">
                <div className="container-custom pb-8 pt-5 md:pb-10 md:pt-6">
                    <Breadcrumbs items={[{ name: 'Tools', href: '/#tools' }, { name: 'Steam prices by country', href: PATH }]} />
                    <h1 className="wup-title">Steam Global Pricing Map</h1>
                    <p className="mt-3 max-w-3xl text-[1.0625rem] leading-7 text-mat-text md:text-lg md:leading-8">
                        Games cost different amounts in different countries. Compare Steam prices by country for any game, across {REGIONS.length} regional stores.
                    </p>
                    <div id="pricing-explorer" className="mt-6 scroll-mt-20 md:mt-7">
                        <SteamPricingClient popular={POPULAR_GAMES} initialGame={initialGame} initialData={initialData} />
                    </div>
                </div>
                <div className="wup-ruler" aria-hidden="true" />
            </section>

            {ranked.length > 0 && (
                <section id="cheapest-region" className="container-custom scroll-mt-20 pt-12 md:pt-16">
                    <h2 className="wup-heading">Which Steam region is the cheapest?</h2>
                    <p className="mt-4 max-w-3xl text-[1.0625rem] leading-8 text-[#2b3b36]">
                        Right now the lowest regular prices are in {cheapest[0]}, followed by {cheapest[1]} and {cheapest[2]}. This is the average regular price
                        of {POPULAR_GAMES.length} popular games, before any sale, compared with the US store. A single game can differ a lot, so check yours above.
                    </p>
                    <ol className="wup-sheet mt-6 columns-1 gap-10 p-4 sm:columns-2 md:p-6 lg:columns-3">
                        {ranked.map((item, position) => (
                            <li key={item.code} className={`flex break-inside-avoid items-baseline gap-3 border-b border-line px-2 py-2.5 text-[0.9375rem] ${position < 3 ? 'bg-rule-soft' : ''}`}>
                                <span className="w-6 shrink-0 tabular-nums text-muted">{position + 1}</span>
                                <span className="flex-1 font-bold">{REGION_BY_CODE[item.code].name} <span className="text-sm font-normal text-muted">{item.currency}</span></span>
                                <span className="tabular-nums">{item.code === 'US' ? 'US price' : versusUs(item.ratio)}</span>
                            </li>
                        ))}
                    </ol>
                    <p className="mt-3 text-[0.9375rem] leading-6 text-muted">
                        Based on {POPULAR_GAMES.map((game) => game.name).join(', ')}. Countries that sell fewer than 6 of these games aren&apos;t ranked.
                    </p>
                </section>
            )}

            <div className="container-custom py-12 md:py-16">
                <article className="wup-article">
                    <h2>Steam prices in Argentina</h2>
                    <p>
                        Argentina was one of the cheapest Steam regions for years. In November 2023 Steam stopped selling in pesos there and moved the store to
                        US dollars, with its own Latin America price tier (LATAM-USD). Prices rose for many games, though some publishers still set lower ones.
                        {versusUsSentence(row('AR'))}
                    </p>

                    <h2>Steam prices in Turkey</h2>
                    <p>
                        Turkey changed at the same time. Steam replaced the lira with US dollars under a Middle East and North Africa tier (MENA-USD), because the
                        lira&apos;s value moved too quickly for publishers to keep prices steady.
                        {versusUsSentence(row('TR'))}
                    </p>

                    <h2 id="price-groups">Which price does your country get?</h2>
                    <p>
                        {REGIONS.length - SHARED.length - 1} countries have a price list of their own, from Australia to Vietnam. The others share one. To find out which, we asked Steam for
                        the prices of {POPULAR_GAMES.length} games in all 249 countries and territories on 29 December 2026 and put those with identical prices together.
                    </p>
                    <div className="wup-scroll">
                        <table className="wup-table">
                            <thead><tr><th scope="col">Price group</th><th scope="col">Countries that share it</th></tr></thead>
                            <tbody>
                                {SHARED.map((region) => (
                                    <tr key={region.code}>
                                        <th scope="row" className="min-w-[8rem] first-letter:uppercase">{region.tier}</th>
                                        <td>{[region.code === 'DE' ? 'Germany' : region.name, ...region.countries!.map((code) => NAMES.of(code)!)].sort((a, b) => a.localeCompare(b, 'en')).join(', ')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p>
                        Everyone else gets the United States price. That includes most of Africa, and countries such as Cambodia, Mongolia and Iceland. Belarus and Venezuela get their
                        group&apos;s price, but some games are missing there: four of our eight in Belarus and one in Venezuela.{' '}
                        <Link href="/guides/steam-price-groups">The guide to Steam&apos;s price groups</Link> has all the numbers.
                    </p>

                    <h2 id="next-sale">When is the next Steam sale?</h2>
                    <p>
                        Valve announces its seasonal sales long before they start. These are the dates from its{' '}
                        <a href="https://store.steampowered.com/news/group/4145017/view/668369251018480124" target="_blank" rel="noopener noreferrer">schedule for 2027</a>:
                    </p>
                    <ul>
                        <li><strong>Winter Sale 2026:</strong> 17 December 2026 to 4 January 2027</li>
                        <li><strong>Spring Sale 2027:</strong> 18 to 25 March</li>
                        <li><strong>Summer Sale 2027:</strong> 24 June to 8 July</li>
                    </ul>
                    <p>
                        The autumn sale isn&apos;t on the schedule yet. In 2026 it ran from 1 to 8 October. During the winter sale, each of our {POPULAR_GAMES.length} games had the same percentage off in
                        every store that sells it, so a sale hardly changes the order of the countries. The map above always includes the current sale, while the ranking uses regular prices.
                    </p>

                    <h2>Understanding Steam Regional Pricing</h2>
                    <p>
                        Steam games are not priced equally across the globe. Publishers set different prices for different regions based on local purchasing power, economic conditions, and
                        currency stability. This tool helps you visualize these disparities, so you can see at a glance where a game costs far less, or more, than it does in your country.
                    </p>
                    <h3>Purchasing Power Parity (PPP)</h3>
                    <p>
                        Valve suggests regional prices that take local purchasing power into account, so games are often cheaper in countries with lower average incomes. Publishers can
                        follow the suggestion or set their own price.
                    </p>
                    <h3>The &apos;Argentina&apos; &amp; &apos;Turkey&apos; Effect</h3>
                    <p>
                        Historically, Argentina and Turkey had the lowest Steam prices due to currency devaluation. In late 2023, Steam switched these regions to USD pricing (LATAM-USD and
                        MENA-USD), significantly changing the global pricing landscape.
                    </p>
                    <h3>Region Locking</h3>
                    <p>
                        To prevent abuse, Steam restricts gifting between regions with very different prices, and you cannot switch your store region without a valid local payment method.
                    </p>
                    <h3>Currency Conversion Realities</h3>
                    <p>
                        Exchange rates here update daily. Banks may add foreign transaction fees, so the real cost to you can be a few percent higher than the conversion shown.
                    </p>

                    <h2>How to use this tool</h2>
                    <ol>
                        <li>Type the name of the game you want to check in the search box, and select it from the results.</li>
                        <li>Choose the country you want to compare with. We start with the United States.</li>
                        <li>Read the map: yellow countries are cheaper than yours, red ones cost more, and grey ones are about the same.</li>
                        <li>Use the list to see every country from cheapest to most expensive, with the price in its own currency. The search box above the list also finds countries that share a price group.</li>
                    </ol>
                    <ToolVideo id="steam-region-pricing" heading={false} />

                    <h2>Frequently asked questions</h2>
                    {FAQS.map(([question, answer]) => (
                        <section key={question} className="!mt-6">
                            <h3 className="!mt-0">{question}</h3>
                            <p className="mt-2">{answer}</p>
                        </section>
                    ))}
                </article>
            </div>

            <RelatedTools ids={['passport-visa-map', 'qr-code-generator', 'timestamp-converter']} />

            <p className="container-custom pb-10 text-[0.9375rem] text-muted">
                WebUtilsPro isn&apos;t affiliated with Valve or Steam. See our <Link href="/disclaimer" className="underline underline-offset-2">disclaimer</Link>.
            </p>

            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify([
                        generateBreadcrumb([
                            { name: 'Home', url: SITE_URL },
                            { name: 'Tools', url: `${SITE_URL}/#tools` },
                            { name: 'Steam prices by country', url: `${SITE_URL}${PATH}` },
                        ]),
                        generateToolSchema({ name: 'Steam Prices by Country', description: `Compare any Steam game's price across ${REGIONS.length} regional stores.`, url: `${SITE_URL}${PATH}`, category: 'GameApplication' }),
                    ]),
                }}
            />
        </div>
    );
}
