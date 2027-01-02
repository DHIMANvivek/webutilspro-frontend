'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import ToolSample from '@/components/ToolSample';
import { matchesTool, TOOL_GROUPS, TOOLS, type Tool } from '@/lib/tools';

const anchor = (group: string) => group.toLowerCase().replace(/\W+/g, '-');

/** Every tool on one page, each with a real example of what goes in and what comes out. */
export default function ToolIndex() {
    const [query, setQuery] = useState('');
    const searching = query.trim().length > 0;
    const matches = TOOLS.filter((tool) => matchesTool(tool, query));

    return (
        <section id="tools" className="container-custom scroll-mt-20 py-12 md:py-16">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
                <div>
                    <h2 className="wup-heading" aria-live="polite">
                        {searching ? `${matches.length} ${matches.length === 1 ? 'tool' : 'tools'} for “${query.trim()}”` : `All ${TOOLS.length} tools`}
                    </h2>
                    <p className="mt-1.5 text-muted">
                        Open source. <a href="#open-source" className="font-bold text-accent-strong underline decoration-accent/40 underline-offset-4 hover:decoration-accent-strong">Add your own tool</a>
                    </p>
                </div>
                <div className="relative w-full md:w-80">
                    <label htmlFor="tool-search" className="sr-only">Find a tool</label>
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                    <input
                        id="tool-search"
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Find a tool"
                        className="input-field h-12 pl-11"
                    />
                </div>
            </div>

            {searching ? (
                <div className="mt-6">{matches.length > 0 && <Rows tools={matches} />}</div>
            ) : (
                <div className="mt-8 grid gap-10 lg:grid-cols-[13rem_1fr]">
                    <nav aria-label="Tool groups" className="no-scrollbar -mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
                        <ul className="flex gap-2 lg:sticky lg:top-24 lg:flex-col lg:gap-0.5">
                            {TOOL_GROUPS.map((group) => (
                                <li key={group} className="shrink-0">
                                    <a href={`#${anchor(group)}`} className="flex min-h-11 items-center rounded-md bg-surface px-3.5 text-[0.9375rem] font-bold text-ink hover:bg-accent-soft lg:min-h-0 lg:bg-transparent lg:py-2 lg:pl-0 lg:hover:bg-transparent lg:hover:underline lg:hover:underline-offset-4">
                                        {group}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                    <div className="min-w-0 space-y-12">
                        {TOOL_GROUPS.map((group) => (
                            <div key={group} id={anchor(group)} className="scroll-mt-24">
                                <h3 className="font-display text-xl font-extrabold tracking-[-0.01em]">{group}</h3>
                                <Rows tools={matches.filter((tool) => tool.category === group)} />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {!matches.length && (
                <p className="mt-2 text-lg text-muted">
                    Try a shorter word, <Link href="/contact" className="font-bold text-accent-strong underline underline-offset-4">suggest a tool</Link>, or <a href="#open-source" className="font-bold text-accent-strong underline underline-offset-4">add it yourself</a>.
                </p>
            )}
        </section>
    );
}

function Rows({ tools }: { tools: Tool[] }) {
    return (
        <ul className="wup-panel mt-3 divide-y divide-line">
            {tools.map((tool) => (
                <li key={tool.id}>
                    <Link href={tool.href} className="group grid gap-x-8 gap-y-2.5 px-4 py-4 transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-accent-soft md:grid-cols-2 md:items-center md:px-5">
                        <span>
                            <span className="block text-[1.0625rem] font-bold text-ink group-hover:underline group-hover:underline-offset-4">{tool.name}</span>
                            <span className="block text-[0.9375rem] leading-6 text-muted">{tool.description}</span>
                        </span>
                        <ToolSample sample={tool.sample} />
                    </Link>
                </li>
            ))}
        </ul>
    );
}
