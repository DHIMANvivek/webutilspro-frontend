'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Google {
    gtag?: (...args: unknown[]) => void;
    /** Google's own consent message, once it is switched on in AdSense. It then asks instead of us. */
    __tcfapi?: unknown;
    googlefc?: { showRevocationMessage?: () => void };
}
const google = () => window as unknown as Google;

const EUROPE = /^Europe\/|^Arctic\/|^Atlantic\/(?:Azores|Canary|Faroe|Faeroe|Madeira|Reykjavik)|^Asia\/(?:Nicosia|Famagusta)/;
const DENIED = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' };

/** Asks visitors in Europe once whether Google Analytics may use cookies. Links to #cookies open it again, anywhere. */
export default function CookieQuestion() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        let answered = false;
        try { answered = localStorage.getItem('cookies') !== null; } catch { answered = true; }
        const timer = setTimeout(() => {
            if (!answered && !google().__tcfapi && EUROPE.test(Intl.DateTimeFormat().resolvedOptions().timeZone)) setOpen(true);
        }, 2000);
        const onClick = (event: MouseEvent) => {
            if (!(event.target as Element).closest?.('a[href="#cookies"]')) return;
            event.preventDefault();
            const again = google().googlefc?.showRevocationMessage;
            if (again) again(); else setOpen(true);
        };
        document.addEventListener('click', onClick);
        return () => { clearTimeout(timer); document.removeEventListener('click', onClick); };
    }, []);

    const answer = (yes: boolean) => {
        setOpen(false);
        try { localStorage.setItem('cookies', yes ? 'yes' : 'no'); } catch { /* Asked again next time. */ }
        google().gtag?.('consent', 'update', yes ? { analytics_storage: 'granted' } : DENIED);
        if (yes) return;
        const host = window.location.hostname.replace(/^www\./, '');
        for (const name of document.cookie.split('; ').map((cookie) => cookie.split('=')[0]).filter((name) => /^_g(?:a|id|cl)/.test(name)))
            for (const domain of ['', `; domain=${host}`, `; domain=.${host}`]) document.cookie = `${name}=; path=/; max-age=0${domain}`;
    };

    if (!open) return null;
    return (
        <section aria-label="Cookies" className="fixed inset-x-3 bottom-3 z-40 rounded-lg border-l-8 border-rule bg-surface p-4 text-ink shadow-sheet ring-1 ring-line sm:left-auto sm:right-5 sm:bottom-5 sm:w-[25rem] sm:p-5">
            <p className="leading-7"><strong>May Google Analytics use cookies here?</strong> They tell us which pages people come back to. Everything works without them too.</p>
            <div className="mt-3 flex items-center gap-2.5">
                <button type="button" onClick={() => answer(false)} className="btn-secondary min-w-[5.5rem] justify-center">No</button>
                <button type="button" onClick={() => answer(true)} className="btn-secondary min-w-[5.5rem] justify-center">Yes</button>
                <Link href="/privacy" className="ml-auto text-sm text-muted underline underline-offset-4">Privacy policy</Link>
            </div>
        </section>
    );
}
