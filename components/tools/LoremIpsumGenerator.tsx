'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { randomBelow } from '@/lib/random';
import { Choice, RangeField, Tick } from '@/components/bench/controls';
import { ResultPane } from '@/components/bench/panes';

type Unit = 'paragraphs' | 'sentences' | 'words';

const OPENING = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';
const WORDS = 'a ac accumsan ad aenean aliquam aliquet ante arcu at auctor augue bibendum blandit commodo condimentum congue consequat convallis cras curabitur cursus dapibus diam dictum dignissim donec dui duis efficitur egestas eget eleifend elementum enim erat eros est et etiam eu euismod facilisis fames faucibus felis fermentum feugiat finibus fringilla fusce gravida habitant hendrerit iaculis id imperdiet in integer interdum justo lacinia lacus laoreet lectus leo libero ligula lobortis luctus maecenas magna malesuada massa mattis mauris maximus metus mi mollis morbi nam nec neque nibh nisi nisl non nulla nunc odio orci ornare pellentesque pharetra placerat porta porttitor posuere praesent pretium primis proin pulvinar purus quam quis quisque rhoncus risus rutrum sagittis sapien scelerisque sem semper senectus sodales sollicitudin suscipit suspendisse tellus tempus tincidunt tortor tristique turpis ullamcorper ultrices urna ut varius vehicula vel velit venenatis vestibulum vitae vivamus viverra volutpat vulputate'.split(' ');

const word = (previous?: string): string => {
    const next = WORDS[randomBelow(WORDS.length)];
    return next === previous ? word(previous) : next;
};

function sentence() {
    const length = 6 + randomBelow(10);
    const words: string[] = [];
    for (let i = 0; i < length; i++) words.push(word(words[i - 1]));
    // A comma somewhere in the middle of longer sentences.
    if (length > 9) words[3 + randomBelow(length - 6)] += ',';
    const text = words.join(' ');
    return `${text[0].toUpperCase()}${text.slice(1)}.`;
}

function generate(unit: Unit, count: number, classic: boolean): string[] {
    const sentences = (total: number, opening: boolean) => Array.from({ length: total }, (_, i) => (opening && i === 0 ? OPENING : sentence())).join(' ');
    if (unit === 'sentences') return [sentences(count, classic)];
    if (unit === 'paragraphs') return Array.from({ length: count }, (_, i) => sentences(4 + randomBelow(4), classic && i === 0));
    const words = classic ? OPENING.replace(/[.,]/g, '').split(' ').slice(0, count) : [];
    while (words.length < count) words.push(word(words[words.length - 1]));
    const text = words.join(' ');
    return [text[0].toUpperCase() + text.slice(1)];
}

export default function LoremIpsumGenerator() {
    const [unit, setUnit] = useState<Unit>('paragraphs');
    const [count, setCount] = useState(3);
    const [classic, setClassic] = useState(true);
    const [html, setHtml] = useState(false);
    const [blocks, setBlocks] = useState<string[]>([]);

    const make = useCallback(() => setBlocks(generate(unit, count, classic)), [unit, count, classic]);
    useEffect(make, [make]);

    const text = html ? blocks.map((block) => `<p>${block}</p>`).join('\n') : blocks.join('\n\n');
    const words = blocks.join(' ').split(' ').filter(Boolean).length;

    return (
        <div className="wup-bench">
            <div className="space-y-5 p-5">
                <Choice label="Count in" showLabel onSheet options={[['paragraphs', 'Paragraphs'], ['sentences', 'Sentences'], ['words', 'Words']]} value={unit} onChange={(next) => { setUnit(next); setCount(next === 'words' ? 50 : next === 'sentences' ? 5 : 3); }} />
                <RangeField label="How many" onSheet value={count} onChange={setCount} min={1} max={unit === 'words' ? 500 : unit === 'sentences' ? 50 : 20} />
                <div>
                    <Tick onSheet checked={classic} onChange={setClassic}>Start with “Lorem ipsum dolor sit amet”</Tick>
                    <Tick onSheet checked={html} onChange={setHtml}>Put each paragraph in &lt;p&gt; tags</Tick>
                </div>
                <button type="button" onClick={make} className="btn-primary"><RefreshCw className="h-4 w-4" aria-hidden="true" /> New text</button>
            </div>
            <ResultPane label={`${words} word${words === 1 ? '' : 's'}, ${text.length.toLocaleString('en')} characters`} text={text} fileName={html ? 'lorem.html' : 'lorem.txt'} empty="" />
        </div>
    );
}
