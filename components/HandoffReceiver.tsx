'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { takeHandoff } from '@/lib/handoff';

const FIELDS = '[data-paste], textarea:not([readonly]):not([disabled]), input[type="text"]:not([readonly]), input[type="url"], input:not([type])';

/** Fills the tool's first field with what was pasted on the homepage. */
export default function HandoffReceiver() {
    const pathname = usePathname();

    useEffect(() => {
        const text = takeHandoff(pathname.split('/')[2] ?? '');
        if (text === null) return;

        // Some tools load a moment after the page, so keep looking for a few seconds.
        let tries = 0;
        const timer = setInterval(() => {
            const area = document.getElementById('tool-functional-area');
            const field = area?.querySelector<HTMLTextAreaElement | HTMLInputElement>('[data-paste]') ?? area?.querySelector<HTMLTextAreaElement | HTMLInputElement>(FIELDS);
            if (!field && ++tries < 50) return;
            clearInterval(timer);
            if (!field) return;
            // React only notices a change made through the element's own setter.
            const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
            Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(field, text);
            field.dispatchEvent(new Event('input', { bubbles: true }));
            field.focus({ preventScroll: true });
        }, 100);
        return () => clearInterval(timer);
    }, [pathname]);

    return null;
}
