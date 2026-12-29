'use client';

import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';

/** A film behind its title picture and one large button. The browser's own controls take over once it plays, or when scripts are off. */
export default function FilmPlayer({ id, title }: { id: string; title: string }) {
    const video = useRef<HTMLVideoElement>(null);
    const [waiting, setWaiting] = useState(false);
    useEffect(() => setWaiting(true), []);

    const play = () => {
        setWaiting(false);
        video.current?.focus();
        // If it can't start, the controls are there to try again.
        video.current?.play().catch(() => undefined);
    };

    return (
        <div className="relative">
            <video
                ref={video}
                controls={!waiting}
                playsInline
                preload="none"
                width={1920}
                height={1080}
                src={`/videos/${id}.mp4`}
                poster={`/videos/${id}.webp`}
                aria-label={`Film without sound: ${title}`}
                className="block h-auto w-full rounded-lg bg-mat object-cover"
            />
            {waiting && (
                <button type="button" onClick={play} aria-label={`Play the film: ${title}`} className="group absolute inset-0 rounded-lg">
                    <span className="absolute bottom-[3%] right-[3%] flex h-11 w-11 items-center justify-center rounded-full bg-white text-mat shadow-lg transition-transform group-hover:scale-110 sm:bottom-[6%] sm:right-[4%] sm:h-[4.5rem] sm:w-[4.5rem]">
                        <Play className="ml-[8%] h-1/2 w-1/2 fill-current" aria-hidden="true" />
                    </span>
                </button>
            )}
        </div>
    );
}
