'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download as DownloadIcon, Play } from 'lucide-react';
import type { Download } from '@/lib/aviator';

export interface SystemDownload { name: string; needs: string; file?: Download }
type SystemId = 'mac' | 'windows' | 'linux';

interface AviatorActionsProps {
    version?: string;
    systems: Record<SystemId, SystemDownload>;
    guide: string;
    /** How long the film is, such as 1:28. */
    length: string;
}

/** The visitor's system, or null on phones and tablets, where Aviator doesn't run. */
function findSystem(): SystemId | null {
    const agent = navigator.userAgent;
    if (/Android|iPhone|iPad|CrOS/.test(agent)) return null;
    // An iPad calls itself a Mac, but no Mac has a touch screen.
    if (/Macintosh/.test(agent)) return navigator.maxTouchPoints > 1 ? null : 'mac';
    if (/Windows/.test(agent)) return 'windows';
    return /Linux/.test(agent) ? 'linux' : null;
}

const quiet = 'font-bold underline decoration-white/40 underline-offset-4 hover:decoration-white';

/** What to do next, at the top of the Aviator page: download the right file, or watch the film. */
export default function AviatorActions({ version, systems, guide, length }: AviatorActionsProps) {
    const [id, setId] = useState<SystemId | null>(null);
    useEffect(() => setId(findSystem()), []);

    const system = id && systems[id].file ? systems[id] : null;
    const watch = () => {
        // The link scrolls there. If the film can't start, its own button is right in front of the visitor.
        document.querySelector<HTMLVideoElement>('#film video')?.play().catch(() => undefined);
    };

    return (
        <>
            <p className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-3.5">
                <a href={system?.file?.url ?? '#download'} className="btn-rule"><DownloadIcon className="h-4 w-4" aria-hidden="true" /> Download{system && ` for ${system.name}`}</a>
                <a href="#film" onClick={watch} className="btn-secondary"><Play className="h-4 w-4" aria-hidden="true" /> Watch the film ({length})</a>
                <Link href={guide} className={`${quiet} py-2 sm:ml-2`}>How to use it</Link>
            </p>
            <p className="mt-4 max-w-3xl text-[0.9375rem] leading-6 text-mat-text">
                {version && `Version ${version}. `}
                {system
                    ? <>Needs {system.needs}{system.file?.megabytes && ` (${system.file.megabytes} MB)`}. <a href="#download" className={`${quiet} inline-block`}>First start and other systems</a></>
                    : 'For Mac, Windows and Linux.'}
            </p>
        </>
    );
}
