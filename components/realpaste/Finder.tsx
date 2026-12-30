'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { readSecret } from '@/lib/realpaste/secret';
import Code from './Code';
import { useCamera } from './useCamera';

/**
 * Looks for the code of another device.
 * face: two phones hold their screens towards each other. Each shows its code, and each selfie camera reads the other one.
 * scan: the camera on the back reads the code on a computer.
 */
export default function Finder({ mode, secret, onFound, onClose }: { mode: 'face' | 'scan'; secret: string; onFound: (secret: string) => void; onClose: () => void }) {
    const { video, live, problem } = useCamera(mode === 'face' ? 'user' : 'environment', true);
    const found = useRef(onFound);
    found.current = onFound;

    useEffect(() => {
        if (!live) return;
        let stop = false;
        let timer: ReturnType<typeof setTimeout>;
        const canvas = document.createElement('canvas');
        const pen = canvas.getContext('2d', { willReadFrequently: true })!;
        import('jsqr').then(({ default: read }) => {
            const look = () => {
                if (stop) return;
                const source = video.current;
                if (source?.videoWidth) {
                    const scale = Math.min(1, 1100 / Math.max(source.videoWidth, source.videoHeight));
                    canvas.width = Math.round(source.videoWidth * scale);
                    canvas.height = Math.round(source.videoHeight * scale);
                    pen.drawImage(source, 0, 0, canvas.width, canvas.height);
                    const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
                    const code = read(data, canvas.width, canvas.height, { inversionAttempts: 'dontInvert' });
                    const other = code && readSecret(code.data);
                    if (other && other !== secret) found.current(other);
                }
                timer = setTimeout(look, 90);
            };
            look();
        });
        return () => { stop = true; clearTimeout(timer); };
    }, [live, secret, video]);

    return createPortal(
        <div role="dialog" aria-modal="true" aria-label={mode === 'face' ? 'Face to face' : 'Scan the code'} className="fixed inset-0 z-[60] flex h-[100dvh] flex-col items-center overflow-y-auto bg-white px-5 pb-6 pt-4 text-ink">
            {mode === 'face' ? (
                <>
                    <div className="w-full max-w-[21rem]"><Code secret={secret} size={420} /></div>
                    <div className="mt-4 flex w-full max-w-[21rem] items-center gap-4">
                        <video ref={video} muted playsInline aria-hidden="true" className="h-24 w-24 shrink-0 -scale-x-100 rounded-full border-4 border-rule bg-mat object-cover" />
                        <p className="leading-6"><strong className="font-display text-xl">Now hold them face to face.</strong> Screen to screen, about a hand apart.</p>
                    </div>
                    <p className="mt-3 max-w-[21rem] text-[0.9375rem] leading-6 text-muted">{problem || 'You hear a sound when they have found each other. The other phone needs this page too.'}</p>
                </>
            ) : (
                <>
                    <p className="font-display text-2xl font-extrabold">Point at the code</p>
                    <video ref={video} muted playsInline aria-hidden="true" className="mt-4 min-h-0 w-full max-w-md flex-1 rounded-lg border-4 border-rule bg-mat object-cover" />
                    <p className="mt-3 max-w-md text-center leading-6 text-muted">{problem || 'It is on the screen of the other device, at webutilspro.com/realpaste.'}</p>
                </>
            )}
            <button type="button" onClick={onClose} className="btn-secondary mt-5"><X className="h-4 w-4" aria-hidden="true" /> Close</button>
        </div>,
        document.body,
    );
}
