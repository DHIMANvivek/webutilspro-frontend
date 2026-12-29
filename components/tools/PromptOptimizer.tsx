'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { askAiToImprove, buildPrompt, checkPrompt, guessKind, PROMPT_KINDS, type PromptKind } from '@/lib/prompt-check';
import AskAi from '@/components/bench/AskAi';
import { Choice, Tick } from '@/components/bench/controls';
import { InputPane, ResultPane } from '@/components/bench/panes';

const EXAMPLE = 'write a good email to my customers about the new opening hours';

export default function PromptOptimizer() {
    const [text, setText] = useState('');
    const [chosen, setChosen] = useState<PromptKind | null>(null);
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [askFirst, setAskFirst] = useState(true);

    const kind = chosen ?? guessKind(text);
    const report = useMemo(() => checkPrompt(text, kind), [text, kind]);
    const better = useMemo(() => buildPrompt(text, kind, answers, askFirst), [text, kind, answers, askFirst]);
    const isReady = text.trim().length > 2;
    const open = report.parts.filter((part) => !part.found);
    const done = report.parts.length - open.filter((part) => !answers[part.id]?.trim()).length;

    // Answers belong to one kind of task. Start fresh when it changes.
    useEffect(() => setAnswers({}), [kind]);

    const answer = (id: string, value: string) => setAnswers((all) => ({ ...all, [id]: value }));

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                <Choice label="What it is for" options={PROMPT_KINDS} value={kind} onChange={setChosen} />
                <Tick checked={askFirst} onChange={setAskFirst}>Let the AI ask questions first</Tick>
            </div>
            <div className="wup-bench [&_.wup-field]:md:min-h-[15rem]">
                <InputPane label="Your prompt" value={text} onChange={setText} example={EXAMPLE} placeholder="Type the prompt the way you would normally write it" />
                <ResultPane label="Clearer prompt" text={isReady ? better : ''} empty="Write a prompt, then answer the questions below. The clearer version builds up here." />
            </div>

            {isReady && (
                <div className="wup-sheet mt-4 p-5 md:p-6">
                    <h2 className="font-display text-xl font-bold">{open.length ? 'What the AI would have to guess' : 'Your prompt covers everything on the list'}</h2>
                    <p className="mt-1 text-[0.9375rem] leading-6 text-muted">{done} of {report.parts.length} points {done === 1 ? 'is' : 'are'} clear. Skip what doesn&apos;t matter to you.</p>
                    <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-2">
                        {open.map((part) => (
                            <div key={part.id}>
                                <label htmlFor={`prompt-${part.id}`} className="block font-bold">{part.question}</label>
                                {part.options.length > 0 && (
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {part.options.map((option) => (
                                            <button key={option} type="button" aria-pressed={answers[part.id] === option} onClick={() => answer(part.id, answers[part.id] === option ? '' : option)} className="min-h-10 rounded-md border border-[#a9bab3] px-3 py-1.5 text-left text-[0.9375rem] hover:bg-accent-soft aria-pressed:border-mat aria-pressed:bg-mat aria-pressed:text-white">{option}</button>
                                        ))}
                                    </div>
                                )}
                                <input id={`prompt-${part.id}`} type="text" value={answers[part.id] ?? ''} onChange={(event) => answer(part.id, event.target.value)} placeholder={part.placeholder} className="input-field mt-2 h-11 py-0" />
                            </div>
                        ))}
                    </div>
                    {report.parts.some((part) => part.found) && (
                        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-1 border-t border-line pt-4 text-[0.9375rem]">
                            {report.parts.filter((part) => part.found).map((part) => <li key={part.id} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-accent" aria-hidden="true" /> {part.label} is clear</li>)}
                        </ul>
                    )}
                </div>
            )}

            {isReady && (report.vague.length > 0 || report.notes.length > 0) && (
                <div className="wup-sheet mt-4 p-5 md:p-6">
                    <h2 className="font-display text-xl font-bold">Words that could mean anything</h2>
                    <ul className="mt-3 space-y-2 text-[0.9375rem] leading-6">
                        {report.vague.map(({ word, hint }) => <li key={word}><span className="wup-mark font-bold">{word}</span> {hint}</li>)}
                        {report.notes.map((note) => <li key={note}>{note}</li>)}
                    </ul>
                </div>
            )}

            {isReady && (
                <div className="wup-sheet mt-4 p-5 md:p-6">
                    <h2 className="mb-3 font-display text-xl font-bold">Rather have an AI rewrite it?</h2>
                    <AskAi question={askAiToImprove(better)} localLabel="Rewrite with Chrome" />
                </div>
            )}
        </div>
    );
}
