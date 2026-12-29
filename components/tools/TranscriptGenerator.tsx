'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { format, Format, MODELS, RATE, readSound, Segment, shortTime, SPOKEN, transcribe } from '@/lib/transcribe';
import { Choice, SelectField } from '@/components/bench/controls';
import DropZone from '@/components/bench/DropZone';
import { Problem, ResultPane } from '@/components/bench/panes';

interface SpeechResult { isFinal: boolean; 0: { transcript: string; confidence: number } }
interface Recogniser {
    lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; abort: () => void;
    onresult: (event: { resultIndex: number; results: ArrayLike<SpeechResult> }) => void; onend: () => void; onerror: (event: { error: string }) => void;
}
const recogniser = () => {
    const scope = globalThis as { SpeechRecognition?: new () => Recogniser; webkitSpeechRecognition?: new () => Recogniser };
    return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
};

const REFUSED = 'The microphone is blocked for this page. Click the icon beside the address, allow the microphone and try again.';

export default function TranscriptGenerator() {
    const [source, setSource] = useState<'file' | 'microphone'>('file');
    const [language, setLanguage] = useState('en-US');
    const [model, setModel] = useState<keyof typeof MODELS>('base');
    const [live, setLive] = useState(false);
    const [canLive, setCanLive] = useState(false);
    const [listening, setListening] = useState(false);
    const [seconds, setSeconds] = useState(0);
    const [name, setName] = useState('');
    const [progress, setProgress] = useState('');
    const [problem, setProblem] = useState('');
    const [segments, setSegments] = useState<Segment[]>([]);
    const [as, setAs] = useState<Format>('text');
    /** What the reader typed over the result. */
    const [edited, setEdited] = useState<string | null>(null);
    const [heard, setHeard] = useState('');
    const job = useRef<AbortController | null>(null);
    const stopMicrophone = useRef<() => void>(() => {});

    const made = useMemo(() => format(segments, as), [segments, as]);
    const text = edited ?? made;

    useEffect(() => {
        if (navigator.language) setLanguage(SPOKEN.find(([code]) => code === navigator.language)?.[0] ?? SPOKEN.find(([code]) => code.split('-')[0] === navigator.language.split('-')[0])?.[0] ?? 'en-US');
        setCanLive(Boolean(recogniser()));
        return () => { job.current?.abort(); stopMicrophone.current(); };
    }, []);

    useEffect(() => {
        if (!listening) return;
        const from = Date.now();
        setSeconds(0);
        const timer = setInterval(() => setSeconds((Date.now() - from) / 1000), 500);
        return () => clearInterval(timer);
    }, [listening]);

    const read = async (file: Blob, title: string) => {
        job.current?.abort();
        const control = new AbortController();
        job.current = control;
        setName(title);
        setProblem('');
        setSegments([]);
        setEdited(null);
        setProgress('Reading the sound…');
        try {
            const sound = await readSound(file).catch(() => { throw new Error('This browser can\'t read the sound in that file. MP3, M4A, WAV, MP4 and WebM usually work.'); });
            const total = sound.length / RATE;
            let begun = 0;
            setProgress('Loading the speech model…');
            await transcribe({
                sound, model, language: SPOKEN.find(([code]) => code === language)![1], signal: control.signal,
                onLoad: (part) => setProgress(part < 1 ? `Downloading the speech model, ${Math.round(part * 100)}% of ${MODELS[model].size} MB. Your browser keeps it for next time.` : `Listening to ${shortTime(total)} of sound…`),
                onPart: (parts, done) => {
                    begun ||= performance.now() - 1;
                    setSegments(parts);
                    setProgress(done >= total - 0.1 ? '' : `${shortTime(done)} of ${shortTime(total)} done…`);
                },
            }).then((parts) => { if (!parts.length) setProblem('No speech was found in this recording.'); });
            setProgress('');
        } catch (error) {
            if (control.signal.aborted) return;
            setProgress('');
            setProblem(error instanceof Error && error.message.startsWith('This browser') ? error.message : 'The speech model could not be loaded or ran out of memory. Check your connection, or try a shorter recording.');
        }
    };

    const cancel = () => { job.current?.abort(); setProgress(''); };

    const record = async () => {
        setProblem('');
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            const pieces: Blob[] = [];
            recorder.ondataavailable = ({ data }) => pieces.push(data);
            recorder.onstop = () => { stream.getTracks().forEach((track) => track.stop()); setListening(false); if (pieces.length) read(new Blob(pieces, { type: recorder.mimeType }), 'Recording'); };
            recorder.start();
            stopMicrophone.current = () => { if (recorder.state !== 'inactive') recorder.stop(); };
            setListening(true);
        } catch {
            setProblem(REFUSED);
        }
    };

    const listen = () => {
        const speech = new (recogniser()!)();
        let going = true;
        const from = performance.now();
        let started = 0;
        speech.lang = language;
        speech.continuous = true;
        speech.interimResults = true;
        speech.onresult = ({ resultIndex, results }) => {
            let soft = '';
            for (let index = resultIndex; index < results.length; index += 1) {
                const { 0: { transcript, confidence }, isFinal } = results[index];
                const now = (performance.now() - from) / 1000;
                started ||= now;
                // Chrome on Android marks unfinished words as final, with a confidence of zero.
                if (isFinal && !(confidence === 0 && /Android/.test(navigator.userAgent))) {
                    const start = started;
                    setSegments((all) => [...all, { start, end: now, text: transcript.trim() }].filter((segment) => segment.text));
                    started = 0;
                } else soft += transcript;
            }
            setHeard(soft);
        };
        // Browsers stop listening after a silence. Start again until the reader presses Stop.
        speech.onend = () => { if (going) { try { speech.start(); } catch { going = false; setListening(false); } } else { setListening(false); setHeard(''); } };
        speech.onerror = ({ error }) => {
            if (error === 'no-speech' || error === 'aborted') return;
            going = false;
            setProblem(error === 'not-allowed' || error === 'service-not-allowed' ? REFUSED : error === 'network' ? 'Your browser\'s speech service can\'t be reached. Choose "On this device" instead.' : 'Your browser\'s speech service stopped. Choose "On this device" instead.');
        };
        setProblem('');
        setSegments([]);
        setEdited(null);
        setName('Live transcript');
        speech.start();
        stopMicrophone.current = () => { going = false; speech.stop(); };
        setListening(true);
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                <Choice label="What to transcribe" options={[['file', 'A recording'], ['microphone', 'My voice']]} value={source} onChange={(value) => { stopMicrophone.current(); setSource(value); }} />
                <SelectField label="Language spoken" value={language} onChange={setLanguage} options={SPOKEN.map(([code, , title]) => [code, title] as const)} className="w-60" />
                {!(source === 'microphone' && live) && <SelectField label="Accuracy" value={model} onChange={(value) => setModel(value as keyof typeof MODELS)} options={[['base', 'Standard'], ['small', 'Higher, but slower']]} className="w-52" />}
            </div>

            {source === 'file' ? (
                <DropZone label="Choose an audio or video file" hint="or drop it here. MP3, M4A, WAV, MP4 and WebM work. The file stays on your device." accept="audio/*,video/*,.m4a,.ogg,.opus" onFiles={([file]) => file && read(file, file.name)} />
            ) : (
                <div className="flex flex-col items-center gap-4 rounded-lg border-2 border-dashed border-white/40 px-6 py-9 text-center">
                    {canLive && !listening && <Choice label="Where the words are recognised" options={[['device', 'On this device'], ['live', 'Live, by my browser\'s service']]} value={live ? 'live' : 'device'} onChange={(value) => setLive(value === 'live')} />}
                    <button type="button" onClick={listening ? () => stopMicrophone.current() : live ? listen : record} className="btn-rule !px-8 !py-4 !text-xl">
                        {listening ? <><Square className="h-5 w-5" aria-hidden="true" /> Stop</> : <><Mic className="h-6 w-6" aria-hidden="true" /> {live ? 'Start listening' : 'Record'}</>}
                    </button>
                    <p className="max-w-xl text-[0.9375rem] leading-6 text-mat-text" aria-live="polite">
                        {listening ? <span className="font-mono text-lg text-white">{shortTime(seconds)}</span> : live ? 'Words appear while you speak. For this your browser sends the sound to its maker, for example Google or Apple.' : 'Record first, then the text is made on your device. No sound is sent anywhere.'}
                    </p>
                </div>
            )}

            {(progress || problem || text || heard) && (
                <div className="wup-sheet">
                    {progress && <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"><p className="text-[0.9375rem]" aria-live="polite">{progress}</p><button type="button" onClick={cancel} className="btn-small">Stop</button></div>}
                    {problem && <div className="pt-5"><Problem>{problem}</Problem></div>}
                    {(text || heard) && (
                        <>
                            <div className="px-5 pt-3"><Choice label="Show as" onSheet options={[['text', 'Text'], ['times', 'With times'], ['srt', 'Subtitles (SRT)'], ['vtt', 'Subtitles (VTT)']]} value={as} onChange={(value) => { setAs(value); setEdited(null); }} /></div>
                            <div className="mt-3 border-t border-line">
                                <ResultPane label="Transcript" text={text} fileName={`${name.replace(/\.[^.]+$/, '') || 'transcript'}.${as === 'srt' || as === 'vtt' ? as : 'txt'}`}>
                                    <textarea value={text} onChange={(event) => setEdited(event.target.value)} aria-label="Transcript" className={`wup-field !min-h-[16rem] ${as === 'text' ? '!font-sans !text-[1.0625rem] !leading-8' : ''}`} />
                                    {heard && <p className="px-5 pb-4 text-[1.0625rem] italic text-[#5b5335]">{heard}</p>}
                                </ResultPane>
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
