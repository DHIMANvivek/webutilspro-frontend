'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { getIssueUrl } from './ReportIssueLink';
import { getTool, matchesTool, POPULAR_TOOL_IDS, TOOLS, type Tool } from '@/lib/tools';

const RECENT_KEY = 'recent_tools';

export default function CommandPalette() {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState(0);
    const [recent, setRecent] = useState<string[]>([]);
    const router = useRouter();
    const pathname = usePathname();
    const listRef = useRef<HTMLUListElement>(null);

    useEffect(() => {
        try {
            const saved: string[] = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
            setRecent(saved.filter((id) => TOOLS.some((tool) => tool.id === id)));
        } catch {
            localStorage.removeItem(RECENT_KEY);
        }
    }, []);

    const close = useCallback(() => setIsOpen(false), []);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
                event.preventDefault();
                setQuery('');
                setSelected(0);
                setIsOpen((open) => !open);
            } else if (event.key === 'Escape') {
                close();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [close]);

    useEffect(() => {
        document.body.style.overflow = isOpen ? 'hidden' : '';
    }, [isOpen]);

    useEffect(() => {
        listRef.current?.children[selected]?.scrollIntoView({ block: 'nearest' });
    }, [selected]);

    if (!isOpen) return null;

    const suggestions = [...recent, ...POPULAR_TOOL_IDS.filter((id) => !recent.includes(id))].slice(0, 8).map(getTool);
    const results = query.trim() ? TOOLS.filter((tool) => matchesTool(tool, query)) : suggestions;

    const openTool = (tool: Tool) => {
        const updated = [tool.id, ...recent.filter((id) => id !== tool.id)].slice(0, 4);
        setRecent(updated);
        localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
        close();
        router.push(tool.href);
    };

    const onInputKeyDown = (event: React.KeyboardEvent) => {
        if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && results.length) {
            event.preventDefault();
            setSelected((i) => (i + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
        } else if (event.key === 'Enter' && results[selected]) {
            openTool(results[selected]);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[10vh]" role="dialog" aria-modal="true" aria-label="Search tools">
            <div className="absolute inset-0 bg-ink/50" onClick={close} />
            <div className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-surface shadow-2xl">
                <div className="flex items-center gap-3 border-b border-line px-5">
                    <Search className="h-5 w-5 shrink-0 text-muted" />
                    <input
                        autoFocus
                        type="text"
                        role="combobox"
                        aria-expanded="true"
                        aria-controls="palette-results"
                        aria-label="Search tools"
                        placeholder="Search tools"
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setSelected(0);
                        }}
                        onKeyDown={onInputKeyDown}
                        className="h-16 min-w-0 flex-1 bg-transparent text-lg text-ink outline-none placeholder:text-muted"
                    />
                    <button type="button" onClick={close} className="rounded-md px-2 py-1 text-sm font-medium text-muted hover:text-ink">Close</button>
                </div>
                <ul ref={listRef} id="palette-results" role="listbox" className="max-h-[55vh] overflow-y-auto p-2">
                    {results.map((tool, index) => (
                        <li
                            key={tool.id}
                            role="option"
                            aria-selected={index === selected}
                            onMouseEnter={() => setSelected(index)}
                            onClick={() => openTool(tool)}
                            className={`cursor-pointer rounded-lg px-3 py-2.5 ${index === selected ? 'bg-accent-soft' : ''}`}
                        >
                            <span className="block font-semibold text-ink">{tool.name}</span>
                            <span className="block truncate text-sm text-muted">{tool.description}</span>
                        </li>
                    ))}
                    {!results.length && <li className="px-3 py-8 text-center text-muted">No tools match &quot;{query}&quot;. Try a shorter word.</li>}
                </ul>
                {pathname.startsWith('/tools/') && (
                    <a href={getIssueUrl()} target="_blank" rel="noreferrer" className="block border-t border-line px-5 py-3 text-sm font-medium text-muted hover:text-ink">
                        Report a problem with this tool
                    </a>
                )}
            </div>
        </div>
    );
}
