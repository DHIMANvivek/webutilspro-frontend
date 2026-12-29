export type QrKind = 'link' | 'text' | 'wifi' | 'contact' | 'email' | 'phone' | 'sms';

export const QR_KINDS: [QrKind, string][] = [['link', 'Link'], ['wifi', 'Wi-Fi'], ['contact', 'Contact'], ['text', 'Text'], ['email', 'Email'], ['phone', 'Phone'], ['sms', 'Text message']];

export interface QrField {
    id: string;
    label: string;
    placeholder?: string;
    long?: boolean;
    options?: [string, string][];
    type?: 'email' | 'tel' | 'url';
}

export const QR_FIELDS: Record<QrKind, QrField[]> = {
    link: [{ id: 'url', label: 'Web address', placeholder: 'https://example.com/menu', type: 'url' }],
    text: [{ id: 'text', label: 'Text', placeholder: 'Any text, up to about 2,000 characters', long: true }],
    wifi: [
        { id: 'ssid', label: 'Network name', placeholder: 'Cafe Guest' },
        { id: 'password', label: 'Password' },
        { id: 'security', label: 'Security', options: [['WPA', 'WPA, WPA2 or WPA3'], ['WEP', 'WEP (very old)'], ['nopass', 'No password']] },
        { id: 'hidden', label: 'Hidden network', options: [['', 'No'], ['true', 'Yes, the name isn\'t shown']] },
    ],
    contact: [
        { id: 'first', label: 'First name' }, { id: 'last', label: 'Last name' }, { id: 'phone', label: 'Phone', placeholder: '+44 20 7946 0958', type: 'tel' }, { id: 'email', label: 'Email', type: 'email' },
        { id: 'company', label: 'Company' }, { id: 'job', label: 'Job title' }, { id: 'site', label: 'Website', type: 'url' }, { id: 'address', label: 'Address' },
    ],
    email: [{ id: 'to', label: 'To', type: 'email', placeholder: 'help@example.com' }, { id: 'subject', label: 'Subject' }, { id: 'body', label: 'Message', long: true }],
    phone: [{ id: 'number', label: 'Phone number', type: 'tel', placeholder: '+44 20 7946 0958' }],
    sms: [{ id: 'number', label: 'Phone number', type: 'tel', placeholder: '+44 20 7946 0958' }, { id: 'message', label: 'Message', long: true }],
};

/** In Wi-Fi codes, these characters would end the name or the password early. */
const wifiSafe = (text: string) => text.replace(/([\\;,:"])/g, '\\$1');
const cardSafe = (text: string) => text.trim().replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
const dial = (text: string) => text.replace(/[^\d+*#]/g, '');

/** What gets written into the code. Empty while something important is missing. */
export function qrText(kind: QrKind, values: Record<string, string>): string {
    const get = (id: string) => values[id] ?? '';
    const query = (parts: [string, string][]) => { const list = parts.filter(([, value]) => value.trim()).map(([name, value]) => `${name}=${encodeURIComponent(value)}`); return list.length ? `?${list.join('&')}` : ''; };
    switch (kind) {
        case 'link': {
            const typed = get('url').trim();
            const url = !typed || /^[a-z][a-z\d+.-]*:/i.test(typed) ? typed : `https://${typed}`;
            // Some scanners guess the wrong alphabet for letters like ü. Written the way browsers send them, they always arrive.
            if (/^[\x21-\x7e]*$/.test(url)) return url;
            try { return new URL(url).href; } catch { return url; }
        }
        case 'text': return get('text');
        case 'wifi': {
            const security = get('security') || 'WPA';
            if (!get('ssid') || (security !== 'nopass' && !get('password'))) return '';
            return `WIFI:T:${security};S:${wifiSafe(get('ssid'))};${security === 'nopass' ? '' : `P:${wifiSafe(get('password'))};`}${get('hidden') ? 'H:true;' : ''};`;
        }
        case 'contact': {
            const name = `${get('first')} ${get('last')}`.trim();
            if (!name) return '';
            return [
                'BEGIN:VCARD', 'VERSION:3.0', `N:${cardSafe(get('last'))};${cardSafe(get('first'))};;;`, `FN:${cardSafe(name)}`,
                get('company') && `ORG:${cardSafe(get('company'))}`, get('job') && `TITLE:${cardSafe(get('job'))}`, get('phone') && `TEL;TYPE=CELL:${dial(get('phone'))}`,
                get('email') && `EMAIL:${get('email').trim()}`, get('site') && `URL:${get('site').trim()}`, get('address') && `ADR:;;${cardSafe(get('address'))};;;;`, 'END:VCARD',
            ].filter(Boolean).join('\n');
        }
        case 'email': return get('to').trim() && `mailto:${get('to').trim()}${query([['subject', get('subject')], ['body', get('body')]])}`;
        case 'phone': return dial(get('number')) && `tel:${dial(get('number'))}`;
        case 'sms': return dial(get('number')) && `SMSTO:${dial(get('number'))}:${get('message')}`;
    }
}

export type ScanResult = 'yes' | 'no';
export interface ScanReport { clean: ScanResult; far: ScanResult; damaged: ScanResult }

/** Empty squares around the code. */
export const QR_MARGIN = 4;

/** Reads the finished picture the way a phone does, also when it is small and blurry or stained. `stain` is the share of the code it covers, from 0 to 1. */
export async function testScan(code: HTMLCanvasElement, expected: string, cells: number, stain: number): Promise<ScanReport> {
    const { default: jsQR } = await import('jsqr');
    const read = (size: number, change?: (pen: CanvasRenderingContext2D) => void): ScanResult => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const pen = canvas.getContext('2d', { willReadFrequently: true })!;
        pen.fillStyle = '#fff';
        pen.fillRect(0, 0, size, size);
        change?.(pen);
        if (!change) pen.drawImage(code, 0, 0, size, size);
        const found = jsQR(pen.getImageData(0, 0, size, size).data, size, size, { inversionAttempts: 'dontInvert' });
        return found && new TextDecoder().decode(new Uint8Array(found.binaryData)) === expected ? 'yes' : 'no';
    };
    const size = Math.min(1200, cells * 8);
    return {
        clean: read(size),
        // Two and a half dots per square, stretched again: a small code seen by a phone camera from a distance.
        far: read(size, (pen) => {
            const small = document.createElement('canvas');
            small.width = small.height = Math.round(cells * 2.5);
            const inner = small.getContext('2d')!;
            inner.fillStyle = '#fff';
            inner.fillRect(0, 0, small.width, small.height);
            inner.imageSmoothingQuality = 'high';
            inner.drawImage(code, 0, 0, small.width, small.height);
            pen.drawImage(small, 0, 0, size, size);
        }),
        // A white stain at the right edge, just below the corner square. Further down lies a small square for orientation:
        // without it this reader gives up at every level, although others still read the code.
        damaged: read(size, (pen) => {
            const square = size / cells;
            const side = Math.sqrt(stain) * (cells - 2 * QR_MARGIN) * square;
            pen.drawImage(code, 0, 0, size, size);
            pen.fillStyle = '#fff';
            pen.fillRect((cells - QR_MARGIN) * square - side, (QR_MARGIN + 8) * square, side, side);
        }),
    };
}
