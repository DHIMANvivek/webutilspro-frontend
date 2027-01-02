import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import OpenSource from '@/components/home/OpenSource';
import PasteBench from '@/components/home/PasteBench';
import ToolIndex from '@/components/home/ToolIndex';
import { GUIDES } from '@/content/guides';
import { TOOL_NOTES } from '@/content/tool-notes';
import { getGamePrices, POPULAR_GAMES, REGION_BY_CODE, REGIONS } from '@/lib/steam';
import { getTool, POPULAR_TOOL_IDS, TOOLS } from '@/lib/tools';

// Refresh the Steam price preview every 3 hours.
export const revalidate = 10800;

const PREVIEW_REGIONS = ['US', 'GB', 'BR', 'IN', 'TR', 'CH'];
const ON_DEVICE = TOOLS.filter((tool) => TOOL_NOTES[tool.id].runs === 'device').length;

export default async function HomePage() {
    return (
        <div className="wup-page-shell">
            <section className="wup-mat">
                <div className="container-custom pb-8 pt-5 md:pb-10 md:pt-12">
                    <Link href="/aviator" className="mb-5 flex min-h-11 items-center gap-2.5 rounded-md bg-rule-soft py-1.5 pl-2 pr-3.5 font-bold text-ink md:hidden">
                        <img src="/aviator/icon.webp" width={32} height={32} alt="" className="h-8 w-8 rounded-md" />
                        Talk to your computer
                        <ArrowRight className="ml-auto h-4 w-4" aria-hidden="true" />
                    </Link>
                    <h1 className="font-display text-[2.5rem] font-extrabold leading-[1.02] tracking-[-0.035em] [text-wrap:balance] md:text-[3.25rem] lg:text-[4rem]">
                        Free online tools for developers
                    </h1>
                    <p className="mt-3 max-w-[56rem] text-lg leading-7 text-mat-text md:mt-4 md:text-xl md:leading-8">
                        Paste something and see what it is. Then open it in the right tool, already filled in.
                    </p>
                    <div className="mt-6 grid gap-5 md:mt-8 xl:grid-cols-[1fr_22rem]">
                        <PasteBench />
                        <AviatorFeature />
                    </div>
                    <nav aria-label="Popular tools" className="mt-5 flex flex-wrap items-center gap-x-5 md:mt-6">
                        <span className="text-mat-text">Popular:</span>
                        {POPULAR_TOOL_IDS.slice(0, 6).map(getTool).map((tool) => (
                            <Link key={tool.id} href={tool.href} className="flex min-h-10 items-center font-bold underline decoration-white/40 underline-offset-4 hover:decoration-white">{tool.name}</Link>
                        ))}
                    </nav>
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

/** Our own app, next to the paste box. Phones get a single line above the headline instead, because Aviator is for computers. */
function AviatorFeature() {
    return (
        <aside aria-labelledby="aviator" className="hidden items-center gap-6 rounded-lg bg-gradient-to-br from-[#04170f] via-[#0a3324] to-[#14573c] p-5 shadow-sheet ring-1 ring-white/15 md:flex xl:flex-col xl:items-stretch xl:gap-4">
            <img src="/aviator/answered.webp" width={800} height={390} alt="The Aviator bar. You: When’s my design review? Aviator: Thursday at 2 pm." className="h-auto w-64 shrink-0 xl:w-full" />
            <div className="flex flex-1 flex-col">
                <h2 id="aviator" className="font-display text-2xl font-extrabold leading-tight tracking-[-0.02em]">Talk to your computer</h2>
                <p className="mt-1.5 leading-6 text-mat-text">
                    Aviator clicks and types for you, with the AI you already have. Free, for Mac, Windows and Linux.
                </p>
                <p className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-4">
                    <Link href="/aviator" className="btn-rule">See Aviator <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                    <Link href="/guides/ai-computer-control" className="font-bold underline decoration-white/40 underline-offset-4 hover:decoration-white">How it compares</Link>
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
