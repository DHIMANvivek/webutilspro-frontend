'use client';

import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';

export interface Chapter {
    /** Second at which the part begins. */
    at: number;
    name: string;
    text?: string;
}

interface FilmPlayerProps {
    id: string;
    title: string;
    /** The film is spoken, and its words are in public/videos/<id>.vtt. */
    sound?: boolean;
    /** Buttons beside the film that jump to a part of it. */
    chapters?: Chapter[];
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** A film behind its title picture and one large button. The browser's own controls take over once it plays, or when scripts are off. */
export default function FilmPlayer({ id, title, sound = false, chapters }: FilmPlayerProps) {
    const video = useRef<HTMLVideoElement>(null);
    const [waiting, setWaiting] = useState(false);
    const [now, setNow] = useState(-1);
    useEffect(() => setWaiting(true), []);

    const play = (from?: number) => {
        const film = video.current;
        setWaiting(false);
        if (!film) return;
        if (from !== undefined) film.currentTime = from;
        film.focus({ preventScroll: from !== undefined });
        // If it can't start, the controls are there to try again.
        film.play().catch(() => undefined);
    };

    const film = (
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
                aria-label={sound ? `Film: ${title}` : `Film without sound: ${title}`}
                onPlay={() => setWaiting(false)}
                onTimeUpdate={chapters && ((event) => setNow(event.currentTarget.currentTime))}
                className="block h-auto w-full rounded-lg bg-mat object-cover"
            >
                {/* The words are also in the picture, so the browser doesn't show them a second time by itself. */}
                {sound && <track kind="captions" src={`/videos/${id}.vtt`} srcLang="en" label="English" />}
            </video>
            {waiting && (
                <button type="button" onClick={() => play()} aria-label={`Play the film: ${title}`} className="group absolute inset-0 rounded-lg">
                    <span className="absolute bottom-[3%] right-[3%] flex h-11 w-11 items-center justify-center rounded-full bg-white text-mat shadow-lg transition-transform group-hover:scale-110 sm:bottom-[6%] sm:right-[4%] sm:h-[4.5rem] sm:w-[4.5rem]">
                        <Play className="ml-[8%] h-1/2 w-1/2 fill-current" aria-hidden="true" />
                    </span>
                </button>
            )}
        </div>
    );
    if (!chapters) return film;

    const current = chapters.reduce((found, chapter, index) => (now >= chapter.at - 0.1 ? index : found), -1);
    return (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            {film}
            <ol className="divide-y divide-line border-y border-line">
                {chapters.map((chapter, index) => (
                    <li key={chapter.at}>
                        <button
                            type="button"
                            onClick={() => play(chapter.at)}
                            aria-current={index === current || undefined}
                            className={`flex w-full gap-3.5 px-2 py-2 text-left transition-colors hover:bg-rule-soft ${index === current ? 'bg-rule-soft' : ''}`}
                        >
                            <span className="w-9 shrink-0 font-bold tabular-nums leading-6 text-accent-strong">{clock(chapter.at)}</span>
                            <span className="leading-6">
                                <span className="block font-bold">{chapter.name}</span>
                                {chapter.text && <span className="block text-[0.9375rem] leading-5 text-muted">{chapter.text}</span>}
                            </span>
                        </button>
                    </li>
                ))}
            </ol>
        </div>
    );
}
