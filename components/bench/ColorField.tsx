'use client';

import { useEffect, useState } from 'react';
import { parseColor, toHex, type Rgb } from '@/lib/color';

/** A colour well next to a text field. The field takes HEX, RGB, HSL, OKLCH and names, and only reports colours it understands. */
export default function ColorField({ label, value, onChange, className = '', paste = false }: { label: string; value: Rgb; onChange: (value: Rgb) => void; className?: string; paste?: boolean }) {
    const hex = toHex(value);
    const [text, setText] = useState(hex);
    const parsed = parseColor(text);

    // Follow changes from outside, but don't rewrite what someone is typing.
    useEffect(() => {
        setText((current) => { const own = parseColor(current); return own && toHex(own) === hex ? current : hex; });
    }, [hex]);

    const type = (next: string) => {
        setText(next);
        const color = parseColor(next);
        if (color) onChange(color);
    };

    return (
        <div className={`min-w-0 ${className}`}>
            <span className="field-label">{label}</span>
            <div className="flex gap-2">
                <input type="color" value={hex} onChange={(event) => type(event.target.value)} aria-label={`${label}, choose`} className="h-12 w-14 shrink-0 cursor-pointer rounded-md border border-[#a9bab3] bg-surface p-1" />
                <input
                    type="text" value={text} onChange={(event) => type(event.target.value)} aria-label={`${label}, as text`} aria-invalid={!parsed} spellCheck={false} autoCapitalize="off"
                    data-paste={paste ? '' : undefined} className={`input-field h-12 py-0 font-mono ${parsed ? '' : '!border-[#b42318]'}`}
                />
            </div>
        </div>
    );
}
