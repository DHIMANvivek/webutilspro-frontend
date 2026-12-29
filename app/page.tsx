import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import ToolDirectory from '@/components/home/ToolDirectory';
import { getGamePrices, POPULAR_GAMES, REGION_BY_CODE, REGIONS } from '@/lib/steam';

// Refresh the Steam price preview every 3 hours.
export const revalidate = 10800;

const PREVIEW_REGIONS = ['US', 'GB', 'BR', 'IN', 'TR', 'CH'];

export default async function HomePage() {
    return (
        <div className="wup-page-shell">
            <ToolDirectory feature={<SteamFeature />} />
        </div>
    );
}

async function SteamFeature() {
    const game = POPULAR_GAMES[0];
    const { prices } = await getGamePrices(game.id);
    const preview = prices.filter((price) => PREVIEW_REGIONS.includes(price.code));
    const highest = preview[preview.length - 1]?.usdPrice;

    return (
        <section className="container-custom pt-10 md:pt-14">
            <Link href="/tools/steam-region-pricing" className="group grid gap-7 rounded-2xl bg-ink p-6 text-white md:grid-cols-2 md:items-center md:gap-12 md:p-10">
                <div>
                    <h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">Steam prices by country</h2>
                    <p className="mt-3 max-w-md text-base leading-7 text-[#c5cde4]">
                        The same game can cost half as much in another country. Compare any Steam game across {REGIONS.length} regional stores.
                    </p>
                    <span className="mt-6 inline-flex h-12 items-center gap-2 rounded-lg bg-white px-5 font-semibold text-ink">
                        Compare prices <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                </div>
                {highest && (
                    <div>
                        <p className="text-sm text-[#c5cde4]">{game.name} right now, in US dollars</p>
                        <ul className="mt-3 space-y-2.5">
                            {preview.map((price) => (
                                <li key={price.code} className="grid grid-cols-[7.5rem_1fr_3.75rem] items-center gap-3 text-sm">
                                    <span className="truncate">{REGION_BY_CODE[price.code].name}</span>
                                    <span className="h-2.5 rounded-r bg-[#8fa3ff]" style={{ width: `${(price.usdPrice / highest) * 100}%` }} aria-hidden="true" />
                                    <span className="text-right font-semibold tabular-nums">${price.usdPrice.toFixed(2)}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </Link>
        </section>
    );
}
