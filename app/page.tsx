import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import OpenSource from '@/components/home/OpenSource';
import PasteBench from '@/components/home/PasteBench';
import ToolIndex from '@/components/home/ToolIndex';
import { GUIDES } from '@/content/guides';
import { TOOL_NOTES } from '@/content/tool-notes';
import { getGamePrices, POPULAR_GAMES, REGION_BY_CODE, REGIONS } from '@/lib/steam';
import { TOOLS } from '@/lib/tools';

// Refresh the Steam price preview every 3 hours.
export const revalidate = 10800;

const PREVIEW_REGIONS = ['US', 'GB', 'BR', 'IN', 'TR', 'CH'];
const ON_DEVICE = TOOLS.filter((tool) => TOOL_NOTES[tool.id].runs === 'device').length;

export default async function HomePage() {
    return (
        <div className="wup-page-shell">
            <section className="wup-mat">
                <div className="container-custom pb-12 pt-10 md:pb-16 md:pt-16">
                    <div className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1fr_29rem]">
                        <div>
                            <h1 className="max-w-[15ch] font-display text-[2.75rem] font-extrabold leading-[1] tracking-[-0.035em] md:text-[4.5rem]">
                                Free online tools for developers
                            </h1>
                            <p className="mt-5 max-w-[40rem] text-lg leading-8 text-mat-text md:text-xl md:leading-9">
                                Paste something and see what it is. Then open it in the right tool, already filled in.
                            </p>
                        </div>
                        <AviatorFeature />
                    </div>
                    <div className="mt-8 md:mt-10"><PasteBench /></div>
                </div>
                <div className="wup-ruler" aria-hidden="true" />
            </section>

            <ToolIndex />
            <OpenSource />
            <SteamFeature />

            <section className="container-custom py-12 md:py-16">
                <div className="flex items-baseline justify-between gap-4">
                    <h2 className="wup-heading">Things we measured</h2>
                    <Link href="/guides" className="shrink-0 font-bold text-accent-strong underline decoration-accent/40 underline-offset-4 hover:decoration-accent-strong">All guides</Link>
                </div>
                <ul className="mt-6 grid gap-x-8 gap-y-8 md:grid-cols-3">
                    {GUIDES.slice(0, 3).map((guide) => (
                        <li key={guide.slug} className="border-t-4 border-rule pt-4">
                            <Link href={`/guides/${guide.slug}`} className="group block">
                                <span className="block font-display text-[2.5rem] font-extrabold leading-none tracking-[-0.03em] text-accent-strong">{guide.finding.value}</span>
                                <span className="mt-1.5 block text-[0.9375rem] leading-6 text-muted">{guide.finding.label}</span>
                                <span className="mt-4 block font-display text-xl font-bold leading-snug group-hover:underline group-hover:underline-offset-4">{guide.title}</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>

            <section className="border-t border-line bg-surface">
                <div className="container-custom grid gap-x-16 gap-y-8 py-12 md:grid-cols-2 md:py-16">
                    <div>
                        <h2 className="wup-heading">Where your data goes</h2>
                        <p className="mt-4 text-lg leading-8 text-muted">
                            {ON_DEVICE} of the {TOOLS.length} tools work without our server. What you type stays in your browser, or goes straight to the service you ask for, such as GitHub.
                            The other {TOOLS.length - ON_DEVICE} need our server, for example to open a website or to receive a webhook. One line below each tool says where your data goes.
                        </p>
                    </div>
                    <div>
                        <h2 className="wup-heading">Who makes this</h2>
                        <p className="mt-4 text-lg leading-8 text-muted">
                            WebUtilsPro is built by Vivek Dhiman, a software developer. The tools need no account and nothing to install. If a tool gives you a
                            wrong answer or you need one that isn&apos;t here, <Link href="/contact" className="font-bold text-accent-strong underline decoration-accent/40 underline-offset-4 hover:decoration-accent-strong">send a message</Link>.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}

function AviatorFeature() {
    return (
        <aside aria-labelledby="aviator" className="items-center gap-6 rounded-lg bg-rule-soft p-5 text-ink shadow-sheet md:flex lg:block lg:p-6">
            <img src="/aviator/answered.webp" width={800} height={390} alt="The Aviator bar. You: When’s my design review? Aviator: Thursday at 2 pm." className="hidden h-auto w-72 shrink-0 md:block lg:-mt-14 lg:w-full" />
            <div>
                <h2 id="aviator" className="font-display text-2xl font-extrabold leading-tight tracking-[-0.02em] lg:mt-3">Talk to your computer</h2>
                <p className="mt-2 leading-7">
                    Aviator is our free app for Mac, Windows and Linux. Say or type what you want, and it clicks and types for you, with the AI you already have.
                </p>
                <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <Link href="/aviator" className="btn-primary">See Aviator <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                    <Link href="/guides/ai-computer-control" className="font-bold text-accent-strong underline decoration-accent/40 underline-offset-4 hover:decoration-accent-strong">How it compares</Link>
                </p>
            </div>
        </aside>
    );
}

async function SteamFeature() {
    const game = POPULAR_GAMES[0];
    const { prices } = await getGamePrices(game.id);
    const preview = prices.filter((price) => PREVIEW_REGIONS.includes(price.code));
    const highest = preview[preview.length - 1]?.usdPrice;

    return (
        <section className="wup-mat">
            <div className="container-custom grid gap-8 py-12 md:grid-cols-2 md:items-center md:gap-14 md:py-16">
                <div>
                    <h2 className="font-display text-[2rem] font-extrabold leading-[1.05] tracking-[-0.025em] md:text-[2.75rem]">Steam prices by country</h2>
                    <p className="mt-4 max-w-md text-lg leading-8 text-mat-text">
                        The same game can cost far less one border over. Look up any Steam game and compare {REGIONS.length} regional stores in US dollars.
                    </p>
                    <Link href="/tools/steam-region-pricing" className="btn-rule mt-6">
                        Compare a game <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>
                {highest && (
                    <div className="wup-sheet p-5 md:p-6">
                        <p className="font-bold">{game.name}, right now</p>
                        <ul className="mt-4 space-y-3">
                            {preview.map((price) => (
                                <li key={price.code} className="grid grid-cols-[7.5rem_1fr_4rem] items-center gap-3 text-[0.9375rem]">
                                    <span className="truncate">{REGION_BY_CODE[price.code].name}</span>
                                    <span className="h-4 rounded-r-sm bg-accent" style={{ width: `${(price.usdPrice / highest) * 100}%` }} aria-hidden="true" />
                                    <span className="text-right font-bold tabular-nums">${price.usdPrice.toFixed(2)}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </section>
    );
}
