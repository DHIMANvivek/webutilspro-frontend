'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { Search } from 'lucide-react';
import ToolSample from '@/components/ToolSample';
import { matchesTool, TOOL_GROUPS, TOOLS, type Tool } from '@/lib/tools';

const anchor = (group: string) => group.toLowerCase().replace(/\W+/g, '-');
const inGroup = (group: string) => TOOLS.filter((tool) => tool.category === group);

/** Every tool on one page, each with a real example of what goes in and what comes out. */
export default function ToolIndex() {
    const [query, setQuery] = useState('');
    const [current, setCurrent] = useState<string>();
    const section = useRef<HTMLElement>(null);
    const groups = useRef<HTMLUListElement>(null);
    const searching = query.trim().length > 0;
    const matches = TOOLS.filter((tool) => matchesTool(tool, query));

    // Mark the group that is being read.
    useEffect(() => {
        if (searching) return setCurrent(undefined);
        const observer = new IntersectionObserver(
            (entries) => entries.forEach((entry) => entry.isIntersecting && setCurrent(entry.target.id)),
            { rootMargin: '-25% 0px -70% 0px' },
        );
        TOOL_GROUPS.forEach((group) => {
            const element = document.getElementById(anchor(group));
            if (element) observer.observe(element);
        });
        return () => observer.disconnect();
    }, [searching]);

    // On a phone the groups are one long line, so bring the marked one into view.
    useEffect(() => {
        const list = groups.current;
        const link = current && list?.querySelector<HTMLElement>(`[href="#${current}"]`);
        if (list && link) list.scrollTo({ left: link.offsetLeft - 16, behavior: 'smooth' });
    }, [current]);

    // A search further down the list would show its results above the screen.
    const search = (text: string) => {
        setQuery(text);
        if (section.current && section.current.getBoundingClientRect().top < 0) section.current.scrollIntoView({ behavior: 'instant' });
    };

    return (
        <section ref={section} id="tools" className="container-custom scroll-mt-16 py-10 md:py-14">
            <h2 className="wup-heading" aria-live="polite">
                {searching ? `${matches.length} ${matches.length === 1 ? 'tool' : 'tools'} for “${query.trim()}”` : `All ${TOOLS.length} tools`}
            </h2>
            <p className="mt-1.5 text-muted">
                Open source. <a href="#open-source" className="font-bold text-accent-strong underline decoration-accent/40 underline-offset-4 hover:decoration-accent-strong">Add your own tool</a>
            </p>

            <div className="mt-5 flex flex-col gap-4 lg:mt-7 lg:grid lg:grid-cols-[15rem_1fr] lg:items-start lg:gap-10">
                <div className="contents lg:sticky lg:top-24 lg:block">
                    <div className="relative">
                        <label htmlFor="tool-search" className="sr-only">Find a tool</label>
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                        <input
                            id="tool-search"
                            type="search"
                            value={query}
                            onChange={(event) => search(event.target.value)}
                            placeholder="Find a tool"
                            className="input-field h-12 pl-11"
                        />
                    </div>
                    <nav aria-label="Tool groups" className={`sticky top-16 z-20 -mx-4 bg-canvas sm:-mx-6 lg:static lg:mx-0 lg:mt-4 ${searching ? 'hidden lg:block' : ''}`}>
                        <ul ref={groups} className="no-scrollbar relative flex gap-2 overflow-x-auto px-4 py-2 sm:px-6 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:p-0">
                            {TOOL_GROUPS.map((group) => (
                                <li key={group} className="shrink-0">
                                    <a
                                        href={`#${anchor(group)}`}
                                        onClick={() => flushSync(() => setQuery(''))}
                                        aria-current={current === anchor(group) ? 'true' : undefined}
                                        className="flex min-h-11 items-center gap-2 rounded-md bg-surface px-3.5 text-[0.9375rem] font-bold text-ink transition-colors hover:bg-accent-soft aria-[current]:bg-rule lg:min-h-10 lg:bg-transparent lg:px-3"
                                    >
                                        {group}
                                        <span className="ml-auto text-sm font-medium tabular-nums opacity-70">{inGroup(group).length}</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </div>

                <div className="min-w-0 space-y-10">
                    {searching ? (
                        matches.length > 0 ? <Rows tools={matches} /> : (
                            <p className="text-lg text-muted">
                                Try a shorter word, <Link href="/contact" className="font-bold text-accent-strong underline underline-offset-4">suggest a tool</Link>, or <a href="#open-source" className="font-bold text-accent-strong underline underline-offset-4">add it yourself</a>.
                            </p>
                        )
                    ) : TOOL_GROUPS.map((group) => (
                        <div key={group} id={anchor(group)} className="scroll-mt-32 lg:scroll-mt-20">
                            <h3 className="mb-3 font-display text-xl font-extrabold tracking-[-0.01em]">{group}</h3>
                            <Rows tools={inGroup(group)} />
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function Rows({ tools }: { tools: Tool[] }) {
    return (
        <ul className="wup-panel divide-y divide-line">
            {tools.map((tool) => (
                <li key={tool.id}>
                    <Link href={tool.href} className="group grid gap-x-8 gap-y-2.5 px-4 py-3.5 transition-colors hover:bg-accent-soft md:grid-cols-[1.15fr_1fr] md:items-center md:px-5">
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
