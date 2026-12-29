'use client';

import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { base64ToBytes, bytesToBase64, bytesToText, sniff, toUrlSafe } from '@/lib/base64';
import { formatBytes, saveFile } from '@/lib/browser';
import { Choice, CopyButton, Tick } from '@/components/bench/controls';
import { Facts, InputPane, ResultPane } from '@/components/bench/panes';

type Mode = 'encode' | 'decode';
type LoadedFile = { name: string; type: string; bytes: Uint8Array<ArrayBuffer> };

const EXAMPLES: Record<Mode, string> = { encode: 'Crème brûlée costs €7 😋', decode: 'Q3LDqG1lIGJyw7tsw6llIGNvc3RzIOKCrDcg8J+Yiw==' };

const hexDump = (bytes: Uint8Array) => Array.from(bytes.subarray(0, 64), (byte) => byte.toString(16).padStart(2, '0')).join(' ');

/** Looks like Base64 that decodes to readable text, as opposed to an ordinary word. */
function looksEncoded(text: string) {
    try {
        return text.trim().length >= 8 && /[=+/\d]|[a-z][A-Z]/.test(text) && bytesToText(base64ToBytes(text)) !== null;
    } catch {
        return false;
    }
}

export default function Base64Tool() {
    const [mode, setMode] = useState<Mode>('encode');
    const [text, setText] = useState('');
    const [file, setFile] = useState<LoadedFile | null>(null);
    const [urlSafe, setUrlSafe] = useState(false);

    const type = (value: string) => {
        if (!text && value.length > 1 && looksEncoded(value)) setMode('decode');
        setFile(null);
        setText(value);
    };

    const encoded = useMemo(() => {
        const bytes = file?.bytes ?? new TextEncoder().encode(text);
        const base64 = bytesToBase64(bytes);
        return urlSafe ? toUrlSafe(base64) : base64;
    }, [file, text, urlSafe]);

    const decoded = useMemo(() => {
        if (mode !== 'decode' || !text.trim()) return null;
        try {
            const bytes = base64ToBytes(text);
            return { bytes, text: bytesToText(bytes), kind: sniff(bytes), problem: '' };
        } catch (error) {
            return { bytes: new Uint8Array(), text: null, kind: null, problem: (error as Error).message };
        }
    }, [mode, text]);

    const [picture, setPicture] = useState('');
    useEffect(() => {
        if (!decoded?.kind?.type.startsWith('image/')) return setPicture('');
        const url = URL.createObjectURL(new Blob([decoded.bytes], { type: decoded.kind.type }));
        setPicture(url);
        return () => URL.revokeObjectURL(url);
    }, [decoded]);

    const isFile = decoded && !decoded.problem && decoded.text === null;

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                <Choice label="What to do" options={[['encode', 'Encode'], ['decode', 'Decode']]} value={mode} onChange={(next) => { setMode(next); setFile(null); }} />
                {mode === 'encode' && <Tick checked={urlSafe} onChange={setUrlSafe}>Safe for links and file names</Tick>}
            </div>
            <div className="wup-bench">
                <InputPane
                    label={mode === 'encode' ? 'Text or file' : 'Base64'}
                    value={file ? `${file.name}, ${formatBytes(file.bytes.length)}` : text}
                    onChange={type}
                    example={EXAMPLES[mode]}
                    placeholder={mode === 'encode' ? 'Type text, or drop a file here' : 'Paste Base64 or a data: link'}
                    accept="*"
                    onFile={async (chosen) => {
                        if (mode === 'decode') return type(await chosen.text());
                        setFile({ name: chosen.name, type: chosen.type, bytes: new Uint8Array(await chosen.arrayBuffer()) });
                    }}
                />
                {mode === 'encode' ? (
                    <ResultPane
                        label="Base64"
                        text={file || text ? encoded : ''}
                        fileName="encoded.txt"
                        actions={file && <CopyButton text={`data:${file.type || 'application/octet-stream'};base64,${bytesToBase64(file.bytes)}`} label="Copy as data: link" />}
                    />
                ) : (
                    <ResultPane
                        label={isFile ? 'This is a file' : 'Text'}
                        text={decoded?.text ?? ''}
                        fileName="decoded.txt"
                        problem={decoded?.problem}
                        actions={isFile && (
                            <button type="button" onClick={() => saveFile(`decoded.${decoded.kind?.extension ?? 'bin'}`, decoded.bytes, decoded.kind?.type)} className="btn-small">
                                <Download className="h-4 w-4" aria-hidden="true" /> Download file
                            </button>
                        )}
                    >
                        {isFile ? (
                            <div className="px-5 pb-5">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                {picture && <img src={picture} alt="The decoded picture" className="mb-4 max-h-72 max-w-full rounded-md bg-white" />}
                                <Facts rows={[
                                    ['Kind', decoded.kind?.type ?? 'Unknown'],
                                    ['Size', formatBytes(decoded.bytes.length)],
                                    ['First bytes', hexDump(decoded.bytes)],
                                ]} />
                            </div>
                        ) : undefined}
                    </ResultPane>
                )}
            </div>
        </div>
    );
}
