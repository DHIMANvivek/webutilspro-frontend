'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import ReportIssueLink from './ReportIssueLink';
import { getTool, POPULAR_TOOL_IDS, TOOLS } from '@/lib/tools';

const NAV_GROUPS = [
    { title: 'Popular', ids: POPULAR_TOOL_IDS },
    { title: 'Build and test', ids: ['api-playground', 'webhook-inspector', 'mcp-tester', 'database-architect', 'regex-tester', 'javascript-compiler'] },
    { title: 'Format and convert', ids: ['json-validator', 'json-to-csv', 'code-formatter', 'timestamp-converter', 'markdown-to-html', 'diff-checker'] },
];

const PAGE_LINKS = [
    { name: 'About', href: '/about' },
    { name: 'Contact', href: '/contact' },
];

const linkClass = 'rounded-md px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink';

export default function Header() {
    const [menuOpen, setMenuOpen] = useState(false);
    const [toolsOpen, setToolsOpen] = useState(false);
    const toolsRef = useRef<HTMLDivElement>(null);
    const pathname = usePathname();

    useEffect(() => {
        setMenuOpen(false);
        setToolsOpen(false);
    }, [pathname]);

    useEffect(() => {
        if (!toolsOpen) return;
        const close = (event: MouseEvent | KeyboardEvent) => {
            if (event instanceof KeyboardEvent ? event.key === 'Escape' : !toolsRef.current?.contains(event.target as Node)) {
                setToolsOpen(false);
            }
        };
        document.addEventListener('mousedown', close);
        document.addEventListener('keydown', close);
        return () => {
            document.removeEventListener('mousedown', close);
            document.removeEventListener('keydown', close);
        };
    }, [toolsOpen]);

    const openCommandPalette = () => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }));
    };

    return (
        <header className="sticky top-0 z-50 border-b border-line bg-surface">
            <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-white">
                Skip to content
            </a>
            <nav className="container-custom flex h-16 items-center gap-2" aria-label="Main">
                <Link href="/" className="mr-3 flex items-center gap-2.5">
                    <img src="/icon-192.png" alt="" width={36} height={36} className="h-9 w-9 rounded-lg" />
                    <span className="font-display text-lg font-semibold tracking-tight text-ink">WebUtilsPro</span>
                </Link>

                <div className="hidden items-center md:flex">
                    <div ref={toolsRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setToolsOpen((open) => !open)}
                            aria-expanded={toolsOpen}
                            aria-controls="tools-menu"
                            className={`${linkClass} flex items-center gap-1 ${toolsOpen ? 'text-ink' : ''}`}
                        >
                            Tools
                            <ChevronDown className={`h-4 w-4 transition-transform ${toolsOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {toolsOpen && (
                            <div id="tools-menu" className="absolute left-0 top-full mt-3 w-[720px] rounded-xl border border-line bg-surface p-5 shadow-xl">
                                <div className="grid grid-cols-3 gap-6">
                                    {NAV_GROUPS.map((group) => (
                                        <div key={group.title}>
                                            <div className="px-2 text-xs font-medium text-muted">{group.title}</div>
                                            <ul className="mt-2">
                                                {group.ids.map(getTool).map((tool) => (
                                                    <li key={tool.id}>
                                                        <Link href={tool.href} onClick={() => setToolsOpen(false)} className="block rounded-md px-2 py-2 text-sm font-medium text-ink hover:bg-accent-soft">
                                                            {tool.name}
                                                        </Link>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ))}
                                </div>
                                <Link href="/#tools" onClick={() => setToolsOpen(false)} className="mt-4 block border-t border-line px-2 pt-4 text-sm font-semibold text-accent-strong hover:underline">
                                    See all {TOOLS.length} tools
                                </Link>
                            </div>
                        )}
                    </div>

                    {PAGE_LINKS.map((link) => (
                        <Link key={link.href} href={link.href} aria-current={pathname === link.href ? 'page' : undefined} className={`${linkClass} aria-[current=page]:text-ink`}>
                            {link.name}
                        </Link>
                    ))}
                    <ReportIssueLink className={`${linkClass} hidden cursor-pointer lg:block`}>Report a problem</ReportIssueLink>
                </div>

                <button
                    type="button"
                    onClick={openCommandPalette}
                    className="ml-auto hidden h-10 w-56 items-center gap-2 rounded-lg border border-line bg-canvas px-3 text-sm text-muted transition-colors hover:border-accent md:flex lg:w-64"
                >
                    <Search className="h-4 w-4" />
                    Search tools
                    <kbd className="ml-auto font-sans text-xs">Ctrl K</kbd>
                </button>

                <div className="ml-auto flex items-center md:hidden">
                    <button type="button" onClick={openCommandPalette} className="flex h-11 w-11 items-center justify-center text-ink" aria-label="Search tools">
                        <Search className="h-5 w-5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setMenuOpen((open) => !open)}
                        className="-mr-2 flex h-11 w-11 items-center justify-center text-ink"
                        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                        aria-expanded={menuOpen}
                    >
                        {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                    </button>
                </div>
            </nav>

            {menuOpen && (
                <div className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-surface px-4 pb-6 shadow-xl md:hidden">
                    {NAV_GROUPS.slice(0, 2).map((group) => (
                        <div key={group.title} className="mt-4">
                            <div className="text-xs font-medium text-muted">{group.title}</div>
                            <ul className="mt-1">
                                {group.ids.map(getTool).map((tool) => (
                                    <li key={tool.id}>
                                        <Link href={tool.href} onClick={() => setMenuOpen(false)} className="block py-2.5 text-base font-medium text-ink">{tool.name}</Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                    <ul className="mt-4 border-t border-line pt-3">
                        {[{ name: `All ${TOOLS.length} tools`, href: '/#tools' }, ...PAGE_LINKS].map((link) => (
                            <li key={link.href}>
                                <Link href={link.href} onClick={() => setMenuOpen(false)} className="block py-2.5 text-base font-medium text-ink">{link.name}</Link>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </header>
    );
}
