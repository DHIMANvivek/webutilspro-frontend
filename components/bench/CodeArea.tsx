'use client';

import { useId, useRef } from 'react';

interface CodeAreaProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    /** Marks one line, for example the one an error points to. */
    marked?: number | null;
    onRun?: () => void;
    actions?: React.ReactNode;
    placeholder?: string;
    height?: string;
}

const LINE = 24;

/** A text field for code: numbered lines, no wrapping, Tab indents. */
export default function CodeArea({ label, value, onChange, marked, onRun, actions, placeholder, height = 'h-[26rem]' }: CodeAreaProps) {
    const id = useId();
    const gutter = useRef<HTMLDivElement>(null);
    const stripe = useRef<HTMLDivElement>(null);
    const lines = value.split('\n').length;

    const follow = (scroll: number) => {
        if (gutter.current) gutter.current.style.transform = `translateY(${-scroll}px)`;
        if (stripe.current) stripe.current.style.transform = `translateY(${-scroll}px)`;
    };
    const press = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && onRun) {
            event.preventDefault();
            onRun();
        } else if (event.key === 'Tab' && !event.shiftKey && !event.altKey && !event.ctrlKey) {
            // Escape, then Tab leaves the field, so the keyboard never gets stuck in here.
            event.preventDefault();
            const field = event.currentTarget;
            const { selectionStart: start, selectionEnd: end } = field;
            onChange(`${value.slice(0, start)}  ${value.slice(end)}`);
            requestAnimationFrame(() => field.setSelectionRange(start + 2, start + 2));
        } else if (event.key === 'Escape') event.currentTarget.blur();
    };

    return (
        <div className="wup-pane">
            <div className="wup-pane-head">
                <label htmlFor={id} className="py-2.5 font-display text-[1.0625rem] font-bold">{label}</label>
                <div className="flex flex-wrap items-center">{actions}</div>
            </div>
            <div className={`relative flex min-h-[14rem] flex-1 resize-y overflow-hidden font-mono text-[0.9375rem] leading-6 ${height}`}>
                {marked ? <div ref={stripe} className="pointer-events-none absolute inset-x-0 h-6 bg-rule/60" style={{ top: 8 + (marked - 1) * LINE }} aria-hidden="true" /> : null}
                <div className="relative w-12 shrink-0 select-none overflow-hidden text-right text-sm leading-6 text-slate-500" aria-hidden="true">
                    <div ref={gutter} className="px-2.5 pt-2">{Array.from({ length: lines }, (_, index) => <div key={index}>{index + 1}</div>)}</div>
                </div>
                <textarea
                    id={id}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    onKeyDown={press}
                    onScroll={(event) => follow(event.currentTarget.scrollTop)}
                    placeholder={placeholder}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    wrap="off"
                    data-paste=""
                    className="relative min-w-0 flex-1 resize-none overflow-auto whitespace-pre bg-transparent pb-4 pl-2 pr-4 pt-2 text-ink outline-none placeholder:text-slate-500"
                />
            </div>
        </div>
    );
}
