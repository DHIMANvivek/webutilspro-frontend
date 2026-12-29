// Sends a request straight from the browser, and finds out why it failed when it does.
import type { CurlRequest } from './curl';

export interface Answer { status: number; statusText: string; time: number; size: number; type: string; headers: [string, string][]; text?: string; picture?: string; redirected?: string }
export interface Refusal { title: string; reason: string; headers?: [string, string][] }

/** Header names that scripts in a browser may not set. The browser silently drops them. */
const FORBIDDEN = /^(?:accept-charset|accept-encoding|access-control-request-(?:headers|method|private-network)|connection|content-length|cookie2?|date|dnt|expect|host|keep-alive|origin|permissions-policy|referer|set-cookie|te|trailer|transfer-encoding|upgrade|via|proxy-.*|sec-.*)$/i;
export const isForbidden = (name: string) => FORBIDDEN.test(name.trim());

const SIMPLE_TYPES = /^(?:application\/x-www-form-urlencoded|multipart\/form-data|text\/plain)(?:;|$)/i;
/** Headers that make the browser ask the server for permission first. */
export const askedHeaders = (headers: [string, string][]) => headers.filter(([name, value]) => !/^(?:accept|accept-language|content-language|range)$/i.test(name) && !(/^content-type$/i.test(name) && SIMPLE_TYPES.test(value))).map(([name]) => name.toLowerCase());

export function checkAddress(text: string): URL {
    let url: URL;
    try { url = new URL(text.trim()); } catch { throw new Error('This is not a complete web address. It should look like https://api.example.com/users.'); }
    if (!/^https?:$/.test(url.protocol)) throw new Error('Only http:// and https:// addresses work here.');
    if (url.username || url.password) throw new Error('Browsers refuse addresses with a name and password in them. Use Sign-in below instead.');
    return url;
}

export async function send(request: CurlRequest, signal: AbortSignal): Promise<Answer> {
    const headers = new Headers();
    request.headers.filter(([name]) => name.trim() && !isForbidden(name)).forEach(([name, value]) => headers.append(name.trim(), value));
    if (request.user) headers.set('Authorization', `Basic ${btoa(String.fromCharCode(...new TextEncoder().encode(request.user.join(':'))))}`);
    const start = performance.now();
    const response = await fetch(request.url, { method: request.method, headers, body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.data, signal, credentials: 'omit', cache: 'no-store' });
    const body = await response.blob();
    const time = performance.now() - start;
    const type = response.headers.get('content-type') ?? '';
    const answer: Answer = { status: response.status, statusText: response.statusText, time, size: body.size, type, headers: Array.from(response.headers), redirected: response.redirected ? response.url : undefined };
    if (/^image\//i.test(type) && !/svg/i.test(type)) return { ...answer, picture: URL.createObjectURL(body) };
    if (/^(?:audio|video|font)\/|octet-stream|zip|pdf/i.test(type)) return answer;
    return { ...answer, text: await body.text() };
}

/** A browser only says "Failed to fetch". This looks for the real reason. */
export async function whyRefused(request: CurlRequest, page: { origin: string; secure: boolean }): Promise<Refusal> {
    const url = new URL(request.url);
    const local = /^(?:localhost|127\.|\[::1\]|.*\.localhost$)/.test(url.hostname);
    if (typeof navigator !== 'undefined' && !navigator.onLine) return { title: 'You are offline', reason: 'Connect to the internet and send the request again.' };
    if (page.secure && url.protocol === 'http:' && !local) return { title: 'This address uses http://, not https://', reason: 'A page that was loaded over https may not call an unencrypted address, so the browser stopped the request before it left. Try the same address with https://.' };

    // Without reading the answer, a page may call any server. If that works, the server is there and only refuses other websites.
    let reached = false;
    try { await fetch(url, { mode: 'no-cors', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(8000) }); reached = true; } catch { /* not there */ }
    if (!reached) return { title: 'No server answered', reason: `Nothing answered at ${url.host}. Check the name for typing mistakes${local ? ', and whether your own server is running' : ''}. An ad blocker or a company network can also stop a request.` };

    const asked = askedHeaders([...request.headers.filter(([name]) => name.trim() && !isForbidden(name)), ...(request.user ? [['Authorization', '']] as [string, string][] : [])]);
    const headers: [string, string][] = [['Access-Control-Allow-Origin', page.origin]];
    if (!['GET', 'HEAD', 'POST'].includes(request.method)) headers.push(['Access-Control-Allow-Methods', request.method]);
    if (asked.length) headers.push(['Access-Control-Allow-Headers', Array.from(new Set(asked)).join(', ')]);
    return {
        title: 'The server is there, but it doesn’t let other websites read its answer',
        reason: `This is the CORS rule. Browsers follow it, while curl, servers and mobile apps don’t, so the same request can work there. If the API is yours, let it send ${headers.length === 1 ? 'this header' : 'these headers'}${asked.length || headers.length > 2 ? ', also when it answers an OPTIONS request' : ''}:`,
        headers,
    };
}
