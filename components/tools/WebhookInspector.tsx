'use client';

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useInbox, WEBHOOKS } from '@/hooks/useInbox';
import { byteLength, formatBytes } from '@/lib/browser';
import { fitsSecret, readBody, signatureOf, type Signature } from '@/lib/webhook';
import { Choice, CopyButton, TextField } from '@/components/bench/controls';
import InboxHead, { dayOf, Pairs, timeOf } from '@/components/bench/Inbox';

interface WebhookRequest {
    _id: string;
    method: string;
    headers: Record<string, string>;
    /** Exactly the text that was sent. Older requests only have `body`. */
    raw?: string;
    body?: unknown;
    query?: Record<string, unknown>;
    ip?: string;
    receivedAt: string;
}

/** Added on the way by the web server here, not by the sender. */
const ADDED = new Set(['host', 'connection', 'x-real-ip', 'x-forwarded-for', 'x-forwarded-proto', 'x-forwarded-host']);
const isEmpty = (value: unknown) => value === undefined || value === null || value === '' || (typeof value === 'object' && !Object.keys(value as object).length);
const asText = (value: unknown) => (isEmpty(value) ? '' : typeof value === 'string' ? value : JSON.stringify(value, null, 2));
const rawOf = (request: WebhookRequest) => request.raw ?? asText(request.body);

/** Header names that say which service is calling. */
const SENDERS: [string, string][] = [['stripe-signature', 'Stripe'], ['x-github-event', 'GitHub'], ['x-gitlab-event', 'GitLab'], ['x-shopify-topic', 'Shopify'], ['x-slack-signature', 'Slack'], ['x-twilio-signature', 'Twilio'], ['paypal-transmission-id', 'PayPal'], ['x-razorpay-signature', 'Razorpay'], ['linear-event', 'Linear'], ['x-wc-webhook-topic', 'WooCommerce']];
const senderOf = (headers: Record<string, string>) => SENDERS.find(([name]) => headers?.[name])?.[1];

/** Behind a proxy the server only knows its own address, and that says nothing about the sender. */
const senderIp = (ip?: string) => { const plain = ip?.replace(/^::ffff:/, ''); return plain && !/^127\.|^::1$/.test(plain) ? plain : undefined; };

export default function WebhookInspector() {
    const inbox = useInbox<WebhookRequest>(WEBHOOKS);
    const [chosen, setChosen] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const [sending, setSending] = useState(false);

    const shown = useMemo(() => (query.trim() ? inbox.items.filter((item) => [item.method, rawOf(item), JSON.stringify([item.headers, item.query])].join('\n').toLowerCase().includes(query.trim().toLowerCase())) : inbox.items), [inbox.items, query]);
    // The newest one opens by itself until a request is picked.
    const open = shown.find((item) => item._id === chosen) ?? shown[0];

    const sendTest = async () => {
        setSending(true);
        try {
            await fetch(`${inbox.address}?source=test`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event: 'order.paid', order: { id: 1042, total: 24.5, currency: 'EUR' }, sentAt: new Date().toISOString() }) });
            setChosen(null);
        } catch {
            // The list simply stays as it is. The dot above shows whether there is a connection.
        } finally {
            setSending(false);
        }
    };
    const curl = `curl -X POST '${inbox.address}' \\\n  -H 'Content-Type: application/json' \\\n  -d '{"event":"order.paid","id":1042}'`;

    return (
        <div className="space-y-4">
            <InboxHead
                address={inbox.address} label="Your address" state={inbox.state} problem={inbox.problem} onCreate={inbox.create} start="Create an address"
                about="You get an address that only you know. Everything sent to it shows up here at once, with all its headers and its body."
            >
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={sendTest} disabled={sending} className="btn-primary">{sending ? 'Sending…' : 'Send a test request'}</button>
                    <CopyButton text={curl} label="Copy a curl command" className="btn-secondary" />
                    <button type="button" onClick={inbox.create} className="btn-small">New address</button>
                </div>
            </InboxHead>

            {inbox.address && (
                <div className="wup-bench md:!grid-cols-[19rem_1fr]">
                    <div className="flex min-w-0 flex-col">
                        <div className="flex items-center justify-between pl-5 pr-2 pt-2">
                            <h2 className="font-display text-[1.0625rem] font-bold">{inbox.items.length} {inbox.items.length === 1 ? 'request' : 'requests'}</h2>
                            <button type="button" onClick={inbox.clear} disabled={!inbox.items.length} className="btn-small">Delete all</button>
                        </div>
                        {inbox.items.length > 3 && <div className="px-4 pb-2"><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search in all of them" aria-label="Search requests" className="input-field h-11 py-0" /></div>}
                        <ul className="max-h-[18rem] overflow-y-auto px-2 pb-3 md:max-h-[36rem]">
                            {shown.map((item) => (
                                <li key={item._id}>
                                    <button type="button" onClick={() => setChosen(item._id)} aria-current={item === open ? 'true' : undefined} className={`flex w-full items-baseline gap-3 rounded-md px-3 py-2.5 text-left ${item === open ? 'bg-mat text-white' : 'hover:bg-accent-soft'}`}>
                                        <span className="w-14 shrink-0 font-mono text-sm font-bold">{item.method}</span>
                                        <span className="min-w-0 flex-1 truncate text-[0.9375rem]">{senderOf(item.headers) ?? item.headers?.['user-agent']?.split(/[\s/]/)[0] ?? senderIp(item.ip)}</span>
                                        <span className="shrink-0 font-mono text-sm">{timeOf(item.receivedAt)}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                        {!shown.length && <p className="px-5 pb-6 pt-1 text-[0.9375rem] leading-6 text-muted">{query ? 'Nothing contains that.' : 'Nothing has arrived yet. Send a test request, or paste the address into the app that sends webhooks.'}</p>}
                    </div>
                    <div className="min-w-0 p-5 md:p-6" aria-live="polite">{open ? <Details request={open} /> : <p className="text-[0.9375rem] leading-6 text-muted">The request opens here, with its headers and body.</p>}</div>
                </div>
            )}
        </div>
    );
}

function Details({ request }: { request: WebhookRequest }) {
    const [view, setView] = useState<'read' | 'raw'>('read');
    const raw = rawOf(request);
    const { readable, fields } = readBody(raw, request.headers?.['content-type']);
    const body = view === 'raw' ? raw : readable;
    // The server turns bytes that aren't text into this sign.
    const broken = raw.includes('\uFFFD');
    const headers = Object.entries(request.headers ?? {}).filter(([name]) => !ADDED.has(name)).sort(([a], [b]) => a.localeCompare(b));
    const query = Object.entries(request.query ?? {});
    const sender = senderOf(request.headers);
    const signature = request.raw === undefined || broken ? null : signatureOf(request.headers, request.raw);

    return (
        <>
            <p className="font-display text-2xl font-extrabold leading-tight">{request.method}{sender ? ` from ${sender}` : ''}</p>
            <p className="mt-1 text-[0.9375rem] text-muted">{dayOf(request.receivedAt)}, {timeOf(request.receivedAt)}{senderIp(request.ip) && `, from ${senderIp(request.ip)}`}</p>
            <div className="mt-4 rounded-md bg-rule-soft p-4 pt-2">
                <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
                    <h3 className="font-bold">Body{raw && <span className="font-normal text-[#5b5335]">, {formatBytes(broken ? Number(request.headers['content-length']) || byteLength(raw) : byteLength(raw))}</span>}</h3>
                    {raw && (
                        <div className="flex items-center gap-1">
                            {readable !== raw && <Choice label="How to show the body" options={[['read', 'Readable'], ['raw', 'As sent']]} value={view} onChange={setView} onSheet />}
                            <CopyButton text={body} />
                        </div>
                    )}
                </div>
                {raw ? <pre className="mt-1 max-h-[26rem] overflow-auto whitespace-pre-wrap break-words font-mono text-sm leading-6" tabIndex={0}>{body}</pre> : <p className="pb-1 text-[0.9375rem] text-[#5b5335]">This request had no body.</p>}
                {broken && <p className="mt-2 text-sm leading-5 text-[#5b5335]">Parts of this body aren&apos;t text, for example because it contains a file. They are shown as {'\uFFFD'}.</p>}
            </div>
            {signature && <SignatureCheck key={request._id} signature={signature} />}
            <Pairs title="Form fields" rows={fields} />
            {query.length > 0 && <Pairs title="Address parameters" rows={query.map(([name, value]) => [name, asText(value) || String(value)])} />}
            <Pairs title="Headers" rows={headers} />
        </>
    );
}

function SignatureCheck({ signature }: { signature: Signature }) {
    const [secret, setSecret] = useState('');
    const [fits, setFits] = useState<boolean | null>(null);

    useEffect(() => {
        let stop = false;
        setFits(null);
        if (secret.trim()) fitsSecret(signature, secret).then((result) => !stop && setFits(result));
        return () => { stop = true; };
        // The signature belongs to one request and never changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [secret]);

    return (
        <div className="mt-5">
            <h3 className="font-bold">Is the signature right?</h3>
            <p className="mt-1 text-[0.9375rem] leading-6 text-muted">This request is signed in the header <code className="break-all font-mono text-sm">{signature.header}</code>. Enter the signing secret from {signature.service}, and your browser checks it. The secret isn&apos;t sent anywhere.</p>
            <TextField label="Signing secret" onSheet mono autoComplete="off" value={secret} onChange={setSecret} className="mt-2 max-w-md" />
            <div aria-live="polite">
                {fits === true && <p className="mt-3 flex gap-2 font-bold text-accent-strong"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> It fits. This is the right secret, and the body arrived unchanged.</p>}
                {fits === false && <p className="mt-3 flex gap-2 text-[#7a1f16]"><XCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> <span><strong>It doesn&apos;t fit.</strong> Check that the secret belongs to this address, and to the same mode, test or live.</span></p>}
            </div>
        </div>
    );
}
