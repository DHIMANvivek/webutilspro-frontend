'use client';

import { useMemo, useState } from 'react';
import { Tick } from '@/components/bench/controls';
import TextBench, { type BenchMode } from '@/components/bench/TextBench';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function encode(text: string, everything: boolean) {
    const escaped = text.replace(/[&<>"']/g, (char) => ESCAPES[char]);
    return everything ? escaped.replace(/[^\x00-\x7f]/gu, (char) => `&#${char.codePointAt(0)};`) : escaped;
}

/** Lets the browser read the entities, so all 2,000 or so names work. Tags stay as they are. */
function decode(text: string) {
    const field = document.createElement('textarea');
    field.innerHTML = text.replace(/</g, '&lt;');
    return field.value;
}

export default function HtmlEncoder() {
    const [everything, setEverything] = useState(false);
    const modes = useMemo<BenchMode[]>(() => [
        {
            id: 'encode', label: 'Encode', input: 'HTML or text', output: 'Safe to show on a page', example: '<a href="/menu?a=1&b=2">Crème brûlée > pudding</a>', fileName: 'encoded.html', accept: '.html,.htm,.txt,.svg,.xml', reverse: 'decode',
            placeholder: '<b>5 > 3</b>', run: (text) => encode(text, everything),
        },
        {
            id: 'decode', label: 'Decode', input: 'Text with entities', output: 'Decoded', example: '&lt;p&gt;Fish &amp; chips &mdash; &euro;9&hellip;&lt;/p&gt;', fileName: 'decoded.html', accept: '.html,.htm,.txt,.svg,.xml', reverse: 'encode',
            placeholder: '&lt;b&gt;5 &gt; 3&lt;/b&gt;', run: decode,
        },
    ], [everything]);

    return (
        <TextBench
            modes={modes}
            options={<Tick checked={everything} onChange={setEverything}>Also encode accents, symbols and emoji</Tick>}
            guess={(text) => (/&(?:#\d+|#x[\da-f]+|[a-z]+\d*);/i.test(text) && !/<\w/.test(text) ? 'decode' : 'encode')}
        />
    );
}
