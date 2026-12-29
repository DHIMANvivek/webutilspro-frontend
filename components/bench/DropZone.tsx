'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';

/** Takes pictures by clicking, dropping or pasting. */
export default function DropZone({ label, hint, accept, multiple = false, onFiles }: { label: string; hint: string; accept: string; multiple?: boolean; onFiles: (files: File[]) => void }) {
    const picker = useRef<HTMLInputElement>(null);
    const [over, setOver] = useState(false);
    const take = useRef(onFiles);
    take.current = onFiles;

    useEffect(() => {
        const paste = (event: ClipboardEvent) => {
            const files = Array.from(event.clipboardData?.files ?? []);
            if (files.length) { event.preventDefault(); take.current(files); }
        };
        window.addEventListener('paste', paste);
        return () => window.removeEventListener('paste', paste);
    }, []);

    return (
        <>
            <button
                type="button"
                onClick={() => picker.current?.click()}
                onDragOver={(event) => { event.preventDefault(); setOver(true); }}
                onDragLeave={() => setOver(false)}
                onDrop={(event) => { event.preventDefault(); setOver(false); onFiles(Array.from(event.dataTransfer.files)); }}
                className={`flex w-full flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors md:py-14 ${over ? 'border-rule bg-white/15' : 'border-white/40 hover:border-rule hover:bg-white/5'}`}
            >
                <ImagePlus className="h-9 w-9 text-rule" aria-hidden="true" />
                <span className="mt-3 font-display text-xl font-bold">{label}</span>
                <span className="mt-1 text-[0.9375rem] leading-6 text-mat-text">{hint}</span>
            </button>
            <input ref={picker} type="file" accept={accept} multiple={multiple} hidden onChange={(event) => { onFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
        </>
    );
}
