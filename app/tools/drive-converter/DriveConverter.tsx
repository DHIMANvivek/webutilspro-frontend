'use client';

import { useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { DriveFile, editableAs, loadSignIn, signIn, upload } from '@/lib/drive';
import { formatBytes } from '@/lib/browser';
import { CopyButton, Tick } from '@/components/bench/controls';
import DropZone from '@/components/bench/DropZone';
import { Problem } from '@/components/bench/panes';

interface Row { id: number; file: File; progress?: number; saved?: DriveFile; shared?: boolean; problem?: string }

let nextId = 0;

export default function DriveConverter() {
    const [rows, setRows] = useState<Row[]>([]);
    const [convert, setConvert] = useState(false);
    const [share, setShare] = useState(false);
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState('');

    const change = (id: number, values: Partial<Row>) => setRows((all) => all.map((row) => (row.id === id ? { ...row, ...values } : row)));
    const waiting = rows.filter(({ saved }) => !saved);
    const targets = [...new Set(waiting.map(({ file }) => editableAs(file.name)).filter(Boolean))];

    const add = (files: File[]) => {
        setProblem('');
        setRows((all) => [...all, ...files.map((file) => ({ id: nextId++, file }))]);
        // Loaded now, so that Google's window can open at once on the click below.
        loadSignIn().catch((error) => setProblem(error.message));
    };

    const send = async () => {
        setBusy(true);
        setProblem('');
        try {
            await signIn();
            for (const { id, file } of waiting) {
                change(id, { progress: 0, problem: undefined });
                try {
                    const saved = await upload(file, { convert, share, onProgress: (progress) => change(id, { progress }) });
                    change(id, { saved, shared: share, progress: undefined });
                } catch (error) {
                    change(id, { progress: undefined, problem: error instanceof Error ? error.message : 'The upload did not work.' });
                }
            }
        } catch (error) {
            setProblem(error instanceof Error ? error.message : 'The sign-in did not work.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="space-y-4">
            <DropZone label="Choose files" hint="or drop them here. Any type of file works." accept="" multiple onFiles={add} />

            {rows.length > 0 && (
                <div className="wup-sheet">
                    <ul className="divide-y divide-line">
                        {rows.map(({ id, file, progress, saved, shared, problem: wrong }) => (
                            <li key={id} className={`px-5 py-4 ${saved ? 'bg-rule-soft' : ''}`}>
                                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                                    <div className="min-w-0">
                                        <p className="break-words font-bold">{saved?.name ?? file.name}</p>
                                        <p className={`text-[0.9375rem] ${wrong ? 'text-[#7a1f16]' : saved ? 'text-[#5b5335]' : 'text-muted'}`} aria-live="polite">
                                            {wrong ?? (saved ? `In your Drive. ${shared ? 'Anyone with the link can view it.' : 'Only you can open it.'}` : progress === undefined ? formatBytes(file.size) : `Uploading, ${Math.round(progress * 100)}%`)}
                                        </p>
                                    </div>
                                    {saved ? (
                                        <div className="flex flex-wrap items-center gap-1">
                                            <CopyButton text={saved.webViewLink} label="Copy link" />
                                            <a href={saved.webViewLink} target="_blank" rel="noopener noreferrer" className="btn-small">Open <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
                                        </div>
                                    ) : (
                                        <button type="button" disabled={busy} onClick={() => setRows((all) => all.filter((row) => row.id !== id))} className="btn-small" aria-label={`Remove ${file.name}`}><X className="h-5 w-5" aria-hidden="true" /></button>
                                    )}
                                </div>
                                {progress !== undefined && <div className="mt-2 h-2 overflow-hidden rounded-sm bg-accent-soft"><div className="h-full bg-accent" style={{ width: `${progress * 100}%` }} /></div>}
                            </li>
                        ))}
                    </ul>
                    {waiting.length > 0 && (
                        <div className="border-t-2 border-dashed border-[#c3d0ca] px-5 pb-5 pt-3">
                            {targets.length > 0 && <Tick onSheet checked={convert} onChange={setConvert}>Turn documents into {targets.join(" and ")} files, so that you can edit them online</Tick>}
                            <Tick onSheet checked={share} onChange={setShare}>Let anyone with the link view them</Tick>
                            <button type="button" onClick={send} disabled={busy} className="btn-primary mt-3 !px-7 !py-3 !text-lg">{busy ? 'Uploading…' : `Upload ${waiting.length === 1 ? 'to Google Drive' : `${waiting.length} files to Google Drive`}`}</button>
                            <p className="mt-2 text-sm text-muted">Google asks you to sign in first, in its own window.</p>
                        </div>
                    )}
                </div>
            )}
            {problem && <div className="wup-sheet pt-5"><Problem>{problem}</Problem></div>}
        </div>
    );
}
