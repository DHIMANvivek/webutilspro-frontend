'use client';

import { useMemo, useState } from 'react';
import { OTLP, useInbox } from '@/hooks/useInbox';
import { arrangeSpans, kindName, sampleExport, Span } from '@/lib/spans';
import { Choice, CopyButton } from '@/components/bench/controls';
import InboxHead, { Pairs, timeOf } from '@/components/bench/Inbox';

interface Export {
    _id: string;
    signal: string;
    contentType?: string;
    decoded?: { summary: { spans: number; services: string[]; errors: number }; spans: Span[] } | null;
    raw?: Record<string, unknown> & { format?: string; byteLength?: number };
    headers: Record<string, string>;
    receivedAt: string;
}

const text = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value));
const pairs = (values: Record<string, unknown> = {}) => Object.entries(values).map(([name, value]) => [name, text(value)] as [string, string]);
const ms = (value: number | null) => (value === null ? '–' : `${value < 10 ? value.toFixed(2) : value.toFixed(value < 100 ? 1 : 0)} ms`);

const SETUPS = [
    ['node', 'Node.js', (address: string) => `npm install @opentelemetry/api @opentelemetry/auto-instrumentations-node

OTEL_EXPORTER_OTLP_TRACES_ENDPOINT="${address}/v1/traces" \\
OTEL_EXPORTER_OTLP_PROTOCOL="http/json" \\
OTEL_SERVICE_NAME="my-app" \\
node --require @opentelemetry/auto-instrumentations-node/register app.js`],
    ['collector', 'Collector', (address: string) => `# Works for every language: send to your Collector, and let it pass a copy on as JSON.
exporters:
  otlphttp/inspect:
    traces_endpoint: ${address}/v1/traces
    encoding: json

service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [otlphttp/inspect]`],
    ['curl', 'curl', (address: string) => `curl -X POST '${address}/v1/traces' \\
  -H 'Content-Type: application/json' \\
  -d '${JSON.stringify({ resourceSpans: [{ resource: { attributes: [{ key: 'service.name', value: { stringValue: 'curl' } }] }, scopeSpans: [{ spans: [{ traceId: '5b8efff798038103d269b633813fc60c', spanId: 'eee19b7ec3c1b174', name: 'hello', kind: 1, startTimeUnixNano: '1767225600000000000', endTimeUnixNano: '1767225600250000000' }] }] }] })}'`],
] as const;

export default function OtlpEndpointInspector() {
    const inbox = useInbox<Export>(OTLP);
    const [chosen, setChosen] = useState<string | null>(null);
    const [setup, setSetup] = useState<(typeof SETUPS)[number][0]>('node');
    const [sending, setSending] = useState(false);
    const open = inbox.items.find((item) => item._id === chosen) ?? inbox.items[0];
    const snippet = SETUPS.find(([id]) => id === setup)![2](inbox.address);

    const sendSample = async () => {
        setSending(true);
        try {
            await fetch(`${inbox.address}/v1/traces`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sampleExport()) });
            setChosen(null);
        } catch {
            // The list simply stays as it is. The dot above shows whether there is a connection.
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="space-y-4">
            <InboxHead
                address={inbox.address && `${inbox.address}/v1/traces`} label="Your traces endpoint" state={inbox.state} problem={inbox.problem} onCreate={inbox.create} start="Create an endpoint"
                about="You get a temporary OTLP/HTTP endpoint. Point an OpenTelemetry exporter at it, and every span it sends appears here on a timeline."
            >
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={sendSample} disabled={sending} className="btn-primary">{sending ? 'Sending…' : 'Send a sample trace'}</button>
                    <button type="button" onClick={inbox.create} className="btn-small">New endpoint</button>
                </div>
            </InboxHead>

            {inbox.address && (
                <>
                    <div className="wup-bench md:!grid-cols-[17rem_1fr]">
                        <div className="flex min-w-0 flex-col">
                            <div className="flex items-center justify-between pl-5 pr-2 pt-2">
                                <h2 className="font-display text-[1.0625rem] font-bold">{inbox.items.length} {inbox.items.length === 1 ? 'export' : 'exports'}</h2>
                                <button type="button" onClick={inbox.clear} disabled={!inbox.items.length} className="btn-small">Delete all</button>
                            </div>
                            <ul className="max-h-[16rem] overflow-y-auto px-2 pb-3 md:max-h-[40rem]">
                                {inbox.items.map((item) => (
                                    <li key={item._id}>
                                        <button type="button" onClick={() => setChosen(item._id)} aria-current={item === open ? 'true' : undefined} className={`flex w-full items-baseline justify-between gap-3 rounded-md px-3 py-2.5 text-left text-[0.9375rem] ${item === open ? 'bg-mat text-white' : 'hover:bg-accent-soft'}`}>
                                            <span className="min-w-0 truncate font-bold">{item.decoded?.summary.services[0] ?? item.signal}</span>
                                            <span className="shrink-0 font-mono text-sm">{timeOf(item.receivedAt)}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                            {!inbox.items.length && <p className="px-5 pb-6 pt-1 text-[0.9375rem] leading-6 text-muted">Nothing has arrived yet. Send a sample trace, or connect your app with the lines below.</p>}
                        </div>
                        <div className="min-w-0 p-5 md:p-6" aria-live="polite">{open ? <Details key={open._id} item={open} /> : <p className="text-[0.9375rem] leading-6 text-muted">The spans open here, in the order they ran.</p>}</div>
                    </div>
                    <div className="wup-sheet p-5 md:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="font-display text-[1.0625rem] font-bold">Connect your app</h2>
                            <CopyButton text={snippet} />
                        </div>
                        <div className="mt-2"><Choice label="Setup for" onSheet options={SETUPS.map(([id, name]) => [id, name] as const)} value={setup} onChange={setSetup} /></div>
                        <pre className="wup-code mt-3" tabIndex={0}>{snippet}</pre>
                    </div>
                </>
            )}
        </div>
    );
}

function Details({ item }: { item: Export }) {
    const spans = useMemo(() => item.decoded?.spans ?? [], [item]);
    const traces = useMemo(() => arrangeSpans(spans), [spans]);
    const [span, setSpan] = useState<Span | undefined>(traces[0]?.rows[0]?.span);

    if (!spans.length) {
        return (
            <>
                <p className="font-display text-2xl font-extrabold">{item.raw?.format === 'binary' ? 'Protobuf data' : `${item.signal[0].toUpperCase()}${item.signal.slice(1)}`}</p>
                <p className="mt-2 max-w-xl text-[0.9375rem] leading-6 text-muted">
                    {item.raw?.format === 'binary' ? `${item.raw.byteLength} bytes arrived, but in binary form, which can't be opened here. Set the exporter to JSON (http/json), or send it through a Collector with "encoding: json".` : 'Only traces are drawn on a timeline. This is the data as it was sent.'}
                </p>
                {item.raw?.format !== 'binary' && <pre className="mt-4 max-h-[26rem] overflow-auto whitespace-pre-wrap break-words rounded-md bg-rule-soft p-4 font-mono text-sm leading-6" tabIndex={0}>{JSON.stringify(item.raw, null, 2)}</pre>}
                <Pairs title="Headers" rows={pairs(item.headers)} />
            </>
        );
    }

    return (
        <>
            {traces.map((trace) => (
                <section key={trace.id} className="mb-7">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4"><h3 className="font-display text-xl font-extrabold">{trace.rows[0].span.name}</h3><p className="font-mono text-sm text-muted">{ms(trace.total)}, {trace.rows.length} {trace.rows.length === 1 ? 'span' : 'spans'}</p></div>
                    <ul className="mt-2 border-t border-line">
                        {trace.rows.map(({ span: row, depth, offset }, index) => {
                            const failed = row.status.code === 'ERROR';
                            const left = trace.total ? (offset / trace.total) * 100 : 0;
                            const width = trace.total ? ((row.durationMs ?? 0) / trace.total) * 100 : 100;
                            return (
                                <li key={index} className="border-b border-line">
                                    <button type="button" onClick={() => setSpan(row)} aria-current={row === span ? 'true' : undefined} className={`grid w-full items-center gap-x-4 gap-y-1 px-2 py-2 text-left sm:grid-cols-[minmax(0,14rem)_1fr_4.5rem] ${row === span ? 'bg-rule-soft' : 'hover:bg-accent-soft'}`}>
                                        <span className="truncate text-[0.9375rem] font-bold" style={{ paddingLeft: `${Math.min(depth, 6) * 0.9}rem` }}>{row.name}</span>
                                        <span className="relative block h-3 rounded-sm bg-ink/5"><span className={`absolute inset-y-0 rounded-sm ${failed ? 'bg-[#b42318]' : 'bg-accent'}`} style={{ left: `${Math.min(left, 99)}%`, width: `max(3px, ${Math.min(width, 100 - left)}%)` }} /></span>
                                        <span className="font-mono text-sm sm:text-right">{ms(row.durationMs)}{failed && <span className="ml-2 font-bold text-[#b42318] sm:ml-0 sm:block">error</span>}</span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}
            {span && (
                <section>
                    <h3 className="font-display text-xl font-extrabold">{span.name}</h3>
                    {span.status.code === 'ERROR' && <p className="mt-2 rounded-md bg-[#fdeceb] px-4 py-2.5 text-[0.9375rem] text-[#7a1f16]">This span ended with an error{span.status.message ? `: ${span.status.message}` : '.'}</p>}
                    <Pairs title="Attributes" rows={pairs(span.attributes)} />
                    {span.events.length > 0 && <Pairs title="Events" rows={span.events.map((event) => [event.name ?? 'event', text(event.attributes ?? {})])} />}
                    <Pairs title="Service" rows={pairs(span.resource)} />
                    <Pairs title="Ids" rows={[['kind', kindName(span.kind)], ['trace', span.traceId ?? ''], ['span', span.spanId ?? ''], ...(span.parentSpanId ? [['parent', span.parentSpanId] as [string, string]] : [])]} />
                </section>
            )}
            <Pairs title="Headers of this export" rows={pairs(item.headers).filter(([name]) => !/^(host|connection|x-real-ip|x-forwarded)/.test(name))} />
        </>
    );
}
