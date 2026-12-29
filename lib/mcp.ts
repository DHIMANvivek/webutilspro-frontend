// A small client for Model Context Protocol servers over HTTP.

export interface Field { type?: string | string[]; description?: string; enum?: unknown[]; default?: unknown; items?: Field; properties?: Record<string, Field>; required?: string[]; anyOf?: Field[]; minimum?: number; maximum?: number; title?: string }
export interface Tool { name: string; title?: string; description?: string; inputSchema?: Field; annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean; title?: string } }
export interface Resource { uri: string; name?: string; description?: string; mimeType?: string }
export interface Prompt { name: string; description?: string; arguments?: { name: string; description?: string; required?: boolean }[] }
export interface LogEntry { id: number; method: string; sent: unknown; got?: unknown; time: number; failed: boolean }
export interface Server { name: string; version?: string; protocol?: string; instructions?: string; tools: Tool[]; resources: Resource[]; prompts: Prompt[]; abilities: string[] }
interface Reply { error?: string; status: number; type: string; session?: string; login?: string; location?: string; text?: string; answer?: { result?: Record<string, unknown>; error?: { code: number; message: string; data?: unknown } } }

export class McpError extends Error {}

const VERSION = '2025-06-18';

export class McpClient {
    private session?: string;
    private version?: string;
    private count = 0;
    constructor(readonly url: string, private readonly token: string, private readonly onLog: (entry: LogEntry) => void) {}

    private async send(method: string, params?: unknown, silent = false): Promise<Record<string, unknown>> {
        const id = silent ? undefined : ++this.count;
        const message = { jsonrpc: '2.0', ...(id === undefined ? {} : { id }), method, ...(params === undefined ? {} : { params }) };
        const start = performance.now();
        const log = (got: unknown, failed: boolean) => this.onLog({ id: ++entries, method, sent: message, got, time: performance.now() - start, failed });
        let reply: Reply;
        try {
            const response = await fetch('/api/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: this.url, token: this.token || undefined, session: this.session, version: this.version, message }) });
            reply = await response.json();
        } catch {
            log(undefined, true);
            throw new McpError('This website could not be reached. Check your connection.');
        }
        if (reply.session) this.session = reply.session;
        const failed = Boolean(reply.error || reply.answer?.error || reply.status >= 400);
        log(reply.answer ?? reply.error ?? reply.text ?? `HTTP ${reply.status}`, failed);
        if (reply.error) throw new McpError(reply.error);
        if (reply.answer?.error) throw new McpError(`The server says: ${reply.answer.error.message}`);
        if (reply.answer?.result) return reply.answer.result;
        if (silent && reply.status < 300) return {};
        throw new McpError(whatWentWrong(reply, this.url));
    }

    async connect(): Promise<Server> {
        const hello = await this.send('initialize', { protocolVersion: VERSION, capabilities: {}, clientInfo: { name: 'webutilspro-mcp-tester', version: '1.0.0' } });
        this.version = String(hello.protocolVersion ?? VERSION);
        await this.send('notifications/initialized', undefined, true).catch(() => {});
        const can = (hello.capabilities ?? {}) as Record<string, unknown>;
        const info = (hello.serverInfo ?? {}) as { name?: string; title?: string; version?: string };
        const list = async <T>(kind: string): Promise<T[]> => {
            if (!can[kind]) return [];
            const all: T[] = [];
            let cursor: unknown;
            do {
                const page = await this.send(`${kind}/list`, cursor ? { cursor } : {});
                all.push(...((page[kind] ?? []) as T[]));
                cursor = page.nextCursor;
            } while (cursor && all.length < 500);
            return all;
        };
        const tools = await list<Tool>('tools');
        const quiet = async <T>(kind: string) => { try { return await list<T>(kind); } catch { return []; } };
        return { name: info.title ?? info.name ?? new URL(this.url).host, version: info.version, protocol: this.version, instructions: hello.instructions as string | undefined, tools, resources: await quiet<Resource>('resources'), prompts: await quiet<Prompt>('prompts'), abilities: Object.keys(can) };
    }

    call(name: string, args: Record<string, unknown>) { return this.send('tools/call', { name, arguments: args }); }
    read(uri: string) { return this.send('resources/read', { uri }); }
    prompt(name: string, args: Record<string, string>) { return this.send('prompts/get', { name, arguments: args }); }
    close() { if (this.session) fetch('/api/mcp', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: this.url, token: this.token || undefined, session: this.session, version: this.version, end: true }) }).catch(() => {}); }
}
let entries = 0;

function whatWentWrong({ status, type, login, location, text }: Reply, url: string): string {
    if (status === 401 || status === 403) return login ? 'This server wants a sign-in. If it accepts a fixed token, enter it below the address. Servers that open a sign-in window (OAuth) can’t be tested from here.' : 'This server refused the request. It may want a token.';
    if (status === 404) return `There is nothing at this address. The path matters: many servers live at /mcp, so try ${new URL('/mcp', url).href}.`;
    if (status === 405) return 'This address doesn’t accept messages. It may be an old server that only speaks the earlier HTTP+SSE transport, which was replaced in March 2025.';
    if (status === 307 || status === 308 || status === 301 || status === 302) return `The address moved${location ? ` to ${new URL(location, url).href}. Use that one` : ''}.`;
    if (status >= 500) return `The server has a problem of its own (${status}). Try again later.`;
    if (/html/i.test(type) || /^\s*</.test(text ?? '')) return 'This address answers with a web page, not with MCP. Look for the server’s own MCP address in its documentation.';
    return `The answer isn’t a valid MCP message (status ${status}${type ? `, ${type}` : ''}).`;
}

/** What a field accepts, looking through "anyOf": a type or nothing. */
export function plain(field: Field): { field: Field; type: string } {
    const real = field.anyOf ? { ...field, ...(field.anyOf.find(({ type }) => type !== 'null') ?? {}) } : field;
    const type = Array.isArray(real.type) ? real.type.find((name) => name !== 'null') : real.type;
    return { field: real, type: real.enum ? 'enum' : type ?? 'any' };
}

/** Turns what was typed into the value the tool expects. */
export function readValue(field: Field, text: string): unknown {
    const { type } = plain(field);
    if (type === 'string' || type === 'enum') return text;
    if (type === 'number' || type === 'integer') { const value = Number(text); if (Number.isNaN(value)) throw new McpError('needs a number'); if (type === 'integer' && !Number.isInteger(value)) throw new McpError('needs a whole number'); return value; }
    if (type === 'boolean') return text === 'true';
    try { return JSON.parse(text); } catch {
        if (type === 'any') return text;
        if (type === 'array' && !/^\s*\[/.test(text)) return text.split(/\r?\n|,/).map((item) => item.trim()).filter(Boolean).map((item) => readValue(plain(field).field.items ?? { type: 'string' }, item));
        throw new McpError(type === 'array' ? 'needs a list' : 'needs valid JSON');
    }
}

/** An entry for the settings file of an MCP client. */
export const clientEntry = (name: string, url: string, token: string) => JSON.stringify({ mcpServers: { [name.toLowerCase().replace(/[^a-z\d]+/g, '-').replace(/^-|-$/g, '') || 'server']: { type: 'http', url, ...(token ? { headers: { Authorization: 'Bearer YOUR_TOKEN' } } : {}) } } }, null, 2);
