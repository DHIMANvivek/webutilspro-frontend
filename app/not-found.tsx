import Link from 'next/link';
import PageHero from '@/components/PageHero';
import ToolSample from '@/components/ToolSample';
import { getTool, POPULAR_TOOL_IDS } from '@/lib/tools';

export const metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
    return (
        <div className="wup-page-shell">
            <PageHero title="This page isn't here" lead="The address may have a typing mistake, or the page was taken down.">
                <p className="mt-6 flex flex-wrap gap-3">
                    <Link href="/#tools" className="btn-rule">All tools</Link>
                    <Link href="/guides" className="btn-small !text-white hover:!bg-white/10">Our guides</Link>
                </p>
            </PageHero>
            <section className="container-custom py-12 md:py-16">
                <h2 className="wup-heading">What most people come for</h2>
                <ul className="mt-6 divide-y divide-line rounded-lg border border-line bg-surface">
                    {POPULAR_TOOL_IDS.map(getTool).map((tool) => (
                        <li key={tool.id}>
                            <Link href={tool.href} className="flex flex-col gap-x-6 gap-y-1.5 px-5 py-4 text-ink hover:bg-accent-soft md:flex-row md:items-center md:px-7">
                                <span className="shrink-0 font-display text-lg font-bold md:w-64">{tool.name}</span>
                                <ToolSample sample={tool.sample} />
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}
