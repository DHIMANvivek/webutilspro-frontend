'use client';

import { useId, useRef, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { CopyButton, SaveButton } from './controls';

interface InputPaneProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    example?: string;
    placeholder?: string;
    /** File types the "Open file" button offers, such as ".json,.txt". Leave out to hide the button. */
    accept?: string;
    /** Takes over when a file is opened. Without it, the file is read as text. */
    onFile?: (file: File) => void;
    children?: React.ReactNode;
    /** Set when more than one field could receive text pasted on the homepage. */
    paste?: boolean;
    inputRef?: React.Ref<HTMLTextAreaElement>;
}

/** The left side of a bench: where something goes in. Files can be dropped on it. */
export function InputPane({ label, value, onChange, example, placeholder, accept, onFile, children, paste = true, inputRef }: InputPaneProps) {
    const id = useId();
    const picker = useRef<HTMLInputElement>(null);
    const [over, setOver] = useState(false);

    const open = async (file?: File) => {
        if (!file) return;
        if (onFile) onFile(file);
        else onChange(await file.text());
    };

    return (
        <div
            className={`wup-pane ${over ? 'bg-accent-soft' : ''}`}
            onDragOver={accept ? (event) => { event.preventDefault(); setOver(true); } : undefined}
            onDragLeave={accept ? () => setOver(false) : undefined}
            onDrop={accept ? (event) => { event.preventDefault(); setOver(false); open(event.dataTransfer.files[0]); } : undefined}
        >
            <div className="wup-pane-head">
                <label htmlFor={id} className="py-2.5 font-display text-[1.0625rem] font-bold">{label}</label>
                <div className="flex flex-wrap items-center">
                    {example !== undefined && <button type="button" onClick={() => onChange(example)} className="btn-small">Example</button>}
                    {accept && (
                        <>
                            <button type="button" onClick={() => picker.current?.click()} className="btn-small">Open file</button>
                            <input ref={picker} type="file" accept={accept} hidden onChange={(event) => { open(event.target.files?.[0]); event.target.value = ''; }} />
                        </>
                    )}
                    <button type="button" onClick={() => onChange('')} disabled={!value} className="btn-small">Clear</button>
                </div>
            </div>
            <textarea
                id={id}
                ref={inputRef}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                data-paste={paste ? '' : undefined}
                className="wup-field"
            />
            {children}
        </div>
    );
}

interface ResultPaneProps {
    label: string;
    /** Shown in the pane, and used by Copy and Download. */
    text?: string;
    /** Shows a Download button that saves under this name. */
    fileName?: string;
    problem?: string;
    /** What to say while there is nothing to show. */
    empty?: string;
    actions?: React.ReactNode;
    /** Replaces the plain text, for tools that show more than text. */
    children?: React.ReactNode;
    wrap?: boolean;
}

/** The right side of a bench. It turns highlighter yellow once there is a result. */
export function ResultPane({ label, text = '', fileName, problem, empty = 'The result appears here as you type.', actions, children, wrap = true }: ResultPaneProps) {
    const filled = Boolean(text || children) && !problem;

    return (
        <div className={`wup-pane transition-colors ${filled ? 'bg-rule-soft' : ''}`}>
            <div className="wup-pane-head">
                <h2 className="py-2.5 font-display text-[1.0625rem] font-bold">{label}</h2>
                {filled && (
                    <div className="flex flex-wrap items-center">
                        {actions}
                        {text && <CopyButton text={text} />}
                        {text && fileName && <SaveButton text={text} fileName={fileName} />}
                    </div>
                )}
            </div>
            <div className="flex min-h-[8rem] flex-1 flex-col" aria-live="polite">
                {problem ? <Problem>{problem}</Problem>
                    : children ? children
                    : text ? <pre className={`wup-field ${wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'}`} tabIndex={0}>{text}</pre>
                    : <p className="px-5 pb-6 pt-1 text-[0.9375rem] leading-6 text-muted">{empty}</p>}
            </div>
        </div>
    );
}

/** Says what is wrong, in words. */
export function Problem({ children }: { children: React.ReactNode }) {
    return (
        <div className="mx-5 mb-5 mt-1 flex items-start gap-3 rounded-md bg-[#fdeceb] px-4 py-3 text-[0.9375rem] leading-6 text-[#7a1f16]" role="alert">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 break-words">{children}</div>
        </div>
    );
}

/** Label and value rows. */
export function Facts({ rows, className = '' }: { rows: [React.ReactNode, React.ReactNode][]; className?: string }) {
    return (
        <dl className={`divide-y divide-ink/10 text-[0.9375rem] leading-6 ${className}`}>
            {rows.map(([label, value], index) => (
                <div key={index} className="grid gap-x-4 py-2.5 sm:grid-cols-[10rem_1fr]">
                    <dt className="text-[#5b5335]">{label}</dt>
                    <dd className="min-w-0 break-words font-mono text-ink">{value}</dd>
                </div>
            ))}
        </dl>
    );
}
