// Works out what somebody pasted into the homepage box and which tool fits. Runs in the browser only.
import { describeCron, nextRuns, parseCron } from './cron';
import { firstJsonProblem, repairJson } from './json-repair';

export interface Detection {
    title: string;
    /** Short facts read straight from the pasted text. */
    facts: [string, string][];
    toolIds: string[];
    /** Set for colours, so the box can show a swatch. */
    swatch?: string;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
const formatDate = (date: Date) => `${dateFormat.format(date)} UTC`;
const clip = (text: string, max = 60) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

export function relativeTime(date: Date, now = Date.now()) {
    const seconds = Math.round((date.getTime() - now) / 1000);
    const units: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31557600], ['month', 2629800], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
    const [unit, size] = units.find(([, length]) => Math.abs(seconds) >= length) ?? ['second', 1];
    return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(Math.round(seconds / size), unit);
}

/** Decodes Base64 or Base64url to bytes. Null when it isn't valid. */
export function base64Bytes(text: string): Uint8Array | null {
    const clean = text.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
    if (!clean || /[^A-Za-z0-9+/]/.test(clean) || clean.length % 4 === 1) return null;
    try {
        return Uint8Array.from(atob(clean), (char) => char.charCodeAt(0));
    } catch {
        return null;
    }
}

export function utf8(bytes: Uint8Array): string | null {
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
        return null;
    }
}

function jwt(text: string): Detection | null {
    const parts = text.replace(/^Bearer\s+/i, '').split('.');
    if (parts.length !== 3 || !/^[\w-]+$/.test(parts[0]) || !/^[\w-]+$/.test(parts[1])) return null;
    try {
        const [header, payload] = parts.slice(0, 2).map((part) => JSON.parse(utf8(base64Bytes(part)!)!));
        if (!header?.alg) return null;
        const facts: [string, string][] = [['Algorithm', String(header.alg)]];
        const claims = Object.entries(payload).filter(([key, value]) => !['exp', 'iat', 'nbf'].includes(key) && typeof value !== 'object').slice(0, 2);
        for (const [key, value] of claims) facts.push([key, clip(String(value), 40)]);
        if (typeof payload.exp === 'number') {
            const date = new Date(payload.exp * 1000);
            facts.push([date.getTime() < Date.now() ? 'Expired' : 'Expires', `${relativeTime(date)} (${formatDate(date)})`]);
        } else facts.push(['Expires', 'never, it has no exp claim']);
        return { title: 'This is a JSON Web Token', facts, toolIds: ['jwt-decoder', 'jwt-security-audit'] };
    } catch {
        return null;
    }
}

function json(text: string): Detection | null {
    if (!/^[[{]/.test(text) && !/^(```|[\w$ ]{0,30}[=(:]\s*[[{])/.test(text)) return null;
    let value: unknown;
    try {
        value = JSON.parse(text);
    } catch {
        const problem = firstJsonProblem(text);
        const repaired = repairJson(text);
        if (!repaired.ok || !problem || !/["':]/.test(text)) return null;
        return {
            title: 'This is JSON with mistakes in it',
            facts: [['First fix', `line ${problem.line}: ${problem.message.charAt(0).toLowerCase()}${problem.message.slice(1)}`], ['Can be repaired', `yes, ${plural(repaired.fixes.length, 'fix', 'fixes')}`]],
            toolIds: ['json-repair', 'json-validator'],
        };
    }
    const isRows = Array.isArray(value) && value.length > 0 && value.every((row) => row && typeof row === 'object' && !Array.isArray(row));
    const shape: [string, string] = Array.isArray(value)
        ? ['Holds', `a list of ${plural(value.length, 'item')}`]
        : ['Keys', clip(Object.keys(value as object).join(', ') || 'none')];
    return {
        title: 'This is valid JSON',
        facts: [shape, ['Size', plural(new Blob([text]).size, 'byte')], ['Without spaces', plural(new Blob([JSON.stringify(value)]).size, 'byte')]],
        toolIds: isRows ? ['json-to-csv', 'json-validator', 'zod-schema-generator'] : ['json-validator', 'zod-schema-generator', 'schema-forge'],
    };
}

function time(text: string): Detection | null {
    let date: Date | null = null;
    let unit = '';
    if (/^-?\d{9,19}$/.test(text)) {
        const digits = text.replace('-', '').length;
        const [divisor, name] = digits <= 11 ? [0.001, 'seconds'] : digits <= 14 ? [1, 'milliseconds'] : digits <= 17 ? [1e3, 'microseconds'] : [1e6, 'nanoseconds'];
        date = new Date(Number(text) / (divisor as number));
        unit = name as string;
    } else if (/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?\s?(Z|[+-]\d{2}:?\d{2})?)?$/i.test(text)) {
        date = new Date(text);
    }
    if (!date || Number.isNaN(date.getTime()) || date.getFullYear() > 2200 || date.getFullYear() < 1900) return null;
    return {
        title: unit ? `This is a Unix timestamp in ${unit}` : 'This is a date',
        facts: [
            ['UTC', formatDate(date)],
            ['Your time', date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })],
            unit ? ['That is', relativeTime(date)] : ['Unix time', String(Math.floor(date.getTime() / 1000))],
        ],
        toolIds: ['timestamp-converter'],
    };
}

function colour(text: string): Detection | null {
    const hex = text.match(/^#?([\da-f]{3}|[\da-f]{6})$/i);
    const rgb = text.match(/^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i);
    if (!rgb && (!hex || (!text.startsWith('#') && !(/[a-f]/i.test(text) && /\d/.test(text) && text.length === 6)))) return null;
    const full = hex ? (hex[1].length === 3 ? hex[1].replace(/./g, '$&$&') : hex[1]) : '';
    const channels = rgb ? rgb.slice(1, 4).map(Number) : [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
    if (channels.some((n) => n > 255)) return null;
    const light = channels.map((n) => n / 255).map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)).reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i], 0);
    const swatch = `#${channels.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
    return {
        title: 'This is a colour',
        swatch,
        facts: [['HEX', swatch.toUpperCase()], ['RGB', `rgb(${channels.join(', ')})`], ['Easiest text to read on it', light > 0.179 ? 'black' : 'white']],
        toolIds: ['color-picker', 'contrast-checker'],
    };
}

const HASHES: Record<number, string> = { 32: 'MD5', 40: 'SHA-1', 56: 'SHA-224', 64: 'SHA-256', 96: 'SHA-384', 128: 'SHA-512' };

function network(text: string): Detection | null {
    const match = text.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/);
    if (!match) return null;
    const octets = match.slice(1, 5).map(Number);
    const prefix = match[5] === undefined ? null : Number(match[5]);
    if (octets.some((n) => n > 255) || (prefix ?? 0) > 32) return null;
    const [a, b] = octets;
    const kind = a === 10 || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) ? 'private, only reachable on your own network'
        : a === 127 ? 'loopback, meaning this same computer' : a === 169 && b === 254 ? 'link-local, given when no DHCP server answers' : 'public';
    if (prefix === null) return { title: 'This is an IP address', facts: [['Type', kind]], toolIds: a === 10 || kind !== 'public' ? ['subnet-calculator'] : ['cyber-trace', 'subnet-calculator'] };
    const size = 2 ** (32 - prefix);
    const base = octets.reduce((sum, n) => sum * 256 + n, 0);
    const first = Math.floor(base / size) * size;
    const toIp = (n: number) => [24, 16, 8, 0].map((shift) => Math.floor(n / 2 ** shift) % 256).join('.');
    return {
        title: 'This is a network range',
        facts: [['From', toIp(first)], ['To', toIp(first + size - 1)], ['Addresses', size.toLocaleString('en-US')], ['Type', kind]],
        toolIds: ['subnet-calculator'],
    };
}

function link(text: string): Detection | null {
    if (!/^https?:\/\/\S+$/i.test(text)) return null;
    let url: URL;
    try {
        url = new URL(text);
    } catch {
        return null;
    }
    const steam = text.match(/store\.steampowered\.com\/app\/(\d+)(?:\/([^/?]+))?/);
    if (steam) {
        return {
            title: 'This is a Steam game',
            facts: [['Game', decodeURIComponent(steam[2] ?? '').replace(/_/g, ' ').trim() || `app ${steam[1]}`], ['Compare', 'its price in 41 countries']],
            toolIds: ['steam-region-pricing'],
        };
    }
    const params = Array.from(url.searchParams.entries());
    const facts: [string, string][] = [['Site', url.hostname]];
    if (url.pathname !== '/') facts.push(['Path', clip(safeDecode(url.pathname))]);
    for (const [key, value] of params.slice(0, 3)) facts.push([key, clip(value) || '(empty)']);
    return { title: params.length ? `This is a link with ${plural(params.length, 'parameter')}` : 'This is a web address', facts, toolIds: params.length || text.includes('%') ? ['url-encoder', 'qr-code-generator'] : ['http-headers-analyzer', 'qr-code-generator'] };
}

function safeDecode(text: string) {
    try {
        return decodeURIComponent(text);
    } catch {
        return text;
    }
}

function encoded(text: string): Detection | null {
    if (/%[\da-f]{2}/i.test(text) && !/\s/.test(text)) {
        const decoded = safeDecode(text.replace(/\+/g, ' '));
        if (decoded !== text) return { title: 'This is URL-encoded text', facts: [['It says', clip(decoded, 120)]], toolIds: ['url-encoder'] };
    }
    if (/&(#\d+|#x[\da-f]+|[a-z]{2,8});/i.test(text)) return { title: 'This text has HTML codes in it', facts: [['Codes', Array.from(new Set(text.match(/&(#\d+|#x[\da-f]+|[a-z]{2,8});/gi))).slice(0, 6).join(' ')]], toolIds: ['html-encoder'] };
    const compact = text.replace(/\s+/g, '').replace(/^data:[\w/+.-]+;base64,/, '');
    if (compact.length < 8 || (/\s/.test(text) && compact.length < 60)) return null;
    // A plain word is valid Base64 too, so ask for padding, digits or mixed case before guessing.
    if (!/=$|\d/.test(compact) && !/[a-z][A-Z]/.test(compact)) return null;
    const bytes = base64Bytes(compact);
    if (!bytes) return null;
    const magic = Array.from(bytes.slice(0, 4), (n) => n.toString(16).padStart(2, '0')).join('');
    const file = { '89504e47': 'a PNG image', ffd8ffe0: 'a JPEG image', ffd8ffe1: 'a JPEG image', '47494638': 'a GIF image', '25504446': 'a PDF file', '504b0304': 'a ZIP file', '52494646': 'a WebP or WAV file' }[magic];
    if (file) return { title: `This is ${file} in Base64`, facts: [['Real size', plural(bytes.length, 'byte')]], toolIds: ['base64'] };
    const decoded = utf8(bytes);
    if (decoded === null || /[\x00-\x08\x0e-\x1f]/.test(decoded)) return null;
    return { title: 'This is Base64', facts: [['It says', clip(decoded, 120)]], toolIds: ['base64'] };
}

function code(text: string): Detection | null {
    const lines = text.split('\n');
    if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)) return { title: 'This is a private key', facts: [['Careful', 'never share this. If you already did, replace it.']], toolIds: ['redact-text'] };
    if (/^\$?\s*curl\s/.test(text)) return { title: 'This is a curl command', facts: [['Sends', text.match(/(?:-X|--request)[ =]*['"]?(\w+)/)?.[1] ?? (/\s(-d|--data\S*|--json)[ =]/.test(text) ? 'POST' : 'GET')], ['To', clip(text.match(/https?:\/\/[^\s'"]+/)?.[0] ?? 'an address')]], toolIds: ['curl-converter', 'api-playground'] };
    if (/^\s*(user-agent|sitemap)\s*:/im.test(text) && /^\s*(dis)?allow\s*:/im.test(text)) return { title: 'This is a robots.txt file', facts: [['Rules', plural((text.match(/^\s*(dis)?allow\s*:/gim) ?? []).length, 'line')]], toolIds: ['robots-txt-tester'] };
    if (/\(cost=[\d.]+\.\.[\d.]+ rows=\d+/.test(text)) return { title: 'This is a Postgres query plan', facts: [['Steps', String((text.match(/cost=/g) ?? []).length)]], toolIds: ['sql-performance-architect'] };
    const error = text.match(/^.*?((?:[A-Z]\w*)?(?:Error|Exception)\b[^\n]*|panic: [^\n]*|fatal: [^\n]*|Traceback \(most recent[^\n]*|npm ERR![^\n]*|Segmentation fault[^\n]*)/m);
    if (error && text.length < 20000) return { title: 'This is an error message', facts: [['Error', clip(/^Traceback/.test(error[1]) ? lines.filter((l) => l.trim()).pop()!.trim() : error[1], 110)]], toolIds: ['ai-error-explainer'] };
    if (/^\s*(select|insert\s+into|update|delete\s+from|create\s+(table|index|view)|alter\s+table|with\s+\w+\s+as)\b/i.test(text)) return { title: 'This is SQL', facts: [['Starts with', text.trim().split(/\s+/)[0].toUpperCase()]], toolIds: ['code-formatter'] };
    if (/^\s*<(\?xml|[a-z][\w:.-]*)[\s\S]*>\s*$/i.test(text)) {
        const isHtml = !/^\s*<\?xml/.test(text) && /<(!doctype html|html|div|span|p|a|body|head|script|img|ul|table|h[1-6]|br)\b/i.test(text);
        return { title: isHtml ? 'This is HTML' : 'This is XML', facts: [['Tags', String((text.match(/<[a-z]/gi) ?? []).length)]], toolIds: isHtml ? ['code-formatter', 'minifier', 'html-encoder'] : ['xml-formatter'] };
    }
    if (/^\s*(FROM|ARG)\s+\S+/.test(text) && /^\s*(RUN|CMD|COPY)\s/m.test(text)) return null;
    if (/\b(const|let|var|function|import|export|return|=>)\b|=>/.test(text) && /[;{}()]/.test(text)) return { title: 'This looks like JavaScript', facts: [['Lines', String(lines.length)]], toolIds: ['javascript-compiler', 'code-formatter', 'minifier'] };
    if (/[.#]?[\w-]+\s*\{[^}]*[\w-]+\s*:\s*[^;}]+;?[^}]*\}/.test(text)) return { title: 'This looks like CSS', facts: [['Rules', String((text.match(/\{/g) ?? []).length)]], toolIds: ['minifier', 'code-formatter'] };
    if (/^\/.+\/[dgimsuvy]*$/.test(text)) return { title: 'This is a regular expression', facts: [['Flags', text.match(/\/([dgimsuvy]*)$/)?.[1] || 'none']], toolIds: ['regex-tester'] };
    const yaml = lines.filter((line) => /^\s*(- )?[\w.-]+:(\s|$)/.test(line)).length;
    if (yaml >= 2 && yaml >= lines.filter((line) => line.trim()).length * 0.6) return { title: 'This looks like YAML', facts: [['Keys', String(yaml)]], toolIds: ['yaml-tools'] };
    if (/^#{1,6}\s\S|\[[^\]]+\]\([^)]+\)|^\s*[-*]\s\S.*\n\s*[-*]\s|\*\*[^*]+\*\*/m.test(text)) return { title: 'This looks like Markdown', facts: [['Lines', String(lines.length)]], toolIds: ['markdown-to-html'] };
    const commas = lines.filter((line) => line.trim()).map((line) => line.split(/[,;\t]/).length);
    if (commas.length > 1 && commas[0] > 1 && commas.every((n) => n === commas[0])) return { title: 'This looks like a table (CSV)', facts: [['Rows', String(commas.length)], ['Columns', String(commas[0])]], toolIds: ['json-to-csv'] };
    return null;
}

function short(text: string): Detection | null {
    if (/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(text)) {
        const version = text[14];
        const facts: [string, string][] = [['Version', version === '4' ? '4, fully random' : version]];
        if (version === '7') facts.push(['Made', formatDate(new Date(parseInt(text.replace(/-/g, '').slice(0, 12), 16)))]);
        return { title: 'This is a UUID', facts, toolIds: ['uuid-generator'] };
    }
    if (/^[0-7]{3,4}$/.test(text) || /^[-dl]?([r-][w-][xsStT-]){3}$/.test(text)) return { title: 'These are Linux file permissions', facts: [], toolIds: ['chmod-calculator'] };
    if (/^[\da-f]+$/i.test(text) && HASHES[text.length]) return { title: `This looks like ${text.length === 32 ? 'an' : 'a'} ${HASHES[text.length]} hash`, facts: [['Length', `${text.length} hex characters`], ['Can it be reversed?', 'no, a hash only works one way']], toolIds: ['hash-generator'] };
    if (/^(@\w+|[\d*/,\-A-Za-z]+(\s+[\d*/,\-A-Za-z]+){4})$/.test(text)) {
        const cron = parseCron(text);
        if (typeof cron !== 'string') {
            const [next] = nextRuns(cron, 1);
            return { title: 'This is a cron schedule', facts: [['Runs', describeCron(cron)], ['Next', next ? next.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : 'never']], toolIds: ['cron-job-generator'] };
        }
    }
    return null;
}

function plainText(text: string): Detection {
    const words = text.match(/[\p{L}\p{N}’'-]+/gu)?.length ?? 0;
    return {
        title: 'This is plain text',
        facts: [['Words', words.toLocaleString('en-US')], ['Characters', Array.from(text).length.toLocaleString('en-US')], ['Reading time', words < 230 ? 'under a minute' : `about ${plural(Math.round(words / 230), 'minute')}`]],
        toolIds: ['text-tools', 'diff-checker', 'redact-text'],
    };
}

export function detect(input: string): Detection | null {
    const text = input.trim();
    if (!text) return null;
    return jwt(text) ?? short(text) ?? network(text) ?? time(text) ?? colour(text) ?? link(text) ?? json(text) ?? code(text) ?? encoded(text) ?? plainText(text);
}
