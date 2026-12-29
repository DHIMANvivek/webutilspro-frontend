// Lines up OpenTelemetry spans as a tree with their place on a timeline.

export interface Span {
    traceId?: string;
    spanId?: string;
    parentSpanId?: string | null;
    name: string;
    kind: string | number;
    startTimeUnixNano?: string | number;
    durationMs: number | null;
    status: { code: string; message?: string };
    attributes: Record<string, unknown>;
    events: { name?: string; timeUnixNano?: string | number; attributes?: Record<string, unknown> }[];
    links: unknown[];
    resource: Record<string, unknown>;
    scope?: { name?: string; version?: string };
}

export interface Trace {
    id: string;
    /** From the first start to the last end, in milliseconds. */
    total: number;
    rows: { span: Span; depth: number; offset: number }[];
}

const KINDS = ['unspecified', 'internal', 'server', 'client', 'producer', 'consumer'];
export const kindName = (kind: unknown) => (typeof kind === 'number' ? KINDS[kind] : String(kind ?? '').replace('SPAN_KIND_', '').toLowerCase()) || 'unspecified';

/** Nanosecond times have 19 digits, more than a normal number can hold. */
const nanos = (value: unknown) => { try { return BigInt(value as string); } catch { return 0n; } };

export function arrangeSpans(spans: Span[]): Trace[] {
    const traces = new Map<string, Span[]>();
    spans.forEach((span) => traces.set(span.traceId ?? '', [...(traces.get(span.traceId ?? '') ?? []), span]));

    return [...traces].map(([id, all]) => {
        const sorted = [...all].sort((a, b) => (nanos(a.startTimeUnixNano) < nanos(b.startTimeUnixNano) ? -1 : 1));
        const first = nanos(sorted[0].startTimeUnixNano);
        const offsetOf = (span: Span) => Number(nanos(span.startTimeUnixNano) - first) / 1e6;
        const rows: Trace['rows'] = [];
        const seen = new Set<Span>();
        const visit = (span: Span, depth: number) => {
            if (seen.has(span)) return;
            seen.add(span);
            rows.push({ span, depth, offset: offsetOf(span) });
            if (span.spanId) sorted.filter(({ parentSpanId }) => parentSpanId === span.spanId).forEach((child) => visit(child, depth + 1));
        };
        // A parent can be missing, for example when another service exported it. Its children then start at the edge.
        sorted.filter(({ parentSpanId }) => !parentSpanId || !all.some(({ spanId }) => spanId === parentSpanId)).forEach((span) => visit(span, 0));
        sorted.forEach((span) => visit(span, 0));
        return { id, total: Math.max(0, ...rows.map(({ span, offset }) => offset + (span.durationMs ?? 0))), rows };
    });
}

const hex = (bytes: number) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, '0')).join('');
const attributes = (values: Record<string, string | number>) => Object.entries(values).map(([key, value]) => ({ key, value: typeof value === 'number' ? { intValue: String(value) } : { stringValue: value } }));

/** A small, made-up export of one request, in the same JSON an OpenTelemetry exporter sends. */
export function sampleExport() {
    const traceId = hex(16);
    const start = Date.now() - 500;
    const at = (ms: number) => `${start + ms}000000`;
    const span = (parentSpanId: string, name: string, kind: number, from: number, to: number, values: Record<string, string | number>, problem?: string) => ({
        traceId, spanId: hex(8), parentSpanId, name, kind, startTimeUnixNano: at(from), endTimeUnixNano: at(to), attributes: attributes(values),
        status: problem ? { code: 2, message: problem } : {},
    });
    const root = span('', 'POST /checkout', 2, 0, 412, { 'http.request.method': 'POST', 'url.path': '/checkout', 'http.response.status_code': 200 });
    return {
        resourceSpans: [{
            resource: { attributes: attributes({ 'service.name': 'shop-api', 'service.version': '1.4.0' }) },
            scopeSpans: [{
                scope: { name: 'sample' },
                spans: [
                    root,
                    span(root.spanId, 'SELECT cart_items', 3, 12, 39, { 'db.system.name': 'postgresql', 'db.operation.name': 'SELECT' }),
                    span(root.spanId, 'POST api.payments.example', 3, 44, 371, { 'http.request.method': 'POST', 'server.address': 'api.payments.example', 'http.response.status_code': 201 }),
                    span(root.spanId, 'publish order.created', 4, 376, 404, { 'messaging.system': 'rabbitmq' }, 'connection refused'),
                ],
            }],
        }],
    };
}
