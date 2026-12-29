'use client';

import { useEffect, useMemo, useState } from 'react';
import { askAi, explainError } from '@/lib/error-help';
import AskAi from '@/components/bench/AskAi';
import { InputPane } from '@/components/bench/panes';

const EXAMPLES: [string, string][] = [
    ['JavaScript', `TypeError: Cannot read properties of undefined (reading 'map')
    at ProductList (/shop/src/components/ProductList.jsx:12:21)
    at renderWithHooks (/shop/node_modules/react-dom/cjs/react-dom.development.js:15486:18)`],
    ['Python', `Traceback (most recent call last):
  File "/home/ana/report/main.py", line 8, in <module>
    total = "Total: " + 42
            ~~~~~~~~~~^~~~
TypeError: can only concatenate str (not "int") to str`],
    ['Git', `To github.com:ana/shop.git
 ! [rejected]        main -> main (fetch first)
error: failed to push some refs to 'github.com:ana/shop.git'`],
];

export default function AiErrorExplainer() {
    const [text, setText] = useState('');
    const result = useMemo(() => (text.trim() ? explainError(text) : null), [text]);

    useEffect(() => {
        const shared = new URLSearchParams(window.location.search).get('error');
        if (shared) setText(shared);
    }, []);

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-center gap-2 text-[0.9375rem] text-mat-text">
                Try an error from
                {EXAMPLES.map(([name, example]) => <button key={name} type="button" onClick={() => setText(example)} className="min-h-11 px-1.5 font-bold text-white underline decoration-mat-text underline-offset-4 hover:decoration-rule">{name}</button>)}
            </div>
            <div className="wup-bench md:!grid-cols-[2fr_3fr]">
                <InputPane label="Error message" value={text} onChange={setText} accept=".log,.txt" placeholder="Paste the whole message, with the lines below it" />
                <div className={`min-w-0 p-5 md:p-6 ${result?.help ? 'bg-rule-soft' : ''}`} aria-live="polite">
                    {!result ? <p className="text-[0.9375rem] leading-6 text-muted">The explanation appears here.</p> : (
                        <>
                            {result.language && <p className="text-sm font-bold text-[#5b5335]">{result.language}</p>}
                            <p className="mt-0.5 font-display text-2xl font-extrabold leading-tight">{result.help ? result.help.meaning : 'This message isn\'t in the list yet'}</p>
                            {result.place && <p className="mt-3 text-[0.9375rem] leading-6">Start looking in <span className="break-all rounded bg-white px-1.5 py-0.5 font-mono font-bold">{result.place}</span></p>}
                            {result.help ? (
                                <>
                                    <h2 className="mt-5 font-bold">What usually causes it</h2>
                                    <ul className="mt-1 list-disc space-y-1 pl-5 text-[0.9375rem] leading-6">{result.help.causes.map((cause) => <li key={cause}>{cause}</li>)}</ul>
                                    <h2 className="mt-5 font-bold">How to fix it</h2>
                                    <ol className="mt-1 list-decimal space-y-1 pl-5 text-[0.9375rem] leading-6">{result.help.fixes.map((fix) => <li key={fix}>{fix}</li>)}</ol>
                                    {result.help.before && result.help.after && (
                                        <div className="mt-5 grid gap-3">
                                            <Code label="Breaks" text={result.help.before} />
                                            <Code label="Works" text={result.help.after} />
                                        </div>
                                    )}
                                </>
                            ) : (
                                <>
                                    {result.headline && <p className="mt-4 break-words rounded-md bg-canvas px-4 py-3 font-mono text-sm leading-6">{result.headline}</p>}
                                    <p className="mt-4 text-[0.9375rem] leading-6">That line is the part to search for. An AI can look at the whole message, see below.</p>
                                </>
                            )}
                        </>
                    )}
                </div>
            </div>
            {result && (
                <div className="wup-sheet mt-4 p-5 md:p-6">
                    <h2 className="font-display text-xl font-bold">{result.help ? 'Still stuck? Ask an AI' : 'Ask an AI about it'}</h2>
                    <p className="mb-3 mt-1 text-[0.9375rem] leading-6 text-muted">The question is written for you and includes the message. Take out passwords and keys first.</p>
                    <AskAi question={askAi(text, result.language)} localLabel="Explain with Chrome" />
                </div>
            )}
        </div>
    );
}

function Code({ label, text }: { label: string; text: string }) {
    return (
        <div className="rounded-md bg-white p-3">
            <span className="text-sm font-bold text-muted">{label}</span>
            <pre className="overflow-x-auto font-mono text-sm leading-6" tabIndex={0}>{text}</pre>
        </div>
    );
}
