'use client';

import { useEffect, useMemo, useState } from 'react';
import { byteLength, formatBytes, gzipSize } from '@/lib/browser';
import { minify, type MinifyKind } from '@/lib/minify';
import TextBench, { type BenchMode } from '@/components/bench/TextBench';

const EXAMPLES: Record<MinifyKind, string> = {
    js: `// Adds up a shopping cart
function total(items, discount) {
    const subtotal = items.reduce((sum, item) => {
        return sum + item.price * item.quantity;
    }, 0);

    if (discount === undefined) {
        return subtotal;
    }
    return subtotal - subtotal * discount;
}

export default total;
`,
    css: `/* Buttons */
.button {
    color: #ffffff;
    background-color: #0f6a5a;
    margin: 0px 0px 0px 0px;
    padding: 10px 20px 10px 20px;
}

.button:hover {
    color: #ffffff;
    background-color: #0b4f44;
}
`,
    html: `<!DOCTYPE html>
<html>
    <!-- The menu page -->
    <head>
        <title>Menu</title>
        <style>
            h1 { color: #ff0000; }
        </style>
    </head>
    <body>
        <h1 class="title">Menu</h1>
        <input type="text" disabled="disabled">
    </body>
</html>
`,
};

const MODES: [MinifyKind, string, string][] = [['js', 'JavaScript', '.js,.mjs,.cjs'], ['css', 'CSS', '.css'], ['html', 'HTML', '.html,.htm']];

export default function Minifier() {
    const modes = useMemo<BenchMode[]>(() => MODES.map(([id, label, accept]) => ({
        id, label, accept, input: `Your ${label}`, output: 'Minified', example: EXAMPLES[id], placeholder: `Paste ${label}, or drop a file here`, fileName: `minified.min.${id}`,
        run: (text) => minify(id, text),
    })), []);

    return (
        <TextBench
            modes={modes}
            guess={(text) => (/^\s*</.test(text) ? 'html' : /^[^{}()=]*\{[^{}]*:[^{}]*\}/.test(text) && !/\b(?:function|const|let|var|class|import|export)\b/.test(text) ? 'css' : 'js')}
            below={({ input, output }) => output && <Savings before={input} after={output} />}
        />
    );
}

/** Compares sizes before and after, also compressed, because that is what visitors download. */
function Savings({ before, after }: { before: string; after: string }) {
    const [zipped, setZipped] = useState<[number, number] | null>(null);
    useEffect(() => {
        let stale = false;
        Promise.all([gzipSize(before), gzipSize(after)]).then((sizes) => !stale && setZipped(sizes));
        return () => { stale = true; };
    }, [before, after]);

    const rows: [string, number, number][] = [['The file itself', byteLength(before), byteLength(after)]];
    if (zipped) rows.push(['Compressed with gzip, as servers send it', ...zipped]);

    return (
        <div className="wup-sheet mt-4 overflow-x-auto p-5">
            <table className="wup-table">
                <thead><tr><th scope="col">Size</th><th scope="col" className="num">Before</th><th scope="col" className="num">After</th><th scope="col" className="num">Saved</th></tr></thead>
                <tbody>
                    {rows.map(([label, from, to]) => (
                        <tr key={label}>
                            <th scope="row" className="font-medium">{label}</th>
                            <td className="num">{formatBytes(from)}</td>
                            <td className="num">{formatBytes(to)}</td>
                            <td className="num"><span className="wup-mark font-bold">{to < from ? `${Math.round((1 - to / from) * 100)}%` : 'nothing'}</span></td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
