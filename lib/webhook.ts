import { base64ToBytes, bytesToBase64 } from './base64';
import { formatJson } from './json-format';

/** The body as it was sent, laid out for reading when it is JSON, or as pairs when it is a form. */
export function readBody(raw: string, contentType = ''): { readable: string; fields: [string, string][] } {
    if (/^\s*[{[]/.test(raw)) {
        try {
            JSON.parse(raw);
            return { readable: formatJson(raw, '  '), fields: [] };
        } catch { /* Broken JSON is shown as it is. */ }
    }
    return { readable: raw, fields: /^application\/x-www-form-urlencoded/i.test(contentType) ? [...new URLSearchParams(raw)] : [] };
}

export interface Signature {
    service: string;
    header: string;
    /** What the service signs. Some put a time or an id in front of the body. */
    signed: string;
    /** Usually one. While a secret is being changed, a request can carry two. */
    given: string[];
    as: 'hex' | 'base64';
    /** The secret is Base64 with "whsec_" in front, and the bytes behind it are the key. */
    encodedKey?: boolean;
}

/** Finds the signature of a request, for services that use HMAC with SHA-256. */
export function signatureOf(headers: Record<string, string>, raw: string): Signature | null {
    const plain = (service: string, header: string, as: Signature['as']): Signature | null => (headers[header] ? { service, header, signed: raw, given: [headers[header].trim()], as } : null);

    const stripe = headers['stripe-signature'];
    if (stripe) {
        const parts = stripe.split(',').map((part) => part.trim().split('='));
        const time = parts.find(([name]) => name === 't')?.[1];
        return { service: 'Stripe', header: 'Stripe-Signature', signed: `${time}.${raw}`, given: parts.filter(([name]) => name === 'v1').map(([, value]) => value), as: 'hex' };
    }
    const hub = headers['x-hub-signature-256'];
    if (hub) return { service: headers['x-github-event'] ? 'GitHub' : 'the sender', header: 'X-Hub-Signature-256', signed: raw, given: [hub.replace(/^sha256=/, '')], as: 'hex' };
    const slack = headers['x-slack-signature'];
    if (slack) return { service: 'Slack', header: 'X-Slack-Signature', signed: `v0:${headers['x-slack-request-timestamp']}:${raw}`, given: [slack.replace(/^v0=/, '')], as: 'hex' };
    // The "Standard Webhooks" format, sent by many services through Svix.
    for (const start of ['webhook', 'svix']) {
        const standard = headers[`${start}-signature`];
        if (standard) return { service: 'the sender', header: `${start}-signature`, signed: `${headers[`${start}-id`]}.${headers[`${start}-timestamp`]}.${raw}`, given: standard.split(' ').filter((part) => part.startsWith('v1,')).map((part) => part.slice(3)), as: 'base64', encodedKey: true };
    }
    return plain('Shopify', 'x-shopify-hmac-sha256', 'base64') ?? plain('WooCommerce', 'x-wc-webhook-signature', 'base64') ?? plain('Razorpay', 'x-razorpay-signature', 'hex') ?? plain('Linear', 'linear-signature', 'hex');
}

export async function fitsSecret({ signed, given, as, encodedKey }: Signature, secret: string): Promise<boolean> {
    let key: Uint8Array<ArrayBuffer>;
    try {
        key = encodedKey ? base64ToBytes(secret.trim().replace(/^whsec_/, '')) : new TextEncoder().encode(secret.trim());
    } catch {
        return false;
    }
    if (!key.length) return false;
    const imported = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', imported, new TextEncoder().encode(signed)));
    const right = as === 'hex' ? [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('') : bytesToBase64(bytes);
    return given.some((value) => (as === 'hex' ? value.toLowerCase() : value) === right);
}
