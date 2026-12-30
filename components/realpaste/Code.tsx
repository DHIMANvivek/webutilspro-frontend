'use client';

import { QRCodeSVG } from 'qrcode.react';
import css from './realpaste.module.css';

/** The code that the other device scans. The secret stands behind the #, a part of the address that browsers never send to a server. */
export default function Code({ secret, size = 232, taped = false }: { secret: string; size?: number; taped?: boolean }) {
    return (
        <div className={`relative inline-block rounded-md bg-white p-4 shadow-sheet ${taped ? `${css.tape} -rotate-1` : ''}`} data-code={secret}>
            <QRCodeSVG value={`${window.location.origin}/tools/realpaste#${secret}`} size={size} level="L" marginSize={1} fgColor="#0b3f37" title="Code to connect a phone" className="h-auto max-w-full" />
        </div>
    );
}
