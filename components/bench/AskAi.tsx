'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Cpu } from 'lucide-react';
import { copyText } from '@/lib/browser';
import { CopyButton } from './controls';

/** The model that recent desktop versions of Chrome can run on the reader's own computer. */
interface LocalModel {
    availability: (options?: object) => Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>;
    create: (options?: object) => Promise<{ promptStreaming: (text: string, options?: object) => ReadableStream<string>; destroy: () => void }>;
}

const LANGUAGES = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] };
const model = () => (globalThis as { LanguageModel?: LocalModel }).LanguageModel;

/** Browsers and servers cut very long addresses, so the question goes to the clipboard as well. */
const link = (base: string, text: string) => { const query = encodeURIComponent(text); return query.length < 7000 ? `${base}${query}` : base.replace(/\?q=$/, ''); };

export default function AskAi({ question, localLabel }: { question: string; localLabel: string }) {
    const [state, setState] = useState<'none' | 'ready' | 'download'>('none');
    const [progress, setProgress] = useState<string | null>(null);
    const [answer, setAnswer] = useState('');
    const [copied, setCopied] = useState(false);
    const stop = useRef<AbortController | null>(null);

    useEffect(() => {
        model()?.availability(LANGUAGES).then((value) => setState(value === 'available' ? 'ready' : value === 'unavailable' ? 'none' : 'download')).catch(() => {});
        return () => stop.current?.abort();
    }, []);

    const run = async () => {
        stop.current?.abort();
        const control = new AbortController();
        stop.current = control;
        setAnswer('');
        setProgress('Starting…');
        let session: Awaited<ReturnType<LocalModel['create']>> | undefined;
        try {
            session = await model()!.create({
                ...LANGUAGES, signal: control.signal,
                monitor: (target: EventTarget) => target.addEventListener('downloadprogress', (event) => setProgress(`Chrome is downloading its model: ${Math.round((event as unknown as { loaded: number }).loaded * 100)}%`)),
            });
            setProgress('Thinking…');
            let text = '';
            const reader = session.promptStreaming(question, { signal: control.signal }).getReader();
            for (let part = await reader.read(); !part.done; part = await reader.read()) {
                text += part.value;
                setAnswer(text);
            }
            setProgress(null);
            setState('ready');
        } catch {
            if (!control.signal.aborted) setProgress('Chrome\'s model could not answer. Use one of the links instead.');
        } finally {
            session?.destroy();
        }
    };

    const open = async () => { await copyText(question); setCopied(true); setTimeout(() => setCopied(false), 4000); };

    return (
        <div>
            <div className="flex flex-wrap items-center gap-2.5">
                {state !== 'none' && <button type="button" onClick={run} className="btn-primary"><Cpu className="h-4 w-4" aria-hidden="true" /> {localLabel}</button>}
                <a href={link('https://claude.ai/new?q=', question)} target="_blank" rel="noopener noreferrer" onClick={open} className="btn-secondary">Ask Claude <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
                <a href={link('https://chatgpt.com/?q=', question)} target="_blank" rel="noopener noreferrer" onClick={open} className="btn-secondary">Ask ChatGPT <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a>
                <CopyButton text={question} label="Copy the question" />
            </div>
            <p className="mt-2 min-h-5 text-sm leading-5 text-muted" aria-live="polite">
                {copied ? 'The question is on your clipboard too, in case the page opens empty.'
                    : progress ?? (state === 'download' ? 'Chrome can answer on your own computer. The first time, it downloads a model of several gigabytes.' : state === 'ready' ? 'The first button uses the model inside Chrome, so nothing is sent anywhere.' : '')}
            </p>
            {answer && <div className="mt-3 whitespace-pre-wrap rounded-md bg-rule-soft p-4 text-[0.9375rem] leading-7">{answer}</div>}
        </div>
    );
}
