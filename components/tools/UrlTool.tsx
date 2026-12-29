'use client';

import { useMemo, useState } from 'react';
import { Tick } from '@/components/bench/controls';
import TextBench, { type BenchMode } from '@/components/bench/TextBench';

/** Encodes what can't be in a link and leaves its structure, and codes that are already there, alone. */
const encodeWhole = (text: string) => text.trim().replace(/%(?![0-9a-f]{2})|[^A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]/giu, (char) => encodeURIComponent(char));

function decode(text: string, plusIsSpace: boolean) {
    const source = plusIsSpace ? text.replace(/\+/g, ' ') : text;
    try {
        return decodeURIComponent(source);
    } catch {
        const wrong = source.match(/%(?![0-9a-f]{2}).{0,2}/i)?.[0];
        throw new Error(wrong
            ? `"${wrong}" isn't a complete code. A % must be followed by two characters from 0-9 and A-F. A plain percent sign is written %25.`
            : 'Some codes here don\'t form a valid character in UTF-8. The text may be cut off, or encoded with an older character set.');
    }
}

function split(text: string) {
    try {
        const url = new URL(text.trim());
        return /^(?:https?|ftp|mailto|wss?):$/.test(url.protocol) ? url : null;
    } catch {
        return null;
    }
}

export default function UrlTool() {
    const [plus, setPlus] = useState(false);
    const modes = useMemo<BenchMode[]>(() => [
        {
            id: 'encode', label: 'Encode text', input: 'Text for a link', output: 'Encoded', example: 'café & bar', fileName: 'encoded.txt', reverse: 'decode',
            placeholder: 'A search word, a name, or a whole address you want to put inside another one',
            run: (text) => { const result = encodeURIComponent(text); return plus ? result.replace(/%20/g, '+') : result; },
        },
        {
            id: 'whole', label: 'Repair a whole link', input: 'Link with spaces or accents', output: 'Working link', example: 'https://example.com/menü/crème brûlée?size=big one', fileName: 'link.txt', reverse: 'decode',
            placeholder: 'https://example.com/my file.pdf', run: encodeWhole,
        },
        {
            id: 'decode', label: 'Decode', input: 'Encoded text or link', output: 'Decoded', example: 'https://shop.example/search?q=caf%C3%A9%20%26%20bar&from=mail%2Bspring', fileName: 'decoded.txt', reverse: 'encode',
            placeholder: 'caf%C3%A9%20%26%20bar', run: (text) => decode(text, plus),
        },
    ], [plus]);

    return (
        <TextBench
            modes={modes}
            options={<Tick checked={plus} onChange={setPlus}>A space is + (as in web forms)</Tick>}
            guess={(text) => (/%[0-9a-f]{2}/i.test(text) ? 'decode' : /^https?:\/\/\S*\s/i.test(text) ? 'whole' : 'encode')}
            below={({ mode, input, output }) => <LinkParts text={mode === 'whole' ? output : input} />}
        />
    );
}

/** Takes a link apart, so each value can be read on its own. */
function LinkParts({ text }: { text: string }) {
    const url = split(text);
    if (!url) return null;
    const params = Array.from(url.searchParams);
    const readable = (part: string) => { try { return decodeURIComponent(part); } catch { return part; } };

    return (
        <div className="wup-sheet mt-4 overflow-x-auto p-5">
            <h2 className="font-display text-[1.0625rem] font-bold">What is in this link</h2>
            <table className="wup-table mt-2">
                <tbody className="font-mono text-sm">
                    <tr><th scope="row" className="w-40 font-sans font-medium text-muted">Site</th><td className="break-all">{url.host || url.protocol}</td></tr>
                    {url.pathname.length > 1 && <tr><th scope="row" className="font-sans font-medium text-muted">Path</th><td className="break-all">{readable(url.pathname)}</td></tr>}
                    {params.map(([name, value], index) => (
                        <tr key={index}><th scope="row" className="break-all font-bold">{name}</th><td className="break-all">{value || <span className="font-sans text-muted">empty</span>}</td></tr>
                    ))}
                    {url.hash && <tr><th scope="row" className="font-sans font-medium text-muted">Jumps to</th><td className="break-all">{readable(url.hash)}</td></tr>}
                </tbody>
            </table>
        </div>
    );
}
