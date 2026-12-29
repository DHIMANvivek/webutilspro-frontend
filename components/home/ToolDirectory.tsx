'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { getTool, matchesTool, POPULAR_TOOL_IDS, TOOL_GROUPS, TOOLS, type Tool } from '@/lib/tools';

/** Homepage search and the full tool list. Names and descriptions set in the admin media library win over the defaults. */
export default function ToolDirectory({ feature }: { feature: React.ReactNode }) {
    const [tools, setTools] = useState<Tool[]>(TOOLS);
    const [query, setQuery] = useState('');
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';

    useEffect(() => {
        const controller = new AbortController();
        fetch(`${backendUrl}/api/media/public-tools`, { signal: controller.signal })
            .then((response) => (response.ok ? response.json() : []))
            .then((dynamic: (Partial<Tool> & { id: string })[]) => {
                if (!Array.isArray(dynamic)) return;
                setTools(TOOLS.map((tool) => {
                    const custom = dynamic.find((item) => item.id === tool.id);
                    return { ...tool, name: custom?.name || tool.name, description: custom?.description || tool.description };
                }));
            })
            .catch(() => undefined);
        return () => controller.abort();
    }, [backendUrl]);

    const searching = query.trim().length > 0;
    const matches = tools.filter((tool) => matchesTool(tool, query));

    return (
        <>
            <section className="border-b border-line bg-surface">
                <div className="container-custom py-12 text-center md:py-20">
                    <h1 className="mx-auto max-w-3xl font-display text-[2.5rem] font-semibold leading-[1.05] tracking-[-0.025em] text-ink [text-wrap:balance] md:text-6xl">
                        Free online tools for developers
                    </h1>
                    <p className="mx-auto mt-4 max-w-2xl text-balance text-lg leading-8 text-muted">
                        {TOOLS.length} simple tools to format, convert, test and debug. Nothing to install.
                    </p>
                    <div className="relative mx-auto mt-8 max-w-2xl">
                        <label htmlFor="tool-search" className="sr-only">Search tools</label>
                        <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                        <input
                            id="tool-search"
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="What do you need to do?"
                            className="h-16 w-full rounded-2xl border border-[#b9c3d8] bg-surface pl-14 pr-5 text-lg text-ink placeholder:text-muted focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/15"
                        />
                    </div>
                    {!searching && (
                        <ul className="mx-auto mt-5 flex max-w-3xl flex-wrap justify-center gap-2" aria-label="Most used tools">
                            {POPULAR_TOOL_IDS.map(getTool).map((tool) => (
                                <li key={tool.id}>
                                    <Link href={tool.href} className="inline-flex h-10 items-center rounded-full bg-canvas px-4 text-sm font-medium text-ink transition-colors hover:bg-accent-soft hover:text-accent-strong">
                                        {tool.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </section>

            {!searching && feature}

            <section id="tools" className="container-custom scroll-mt-20 py-10 md:py-14">
                <h2 className="wup-heading" aria-live="polite">
                    {searching ? `${matches.length} ${matches.length === 1 ? 'tool' : 'tools'} for "${query.trim()}"` : 'All tools'}
                </h2>

                {searching ? (
                    <div className="mt-6"><ToolGrid tools={matches} /></div>
                ) : (
                    TOOL_GROUPS.map((group) => (
                        <div key={group.title} className="mt-9">
                            <h3 className="text-base font-semibold text-muted">{group.title}</h3>
                            <div className="mt-3"><ToolGrid tools={matches.filter((tool) => group.categories.includes(tool.category))} /></div>
                        </div>
                    ))
                )}

                {!matches.length && (
                    <p className="mt-4 text-base text-muted">
                        Try a shorter word, or <Link href="/contact" className="font-semibold text-accent-strong underline underline-offset-4">suggest a tool</Link>.
                    </p>
                )}
            </section>
        </>
    );
}

function ToolGrid({ tools }: { tools: Tool[] }) {
    return (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool) => (
                <li key={tool.id}>
                    <Link href={tool.href} className="wup-panel block h-full px-5 py-4 transition-colors hover:border-accent">
                        <span className="block font-semibold text-ink">{tool.name}</span>
                        <span className="mt-1 block text-sm leading-6 text-muted">{tool.description}</span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}
