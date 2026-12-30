'use client';

import { useEffect, useRef, useState } from 'react';

/** Shows the camera in a <video>. `problem` says in plain words why there is no picture. */
export function useCamera(side: 'environment' | 'user', on: boolean) {
    const video = useRef<HTMLVideoElement>(null);
    const [live, setLive] = useState(false);
    const [problem, setProblem] = useState('');

    useEffect(() => {
        if (!on) return;
        let stream: MediaStream | null = null;
        let stop = false;
        const start = async () => {
            if (stream?.getVideoTracks().some((track) => track.readyState === 'live')) return;
            try {
                if (!navigator.mediaDevices?.getUserMedia) throw new Error('none');
                const size = side === 'user' ? { width: { ideal: 1280 }, height: { ideal: 720 } } : { width: { ideal: 2560 }, height: { ideal: 1920 } };
                const next = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: side, ...size } });
                if (stop) { next.getTracks().forEach((track) => track.stop()); return; }
                stream = next;
                if (video.current) { video.current.srcObject = next; await video.current.play().catch(() => undefined); }
                setProblem('');
                setLive(true);
            } catch (error) {
                if (stop) return;
                const name = (error as Error).name;
                setLive(false);
                setProblem(name === 'NotAllowedError' ? 'This page may not use the camera. Allow it in the settings of your browser, then reload.' : 'No camera found here.');
            }
        };
        start();
        // A phone switches the camera off while its screen is dark.
        const wake = () => { if (document.visibilityState === 'visible') start(); };
        document.addEventListener('visibilitychange', wake);
        return () => {
            stop = true;
            document.removeEventListener('visibilitychange', wake);
            stream?.getTracks().forEach((track) => track.stop());
            setLive(false);
        };
    }, [side, on]);

    /** What is visible in the frame right now, as a photo. */
    const snap = async () => {
        const source = video.current;
        if (!source?.videoWidth) return null;
        const frame = source.clientWidth / source.clientHeight;
        const real = source.videoWidth / source.videoHeight;
        const width = real > frame ? source.videoHeight * frame : source.videoWidth;
        const height = real > frame ? source.videoHeight : source.videoWidth / frame;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width);
        canvas.height = Math.round(height);
        canvas.getContext('2d')!.drawImage(source, (source.videoWidth - width) / 2, (source.videoHeight - height) / 2, width, height, 0, 0, canvas.width, canvas.height);
        return new Promise<Blob | null>((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.92); });
    };

    return { video, live, problem, snap };
}
