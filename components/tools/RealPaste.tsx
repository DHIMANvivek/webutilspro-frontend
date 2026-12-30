'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, Smartphone } from 'lucide-react';
import { useRealPaste } from '@/hooks/useRealPaste';
import Code from '@/components/realpaste/Code';
import Desk, { Glow } from '@/components/realpaste/Desk';
import Finder from '@/components/realpaste/Finder';
import PhoneStage from '@/components/realpaste/PhoneStage';

/** Two rising notes. In the face to face mode nobody can see the screens. */
function chime(audio: AudioContext) {
    [[660, 0], [990, 0.13]].forEach(([pitch, delay]) => {
        const start = audio.currentTime + delay;
        const tone = audio.createOscillator();
        const volume = audio.createGain();
        tone.type = 'triangle';
        tone.frequency.value = pitch;
        volume.gain.setValueAtTime(0.0001, start);
        volume.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
        volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
        tone.connect(volume).connect(audio.destination);
        tone.start(start);
        tone.stop(start + 0.55);
    });
}

export default function RealPaste() {
    const real = useRealPaste();
    const { line, secret, device, join } = real;
    const [finder, setFinder] = useState<'face' | 'scan' | null>(null);
    const [glow, setGlow] = useState(0);
    const audio = useRef<AudioContext | null>(null);
    const phone = device?.kind === 'phone';
    const open = line.state === 'open';

    useEffect(() => {
        if (!open) return;
        setFinder(null);
        setGlow((count) => count + 1);
        if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([40, 60, 80]);
        if (audio.current) chime(audio.current);
    }, [open]);
    useEffect(() => {
        if (!glow) return;
        const timer = setTimeout(() => setGlow(0), 2200);
        return () => clearTimeout(timer);
    }, [glow]);

    const start = (mode: 'face' | 'scan') => {
        // A sound is only allowed after a tap, so it is prepared here.
        try { audio.current ??= new AudioContext(); audio.current.resume(); } catch { /* Then it stays silent. */ }
        setFinder(mode);
    };

    if (!device) return <p className="py-10 text-mat-text">Setting up…</p>;
    const meeting = line.role === 'guest' || line.state !== 'waiting';

    return (
        <>
            {glow > 0 && <Glow key={glow} from={phone ? 'above' : 'below'} />}
            {!phone ? <Desk {...real} /> : (
                <>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <section className="wup-sheet flex flex-col p-5">
                            <h2 className="font-display text-2xl font-extrabold">With another phone</h2>
                            <p className="mt-2 flex-1 leading-7 text-muted">Open webutilspro.com/realpaste on both phones, press this button on both, and hold the screens towards each other.</p>
                            <button type="button" onClick={() => start('face')} className="btn-primary mt-4 !min-h-14 text-lg"><Smartphone className="h-5 w-5" aria-hidden="true" /> Face to face</button>
                        </section>
                        <section className="wup-sheet flex flex-col p-5">
                            <h2 className="font-display text-2xl font-extrabold">With a computer</h2>
                            <p className="mt-2 flex-1 leading-7 text-muted">Open webutilspro.com/realpaste there. It shows a code.</p>
                            <button type="button" onClick={() => start('scan')} className="btn-primary mt-4 !min-h-14 text-lg"><Camera className="h-5 w-5" aria-hidden="true" /> Scan the code</button>
                        </section>
                    </div>
                    <details className="mt-4 rounded-lg bg-mat-deep px-5 py-3">
                        <summary className="min-h-8 cursor-pointer font-bold leading-8">Or let the other device scan this phone</summary>
                        <div className="pb-3 pt-4 text-center">{secret && <Code secret={secret} />}</div>
                    </details>
                    {meeting && !finder && <PhoneStage {...real} onScan={() => { real.restart(); start('scan'); }} />}
                </>
            )}
            {finder && <Finder mode={finder} secret={secret} onFound={join} onClose={() => setFinder(null)} />}
        </>
    );
}
