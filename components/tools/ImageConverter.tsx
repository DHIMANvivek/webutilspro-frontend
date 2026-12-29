'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { formatBytes, saveFile } from '@/lib/browser';
import { draw, encode, openPicture, rename, TYPE_NAMES, type ImageType } from '@/lib/image';
import { makeZip } from '@/lib/zip';
import DropZone from '@/components/bench/DropZone';
import { Choice, RangeField, SelectField } from '@/components/bench/controls';

interface Item {
    id: number;
    file: File;
    result?: { blob: Blob; url: string; width: number; height: number };
    problem?: string;
}

const SIZES = [['0', 'Keep the size'], ['3840', '3840 px (4K screen)'], ['1920', '1920 px (full screen)'], ['1200', '1200 px (blog, shop)'], ['800', '800 px (email)'], ['400', '400 px (thumbnail)']] as const;
let nextId = 1;

export default function ImageConverter() {
    const [items, setItems] = useState<Item[]>([]);
    const [type, setType] = useState<ImageType>('image/jpeg');
    const [quality, setQuality] = useState(85);
    const [limit, setLimit] = useState('0');
    const latest = useRef(0);
    const urls = useRef<string[]>([]);
    const files = items.map(({ id }) => id).join();

    useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);

    // Works through the list again when a file is added or a setting changes. A newer round ends the older one.
    useEffect(() => {
        const round = ++latest.current;
        const timer = setTimeout(async () => {
            urls.current.forEach((url) => URL.revokeObjectURL(url));
            urls.current = [];
            for (const { id, file } of items) {
                let next: Partial<Item>;
                try {
                    const canvas = draw(await openPicture(file), Number(limit), type);
                    const blob = await encode(canvas, type, quality / 100);
                    const url = URL.createObjectURL(blob);
                    urls.current.push(url);
                    next = { result: { blob, url, width: canvas.width, height: canvas.height }, problem: undefined };
                } catch (error) {
                    next = { result: undefined, problem: (error as Error).message };
                }
                if (round !== latest.current) return;
                setItems((all) => all.map((item) => (item.id === id ? { ...item, ...next } : item)));
            }
        }, 150);
        return () => clearTimeout(timer);
        // `files` stands for the list itself, which also changes when a result comes in.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [files, type, quality, limit]);

    const add = (list: File[]) => setItems((all) => [...all, ...list.filter((file) => file.type.startsWith('image/') || /\.(?:jpe?g|png|webp|avif|gif|svg|bmp|heic)$/i.test(file.name)).map((file) => ({ id: nextId++, file }))]);
    const ready = items.filter((item) => item.result);
    const saveAll = async () => saveFile('pictures.zip', await makeZip(ready.map(({ file, result }) => ({ name: rename(file.name, type), data: result!.blob }))));

    return (
        <div>
            <DropZone label="Choose pictures" hint="or drop or paste them here. JPG, PNG, WebP, AVIF, GIF, SVG and BMP" accept="image/*" multiple onFiles={add} />
            {items.length > 0 && (
                <div className="wup-sheet mt-4">
                    <div className="flex flex-wrap items-end gap-x-6 gap-y-4 border-b-2 border-dashed border-[#c3d0ca] p-5">
                        <Choice label="Turn into" showLabel onSheet options={(Object.entries(TYPE_NAMES) as [ImageType, string][])} value={type} onChange={setType} />
                        <SelectField label="Longest side" onSheet value={limit} onChange={setLimit} options={SIZES} className="w-52" />
                        {type !== 'image/png' && <RangeField label="Quality" onSheet value={quality} onChange={setQuality} min={30} max={100} step={5} unit="%" className="w-44" />}
                        {ready.length > 1 && <button type="button" onClick={saveAll} className="btn-primary sm:ml-auto"><Download className="h-4 w-4" aria-hidden="true" /> All {ready.length} as ZIP</button>}
                    </div>
                    <ul className="divide-y divide-line">
                        {items.map(({ id, file, result, problem }) => (
                            <li key={id} className="flex items-center gap-4 px-5 py-3">
                                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded bg-canvas">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    {result && <img src={result.url} alt="" className="max-h-full max-w-full" />}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-bold">{result ? rename(file.name, type) : file.name}</p>
                                    <p className="text-[0.9375rem] leading-6 text-muted">{problem ? <span className="text-[#7a1f16]">{problem}</span> : result ? <>{result.width} × {result.height}, {formatBytes(file.size)} <span aria-hidden="true">→</span><span className="sr-only">to</span> <span className="wup-mark font-bold">{formatBytes(result.blob.size)}</span></> : 'Working…'}</p>
                                </div>
                                {result && <a href={result.url} download={rename(file.name, type)} className="btn-secondary !px-3.5"><Download className="h-4 w-4" aria-hidden="true" /><span className="hidden sm:inline">Save</span><span className="sr-only sm:hidden">Save</span></a>}
                                <button type="button" onClick={() => setItems(items.filter((item) => item.id !== id))} className="btn-small" aria-label={`Remove ${file.name}`}><X className="h-4 w-4" /></button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
