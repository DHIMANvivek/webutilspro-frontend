'use client';

import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { drawPage, flow, OCR_LANGUAGES, openPdf, readPage } from '@/lib/pdf-text';
import { formatBytes } from '@/lib/browser';
import { Choice, SelectField, TextField, Tick } from '@/components/bench/controls';
import DropZone from '@/components/bench/DropZone';
import { Problem, ResultPane } from '@/components/bench/panes';

/** Fewer letters than this on a page usually means that the page is a picture. */
const SCANNED = 12;

export default function PDFExtractor() {
    const [file, setFile] = useState<File | null>(null);
    const [pages, setPages] = useState<string[]>([]);
    const [scans, setScans] = useState<number[]>([]);
    const [progress, setProgress] = useState('');
    const [problem, setProblem] = useState('');
    const [locked, setLocked] = useState(false);
    const [password, setPassword] = useState('');
    const [language, setLanguage] = useState('eng');
    const [lines, setLines] = useState<'printed' | 'flowing'>('printed');
    const [numbers, setNumbers] = useState(true);
    const pdf = useRef<PDFDocumentProxy | null>(null);
    /** Goes up with every new file, so that work on an older one stops. */
    const job = useRef(0);

    useEffect(() => () => { job.current += 1; pdf.current?.loadingTask.destroy(); }, []);

    const open = async (next: File | undefined, secret = '') => {
        if (!next) return;
        const current = ++job.current;
        const stale = () => job.current !== current;
        pdf.current?.loadingTask.destroy();
        pdf.current = null;
        setFile(next);
        setPages([]);
        setScans([]);
        setProblem('');
        setLocked(false);
        if (/^image\//.test(next.type)) {
            setPages(['']);
            return setScans([1]);
        }
        setProgress('Opening the file…');
        try {
            const opened = await openPdf(await next.arrayBuffer(), secret || undefined);
            if (stale()) return opened.loadingTask.destroy();
            pdf.current = opened;
            const found: string[] = [];
            for (let number = 1; number <= opened.numPages; number += 1) {
                setProgress(`Reading page ${number} of ${opened.numPages}…`);
                found.push(await readPage(opened, number));
                if (stale()) return;
            }
            setPages(found);
            setScans(found.flatMap((text, index) => (text.replace(/\s/g, '').length < SCANNED ? [index + 1] : [])));
        } catch (error) {
            if (stale()) return;
            const name = error instanceof Error ? error.name : '';
            if (name === 'PasswordException') { setLocked(true); if (secret) setProblem('That password doesn\'t open this file.'); }
            else setProblem(name === 'InvalidPDFException' ? 'This is not a PDF, or the file is damaged.' : 'The file could not be read. Reload the page and try again.');
        }
        if (!stale()) setProgress('');
    };

    const recognise = async () => {
        const current = job.current;
        const stale = () => job.current !== current;
        setProblem('');
        setProgress('Loading the text recognition…');
        let worker: import('tesseract.js').Worker | undefined;
        try {
            const { createWorker } = await import('tesseract.js');
            let page = 0;
            worker = await createWorker(language, 1, {
                logger: ({ status, progress: part }) => { if (!stale() && status === 'recognizing text') setProgress(`Reading ${scans.length > 1 ? `scanned page ${page} of ${scans.length}` : 'the picture'}: ${Math.round(part * 100)}%`); },
            });
            for (const number of scans) {
                page += 1;
                const { data } = await worker.recognize(pdf.current ? await drawPage(pdf.current, number) : file!);
                if (stale()) return;
                setPages((all) => all.map((text, index) => (index === number - 1 ? data.text.trim() : text)));
            }
            setScans([]);
        } catch {
            if (!stale()) setProblem('The text recognition could not be loaded. Check your connection and try again.');
        } finally {
            worker?.terminate();
            if (!stale()) setProgress('');
        }
    };

    const text = pages
        .map((page) => (lines === 'flowing' ? flow(page) : page))
        .map((page, index) => (page && numbers && pages.length > 1 ? `[Page ${index + 1}]\n\n${page}` : page))
        .filter(Boolean)
        .join('\n\n');
    const words = pages.join(' ').match(/[\p{L}\p{N}]+/gu)?.length ?? 0;

    return (
        <div className="space-y-4">
            <DropZone label={file ? 'Choose another file' : 'Choose a PDF'} hint="or drop it here. Photos and scans of text (JPG, PNG, WebP) work too." accept=".pdf,application/pdf,image/png,image/jpeg,image/webp" onFiles={([first]) => open(first)} />

            {file && (
                <div className="wup-sheet">
                    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
                        <div className="min-w-0">
                            <p className="break-words font-bold">{file.name}</p>
                            <p className="text-[0.9375rem] text-muted" aria-live="polite">{progress || [formatBytes(file.size), pages.length > 0 && !/^image/.test(file.type) && `${pages.length} ${pages.length === 1 ? 'page' : 'pages'}`, words > 0 && `${words.toLocaleString('en')} words`].filter(Boolean).join(', ')}</p>
                        </div>
                        {text && (
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                                <Choice label="Lines" onSheet options={[['printed', 'Lines as printed'], ['flowing', 'Flowing paragraphs']]} value={lines} onChange={setLines} />
                                {pages.length > 1 && <Tick onSheet checked={numbers} onChange={setNumbers}>Page numbers</Tick>}
                            </div>
                        )}
                    </div>

                    {problem && <Problem>{problem}</Problem>}

                    {locked && (
                        <form onSubmit={(event) => { event.preventDefault(); open(file, password); }} className="flex flex-wrap items-end gap-3 px-5 pb-5">
                            <TextField label="This PDF is locked. Its password:" onSheet type="password" autoComplete="off" value={password} onChange={setPassword} className="w-full max-w-xs" />
                            <button type="submit" disabled={!password} className="btn-primary">Open</button>
                        </form>
                    )}

                    {scans.length > 0 && !progress && (
                        <div className="mx-5 mb-5 rounded-md bg-accent-soft p-4">
                            <p className="max-w-2xl leading-7">{scans.length === pages.length ? (/^image/.test(file.type) ? 'This is a picture, so its text has to be recognised.' : 'These pages are pictures without text inside, as scanners make them. The text can be recognised.') : `${scans.length} of the ${pages.length} pages hold no text. They are pictures or empty: page ${scans.slice(0, 12).join(', ')}${scans.length > 12 ? '…' : ''}.`}</p>
                            <div className="mt-3 flex flex-wrap items-end gap-3">
                                <SelectField label="Language of the text" onSheet value={language} onChange={setLanguage} options={OCR_LANGUAGES} className="w-60" />
                                <button type="button" onClick={recognise} className="btn-primary">Recognise the text</button>
                            </div>
                        </div>
                    )}

                    {text && <div className="border-t-2 border-dashed border-[#c3d0ca]"><ResultPane label="Text" text={text} fileName={`${file.name.replace(/\.[^.]+$/, '')}.txt`} /></div>}
                </div>
            )}
        </div>
    );
}
