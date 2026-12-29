import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { TOOLS } from '@/lib/tools';

export default function RelatedTools({ tools }: { tools: { name: string; href: string }[] }) {
    return (
        <section className="container-custom py-10 md:py-14">
            <div className="flex items-baseline justify-between gap-4">
                <h2 className="wup-heading">Related tools</h2>
                <Link href="/#tools" className="shrink-0 text-sm font-semibold text-accent-strong hover:underline">See all tools</Link>
            </div>
            <ul className="mt-5 grid gap-3 md:grid-cols-3">
                {tools.map((tool) => (
                    <li key={tool.href}>
                        <Link href={tool.href} className="wup-panel group flex h-full items-start justify-between gap-4 p-5 transition-colors hover:border-accent">
                            <span>
                                <span className="font-display text-lg font-semibold text-ink">{tool.name}</span>
                                <span className="mt-1 block text-sm leading-6 text-muted">{TOOLS.find((item) => item.href === tool.href)?.description}</span>
                            </span>
                            <ArrowRight className="mt-1.5 h-4 w-4 shrink-0 text-accent transition-transform group-hover:translate-x-1" />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
