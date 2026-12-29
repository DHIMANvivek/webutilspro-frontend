import 'server-only';
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import zlib from 'node:zlib';
import { parseIp, parseSubnet, subnetOf, contains } from './subnet';

/** Says who is asking, the way well-behaved bots do. */
const USER_AGENT = process.env.FETCH_USER_AGENT || 'Mozilla/5.0 (compatible; WebUtilsPro/1.0; +https://www.webutilspro.com)';
const PORTS = new Set(['', '80', '443', '8080', '8443']);

// Node gives each of a server's addresses a quarter of a second, too little for a server on another continent.
net.setDefaultAutoSelectFamilyAttemptTimeout(3000);

// Everything that isn't a normal public address: private networks, this machine, cloud metadata, tunnels and test ranges.
const CLOSED = [
    '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24', '192.88.99.0/24',
    '192.168.0.0/16', '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/3', '2001::/23', '2001:db8::/32', '2002::/16', '3fff::/20',
].map(parseSubnet);
const OPEN_V6 = parseSubnet('2000::/3');

export function isPublicAddress(address: string) {
    const ip = parseIp(address.replace(/%.*$/, ''));
    if (!ip) return false;
    const single = subnetOf(ip.value, ip.version === 4 ? 32 : 128, ip.version);
    return (ip.version === 4 || contains(OPEN_V6, single)) && !CLOSED.some((range) => contains(range, single));
}

/** Its message is written for visitors. */
export class FetchProblem extends Error {}

const refuse = () => new FetchProblem('That address belongs to a private network, so it can\'t be reached from here.');

/** Checked at the moment of connecting, so a name can't point somewhere else between the check and the request. */
const publicLookup: net.LookupFunction = (hostname, options, callback) => {
    dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
        if (error) return callback(error, '', 0);
        const allowed = addresses.filter(({ address }) => isPublicAddress(address));
        if (!allowed.length) return callback(refuse(), '', 0);
        if (options.all) return (callback as unknown as (error: null, addresses: dns.LookupAddress[]) => void)(null, allowed);
        callback(null, allowed[0].address, allowed[0].family);
    });
};

/** Turns what a visitor typed into an address, or explains what is wrong with it. */
export function readAddress(input: unknown): URL {
    const text = typeof input === 'string' ? input.trim() : '';
    if (!text) throw new FetchProblem('Enter a web address first.');
    if (text.length > 2000) throw new FetchProblem('That address is too long.');
    let url: URL;
    try {
        url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    } catch {
        throw new FetchProblem('That isn\'t a web address. Try something like example.com.');
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new FetchProblem('Only addresses that start with http:// or https:// work.');
    if (!PORTS.has(url.port)) throw new FetchProblem('Only the ports 80, 443, 8080 and 8443 can be checked.');
    const host = url.hostname.replace(/^\[|\]$/g, '');
    if (net.isIP(host)) { if (!isPublicAddress(host)) throw refuse(); }
    else if (!host.includes('.') || /\.(?:local|internal|localhost|lan|home|corp|arpa|test|invalid|onion)$/i.test(host)) throw new FetchProblem('That isn\'t a public web address. Try something like example.com.');
    url.username = url.password = '';
    return url;
}

export interface SafeResponse {
    url: string;
    status: number;
    headers: Record<string, string>;
    cookies: string[];
    /** Empty when only the headers were asked for. */
    body: string;
    /** The body was longer than `maxBytes`. */
    cut: boolean;
    /** Every address on the way, with its status. */
    steps: { url: string; status: number }[];
}

export interface SafeOptions {
    method?: 'GET' | 'POST' | 'DELETE';
    headers?: Record<string, string>;
    body?: string;
    /** 0 stops after the headers. */
    maxBytes?: number;
    timeout?: number;
    maxRedirects?: number;
    /** Return true once the body has everything needed, for streams that stay open. */
    enough?: (body: string, headers: Record<string, string>) => boolean;
}

function once(url: URL, options: SafeOptions, signal: AbortSignal): Promise<Omit<SafeResponse, 'steps'>> {
    const { method = 'GET', headers = {}, body, maxBytes = 0, enough } = options;
    return new Promise((resolve, reject) => {
        const request = (url.protocol === 'https:' ? https : http).request(url, {
            method, lookup: publicLookup, signal, agent: false,
            headers: { 'user-agent': USER_AGENT, accept: '*/*', 'accept-encoding': 'gzip, br', ...headers, ...(body !== undefined ? { 'content-length': Buffer.byteLength(body) } : {}) },
        }, (response) => {
            const plain: Record<string, string> = {};
            for (const [name, value] of Object.entries(response.headers)) if (value !== undefined) plain[name] = Array.isArray(value) ? value.join(', ') : value;
            const done = (text: string, cut: boolean) => {
                resolve({ url: url.href, status: response.statusCode ?? 0, headers: plain, cookies: response.headers['set-cookie'] ?? [], body: text, cut });
                request.destroy();
            };
            if (!maxBytes) return done('', false);

            const encoding = plain['content-encoding'];
            const unzip = encoding === 'br' ? zlib.createBrotliDecompress() : encoding === 'gzip' || encoding === 'deflate' ? zlib.createUnzip() : null;
            const source = unzip ? response.pipe(unzip) : response;
            const chunks: Buffer[] = [];
            let size = 0;
            const text = () => Buffer.concat(chunks).subarray(0, maxBytes).toString('utf8');
            source.on('data', (chunk: Buffer) => {
                chunks.push(chunk);
                size += chunk.length;
                if (size > maxBytes) done(text(), true);
                else if (enough?.(text(), plain)) done(text(), false);
            });
            source.on('end', () => done(text(), false));
            source.on('error', reject);
            response.on('error', reject);
        });
        request.on('error', reject);
        request.end(body);
    });
}

const MESSAGES: Record<string, string> = {
    ENOTFOUND: 'No website was found at that address. Check the spelling.',
    EAI_AGAIN: 'The address could not be looked up. Try again in a moment.',
    ECONNREFUSED: 'The server refused the connection.',
    ETIMEDOUT: 'The server didn\'t answer in time.',
    EHOSTUNREACH: 'There is no way to reach that server right now.',
    ENETUNREACH: 'There is no way to reach that server right now.',
    ECONNRESET: 'The server closed the connection without an answer.',
    CERT_HAS_EXPIRED: 'The website\'s certificate has expired, so browsers warn visitors.',
    DEPTH_ZERO_SELF_SIGNED_CERT: 'The website\'s certificate is self-signed, so browsers warn visitors.',
    UNABLE_TO_VERIFY_LEAF_SIGNATURE: 'The website doesn\'t send its whole certificate chain, so some browsers warn visitors.',
    ERR_TLS_CERT_ALTNAME_INVALID: 'The website\'s certificate is for another address, so browsers warn visitors.',
};

/** Fetches a public web address for a visitor. Private networks are out of reach, also after a redirect. */
export async function safeFetch(start: URL, options: SafeOptions = {}): Promise<SafeResponse> {
    const { timeout = 12_000, maxRedirects = 6 } = options;
    const signal = AbortSignal.timeout(timeout);
    const steps: SafeResponse['steps'] = [];
    let url = start;
    try {
        while (true) {
            const response = await once(url, options, signal);
            steps.push({ url: url.href, status: response.status });
            const next = [301, 302, 303, 307, 308].includes(response.status) ? response.headers.location : undefined;
            if (!next || maxRedirects === 0) return { ...response, steps };
            if (steps.length > maxRedirects) throw new FetchProblem('The website redirects in circles.');
            url = readAddress(new URL(next, url).href);
        }
    } catch (error) {
        if (error instanceof FetchProblem) throw error;
        const { name, code, cause } = error as NodeJS.ErrnoException & { cause?: Error };
        if (cause instanceof FetchProblem) throw cause;
        if (signal.aborted || name === 'TimeoutError' || name === 'AbortError') throw new FetchProblem(`The website didn't answer within ${Math.round(timeout / 1000)} seconds.`);
        throw new FetchProblem(MESSAGES[code ?? ''] ?? 'The website could not be reached.');
    }
}

const visits = new Map<string, number[]>();

/** Keeps one visitor from using this server to flood others. Each server copy counts on its own. */
export function tooMany(request: Request, limit = 30) {
    const visitor = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    const now = Date.now();
    const recent = (visits.get(visitor) ?? []).filter((time) => now - time < 60_000);
    recent.push(now);
    visits.set(visitor, recent);
    if (visits.size > 5000) visits.clear();
    return recent.length > limit;
}

/** The answer for a visitor when something goes wrong. */
export function problemResponse(error: unknown) {
    if (error instanceof FetchProblem) return Response.json({ error: error.message }, { status: 422 });
    console.error(error);
    return Response.json({ error: 'Something went wrong here. Try again in a moment.' }, { status: 500 });
}
