'use client';

import { useEffect, useId, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { copyText, saveFile } from '@/lib/browser';

export function CopyButton({ text, label = 'Copy', className = 'btn-small' }: { text: string | (() => string); label?: string; className?: string }) {
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 1600);
        return () => clearTimeout(timer);
    }, [copied]);

    const copy = async () => {
        await copyText(typeof text === 'function' ? text() : text);
        setCopied(true);
    };

    return (
        <button type="button" onClick={copy} disabled={!text} className={className}>
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            <span aria-live="polite">{copied ? 'Copied' : label}</span>
        </button>
    );
}

export function SaveButton({ text, fileName, label = 'Download' }: { text: string; fileName: string; label?: string }) {
    return (
        // Excel only shows accents in a CSV file when it starts with this invisible mark.
        <button type="button" onClick={() => saveFile(fileName, fileName.endsWith('.csv') ? `\ufeff${text}` : text)} disabled={!text} className="btn-small">
            <Download className="h-4 w-4" aria-hidden="true" /> {label}
        </button>
    );
}

interface ChoiceProps<T extends string> {
    /** Read out by screen readers. Shown too when `showLabel` is set. */
    label: string;
    options: readonly (readonly [T, string])[];
    value: T;
    onChange: (value: T) => void;
    showLabel?: boolean;
    /** Use on a white sheet instead of on the mat. */
    onSheet?: boolean;
}

/** A row of options where one is picked. */
export function Choice<T extends string>({ label, options, value, onChange, showLabel = false, onSheet = false }: ChoiceProps<T>) {
    const name = useId();
    const idle = onSheet ? 'text-ink hover:bg-white' : 'text-mat-text hover:text-white';
    const picked = onSheet ? 'peer-checked:bg-mat peer-checked:text-white' : 'peer-checked:bg-white peer-checked:text-ink';

    return (
        <fieldset className="min-w-0">
            <legend className={showLabel ? 'field-label' : 'sr-only'}>{label}</legend>
            <div className={`inline-flex max-w-full flex-wrap gap-1 rounded-md p-1 ${onSheet ? 'bg-accent-soft' : 'bg-mat-deep'}`}>
                {options.map(([id, text]) => (
                    <label key={id} className="cursor-pointer">
                        <input type="radio" name={name} checked={value === id} onChange={() => onChange(id)} className="peer sr-only" />
                        <span className={`flex min-h-10 items-center rounded px-3.5 text-[0.9375rem] font-bold transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-rule ${idle} ${picked}`}>
                            {text}
                        </span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

/** A tick box with its text. */
export function Tick({ checked, onChange, children, onSheet = false }: { checked: boolean; onChange: (checked: boolean) => void; children: React.ReactNode; onSheet?: boolean }) {
    return (
        <label className={`flex min-h-11 cursor-pointer items-center gap-2.5 text-[0.9375rem] font-medium ${onSheet ? 'text-ink' : 'text-white'}`}>
            <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className={`h-5 w-5 shrink-0 ${onSheet ? 'accent-mat' : 'accent-rule'}`} />
            <span>{children}</span>
        </label>
    );
}

interface FieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    onSheet?: boolean;
    className?: string;
    /** A short line under the field. */
    hint?: React.ReactNode;
}

export function SelectField({ label, value, onChange, options, onSheet = false, className = '', hint }: FieldProps & { options: readonly (readonly [string, string])[] }) {
    return (
        <label className={`block min-w-0 ${className}`}>
            <span className={`field-label ${onSheet ? '' : '!text-white'}`}>{label}</span>
            <select value={value} onChange={(event) => onChange(event.target.value)} className="input-field h-11 py-0">
                {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
            </select>
            {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
        </label>
    );
}

export function TextField({ label, value, onChange, onSheet = false, className = '', hint, mono = false, paste = false, ...rest }: FieldProps & { mono?: boolean; paste?: boolean } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
    return (
        <label className={`block min-w-0 ${className}`}>
            <span className={`field-label ${onSheet ? '' : '!text-white'}`}>{label}</span>
            <input
                type="text"
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                {...rest}
                data-paste={paste ? '' : undefined}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className={`input-field h-11 py-0 ${mono ? 'font-mono' : ''}`}
            />
            {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
        </label>
    );
}

export function RangeField({ label, value, onChange, min, max, step = 1, unit = '', onSheet = false, className = '' }: { label: string; value: number; onChange: (value: number) => void; min: number; max: number; step?: number; unit?: string; onSheet?: boolean; className?: string }) {
    return (
        <label className={`block min-w-0 ${className}`}>
            <span className={`field-label flex justify-between gap-3 ${onSheet ? '' : '!text-white'}`}>
                {label}
                <output className="font-mono tabular-nums">{value}{unit}</output>
            </span>
            <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} className={`h-11 w-full cursor-pointer ${onSheet ? 'accent-mat' : 'accent-rule'}`} />
        </label>
    );
}
