'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import Logo from './Logo';
import { getTool, POPULAR_TOOL_IDS, TOOLS } from '@/lib/tools';

const NAV_GROUPS = [
    { title: 'Popular', ids: POPULAR_TOOL_IDS },
    { title: 'Build and test', ids: ['webhook-inspector', 'api-playground', 'curl-converter', 'regex-tester', 'git-undo', 'database-architect'] },
    { title: 'Format and convert', ids: ['json-repair', 'json-validator', 'json-to-csv', 'timestamp-converter', 'image-converter', 'redact-text'] },
];

const PAGE_LINKS = [
    { name: 'Guides', href: '/guides' },
    { name: 'Aviator', href: '/aviator' },
    { name: 'Steam prices', href: '/tools/steam-region-pricing' },
    { name: 'About', href: '/about' },
];

const linkClass = 'whitespace-nowrap rounded-md px-2 py-2 lg:px-3 text-[0.9375rem] font-medium text-mat-text transition-colors hover:text-white';

export default function Header() {
    const [menuOpen, setMenuOpen] = useState(false);
    const [toolsOpen, setToolsOpen] = useState(false);
    const toolsRef = useRef<HTMLDivElement>(null);
    const [shortcut, setShortcut] = useState('Ctrl K');
    const pathname = usePathname();

    useEffect(() => {
        if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut('⌘ K');
    }, []);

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
        <header className="sticky top-0 z-50 bg-mat text-white">
            <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-rule focus:px-4 focus:py-2 focus:text-ink">
                Skip to content
            </a>
            <nav className="container-custom flex h-16 items-center gap-2" aria-label="Main">
                <Link href="/" className="mr-3 flex items-center gap-2.5">
                    <Logo />
                    <span className="font-display text-[1.3rem] font-extrabold tracking-tight text-white">WebUtilsPro</span>
                </Link>

                <div className="hidden items-center md:flex">
                    <div ref={toolsRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setToolsOpen((open) => !open)}
                            aria-expanded={toolsOpen}
                            aria-controls="tools-menu"
                            className={`${linkClass} flex items-center gap-1 ${toolsOpen ? 'text-white' : ''}`}
                        >
                            Tools
                            <ChevronDown className={`h-4 w-4 transition-transform ${toolsOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {toolsOpen && (
                            <div id="tools-menu" className="absolute left-0 top-full mt-3 w-[720px] rounded-lg bg-surface p-5 text-ink shadow-sheet ring-1 ring-ink/10">
                                <div className="grid grid-cols-3 gap-6">
                                    {NAV_GROUPS.map((group) => (
                                        <div key={group.title}>
                                            <div className="px-2 font-display text-[0.9375rem] font-bold text-accent-strong">{group.title}</div>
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
                        <Link key={link.href} href={link.href} aria-current={pathname === link.href ? 'page' : undefined} className={`${linkClass} aria-[current=page]:text-white aria-[current=page]:underline aria-[current=page]:decoration-rule aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8`}>
                            {link.name}
                        </Link>
                    ))}
                    <Link href="/#open-source" className={`${linkClass} hidden lg:block`}>Add a tool</Link>
                </div>

                <button
                    type="button"
                    onClick={openCommandPalette}
                    className="ml-auto hidden h-10 w-44 items-center gap-2 rounded-md bg-mat-deep px-3 text-sm text-mat-text transition-colors hover:text-white md:flex lg:w-64"
                >
                    <Search className="h-4 w-4" />
                    Search tools
                    <kbd className="ml-auto hidden text-xs lg:inline">{shortcut}</kbd>
                </button>

                <div className="ml-auto flex items-center md:hidden">
                    <button type="button" onClick={openCommandPalette} className="flex h-11 w-11 items-center justify-center" aria-label="Search tools">
                        <Search className="h-5 w-5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setMenuOpen((open) => !open)}
                        className="-mr-2 flex h-11 w-11 items-center justify-center"
                        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                        aria-expanded={menuOpen}
                    >
                        {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                    </button>
                </div>
            </nav>

            {menuOpen && (
                <div className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto bg-surface px-4 pb-6 text-ink shadow-sheet md:hidden">
                    {NAV_GROUPS.slice(0, 2).map((group) => (
                        <div key={group.title} className="mt-4">
                            <div className="font-display text-base font-bold text-accent-strong">{group.title}</div>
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
                        {[{ name: `All ${TOOLS.length} tools`, href: '/#tools' }, ...PAGE_LINKS, { name: 'Add a tool', href: '/#open-source' }, { name: 'Contact', href: '/contact' }].map((link) => (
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
