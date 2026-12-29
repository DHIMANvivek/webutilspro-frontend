'use client';

import { useEffect, useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { Choice } from './controls';
import { InputPane, ResultPane } from './panes';

export interface BenchMode {
    id: string;
    /** Text on the switch. */
    label: string;
    input: string;
    output: string;
    example: string;
    placeholder?: string;
    /** Name for the downloaded result. */
    fileName: string;
    accept?: string;
    /** The mode that undoes this one. Adds a button that sends the result back the other way. */
    reverse?: string;
    /** Returns the result. Throw an Error with a readable message when the input is wrong. */
    run: (text: string) => string | Promise<string>;
}

interface TextBenchProps {
    modes: BenchMode[];
    /** Extra settings, shown beside the switch on the mat. */
    options?: React.ReactNode;
    /** Shown under the bench, for example a table of details. */
    below?: (state: { mode: string; input: string; output: string }) => React.ReactNode;
    wrap?: boolean;
    /** Picks a mode for text handed over from the homepage. */
    guess?: (text: string) => string;
}

const EMPTY = { output: '', problem: '' };

/** Text in, text out, as you type. Most converters on the site are this with their own `modes`. */
export default function TextBench({ modes, options, below, wrap, guess }: TextBenchProps) {
    const [modeId, setModeId] = useState(modes[0].id);
    const [input, setInput] = useState('');
    const [result, setResult] = useState(EMPTY);
    const mode = modes.find((item) => item.id === modeId)!;

    useEffect(() => {
        let stale = false;
        const timer = setTimeout(async () => {
            if (!input.trim()) return setResult(EMPTY);
            try {
                const output = await mode.run(input);
                if (!stale) setResult({ output, problem: '' });
            } catch (error) {
                if (!stale) setResult({ output: '', problem: error instanceof Error ? error.message : String(error) });
            }
        }, input.length > 20_000 ? 250 : 0);
        return () => {
            stale = true;
            clearTimeout(timer);
        };
        // `mode` is rebuilt when a setting changes, which is when the result has to be worked out again.
    }, [input, mode]);

    const type = (text: string) => {
        if (!input && text && guess) setModeId(guess(text));
        setInput(text);
    };

    return (
        <div>
            {(modes.length > 1 || options) && (
                <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                    {modes.length > 1 && <Choice label="What to do" options={modes.map((item) => [item.id, item.label] as const)} value={modeId} onChange={setModeId} />}
                    {options}
                </div>
            )}
            <div className="wup-bench">
                <InputPane label={mode.input} value={input} onChange={type} example={mode.example} placeholder={mode.placeholder} accept={mode.accept} />
                <ResultPane
                    label={mode.output}
                    text={result.output}
                    problem={result.problem}
                    fileName={mode.fileName}
                    wrap={wrap}
                    actions={mode.reverse && (
                        <button type="button" onClick={() => { setModeId(mode.reverse!); setInput(result.output); }} className="btn-small">
                            <ArrowUpDown className="h-4 w-4 md:rotate-90" aria-hidden="true" /> Send back
                        </button>
                    )}
                />
            </div>
            {below?.({ mode: modeId, input, output: result.output })}
        </div>
    );
}
