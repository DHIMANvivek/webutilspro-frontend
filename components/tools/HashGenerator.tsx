'use client';

import { useEffect, useState } from 'react';
import { formatBytes } from '@/lib/browser';
import { hashAll, type HashName, HASHES } from '@/lib/hash';
import { CopyButton, TextField } from '@/components/bench/controls';
import { InputPane, Problem } from '@/components/bench/panes';

/** `compact` leaves out files and comparing. The JWT page uses it. */
export default function HashGenerator({ compact = false }: { compact?: boolean }) {
    const [text, setText] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [hashes, setHashes] = useState<Record<HashName, string> | null>(null);
    const [expected, setExpected] = useState('');
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState('');

    useEffect(() => {
        if (!file && !text) return setHashes(null);
        let stale = false;
        setProblem('');
        setBusy(Boolean(file));
        (async () => {
            try {
                const bytes = file ? new Uint8Array(await file.arrayBuffer()) : new TextEncoder().encode(text);
                const result = await hashAll(bytes);
                if (!stale) setHashes(result);
            } catch {
                if (!stale) setProblem('This file is too big for the browser to read at once. Files up to about 1 GB work on most computers.');
            } finally {
                if (!stale) setBusy(false);
            }
        })();
        return () => { stale = true; };
    }, [text, file]);

    const wanted = expected.trim().toLowerCase().split(/\s+/)[0].replace(/^sha(?:256|512|1)[:=]/, '');
    const match = hashes && wanted ? HASHES.find((name) => hashes[name] === wanted) : undefined;
    const known = HASHES.find((name) => ({ MD5: 32, 'SHA-1': 40, 'SHA-256': 64, 'SHA-512': 128 })[name] === wanted.length);

    return (
        <div>
            <div className="wup-bench">
                <InputPane
                    label={compact ? 'Text' : 'Text or file'}
                    value={file ? `${file.name}, ${formatBytes(file.size)}` : text}
                    onChange={(value) => { setFile(null); setText(value); }}
                    onFile={setFile}
                    accept={compact ? undefined : '*'}
                    example="hello"
                    paste={!compact}
                    placeholder={compact ? 'Type or paste text' : 'Type text, or drop a file here'}
                />
                <div className={`p-5 ${hashes ? 'bg-rule-soft' : ''}`} aria-live="polite" aria-busy={busy}>
                    {problem ? <Problem>{problem}</Problem> : hashes ? (
                        <ul className="space-y-4">
                            {HASHES.map((name) => (
                                <li key={name}>
                                    <div className="flex items-center justify-between">
                                        <h2 className="font-display text-[1.0625rem] font-bold">{name}</h2>
                                        <CopyButton text={hashes[name]} />
                                    </div>
                                    <p className={`break-all font-mono text-sm leading-6 ${match === name ? 'font-bold' : ''}`}>{hashes[name]}</p>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="text-[0.9375rem] leading-6 text-muted">{busy ? 'Reading the file…' : 'MD5, SHA-1, SHA-256 and SHA-512 appear here.'}</p>}
                </div>
            </div>
            {!compact && (
                <div className="wup-sheet mt-4 p-5">
                    <TextField label="Compare with a checksum" onSheet mono value={expected} onChange={setExpected} placeholder="Paste the checksum from the download page" />
                    {wanted && (
                        <p className="mt-3 font-bold" aria-live="polite">
                            {!hashes ? <span className="font-normal text-muted">Open the file above first.</span>
                                : match ? <span className="wup-mark">It matches. The file is exactly the one the {match} checksum was made from.</span>
                                : <span className="text-[#7a1f16]">{known ? `It doesn't match. Download the file again, and don't open this one.` : 'That isn\'t a complete checksum. MD5 has 32 characters, SHA-1 40, SHA-256 64 and SHA-512 128.'}</span>}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
