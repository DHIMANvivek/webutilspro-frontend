import { FetchProblem, problemResponse, readAddress, safeFetch, tooMany } from '@/lib/safe-fetch';

// MCP servers rarely answer browsers on other websites, so this passes single messages on. Nothing is stored.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 45;

const METHODS = new Set(['initialize', 'notifications/initialized', 'ping', 'tools/list', 'tools/call', 'resources/list', 'resources/templates/list', 'resources/read', 'prompts/list', 'prompts/get']);
type Message = { jsonrpc?: string; id?: number; method?: string; params?: unknown };

/** The messages in an event stream. */
const events = (text: string) => text.split(/\r?\n\r?\n/).map((block) => block.split(/\r?\n/).filter((line) => line.startsWith('data:')).map((line) => line.slice(5).replace(/^ /, '')).join('\n')).filter(Boolean);
const parse = (text: string): Record<string, unknown> | undefined => { try { return JSON.parse(text); } catch { return undefined; } };

export async function POST(request: Request) {
    if (tooMany(request, 60)) return Response.json({ error: 'That was a lot of requests. Wait a minute and go on.' }, { status: 429 });
    try {
        const input = (await request.json().catch(() => ({}))) as { url?: unknown; token?: unknown; session?: unknown; version?: unknown; message?: Message; end?: boolean };
        const url = readAddress(input.url);
        if (url.protocol !== 'https:') throw new FetchProblem('The server address has to start with https://.');
        const line = (value: unknown) => (typeof value === 'string' && value.length < 5000 && !/[^\x20-\x7e]/.test(value) ? value : undefined);
        const token = line(input.token);
        const session = line(input.session);
        const headers: Record<string, string> = { accept: 'application/json, text/event-stream', ...(token ? { authorization: `Bearer ${token}` } : {}), ...(session ? { 'mcp-session-id': session } : {}), ...(line(input.version) ? { 'mcp-protocol-version': line(input.version)! } : {}) };

        if (input.end) {
            if (session) await safeFetch(url, { method: 'DELETE', headers, timeout: 5000, maxRedirects: 0 }).catch(() => {});
            return Response.json({ ok: true });
        }
        const { id, method, params } = input.message ?? {};
        if (!method || !METHODS.has(method)) throw new FetchProblem('This kind of message can’t be sent from here.');
        const body = JSON.stringify({ jsonrpc: '2.0', ...(id === undefined ? {} : { id }), method, ...(params === undefined ? {} : { params }) });
        if (body.length > 200_000) throw new FetchProblem('This message is too long.');

        const answers = (text: string, type = '') => (/event-stream/i.test(type) ? events(text) : [text]).map(parse);
        const response = await safeFetch(url, {
            method: 'POST', body, headers: { ...headers, 'content-type': 'application/json' }, maxBytes: 2_000_000, timeout: 40_000, maxRedirects: 0,
            // A stream can stay open after the answer has arrived.
            enough: (text, { 'content-type': type }) => /event-stream/i.test(type ?? '') && /\n\r?\n/.test(text) && answers(text.slice(0, text.lastIndexOf('\n')), type).some((message) => message?.id === id && id !== undefined),
        });
        const type = response.headers['content-type'] ?? '';
        const found = answers(response.body, type).find((message) => message && message.id === id);
        return Response.json({
            status: response.status, type, session: response.headers['mcp-session-id'], login: response.headers['www-authenticate'], location: response.headers.location,
            answer: found, text: found || !response.body ? undefined : response.body.slice(0, 2000), cut: response.cut,
        });
    } catch (error) {
        return problemResponse(error);
    }
}
