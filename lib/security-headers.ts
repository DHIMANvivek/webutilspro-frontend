export type Level = 'good' | 'weak' | 'missing';

export interface HeaderCheck {
    id: string;
    name: string;
    level: Level;
    points: number;
    max: number;
    /** What was found, in one or two sentences. */
    found: string;
    /** The header to add or change, ready for the server settings. */
    fix?: [string, string];
}

export interface Audit {
    grade: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
    score: number;
    checks: HeaderCheck[];
    /** Headers that do nothing any more, or tell too much. */
    remove: { name: string; why: string }[];
}

export interface AuditInput {
    url: string;
    headers: Record<string, string>;
    cookies: string[];
    /** Where http:// leads: true when it goes to https://, null when it could not be checked. */
    upgrades: boolean | null;
}

/** Turns a policy into a list of sources per directive. The first of two equal names counts. */
export function parseCsp(value: string): Map<string, string[]> {
    const policy = new Map<string, string[]>();
    for (const part of value.split(';')) {
        const [name, ...sources] = part.trim().split(/\s+/);
        if (name && !policy.has(name.toLowerCase())) policy.set(name.toLowerCase(), sources.map((source) => source.toLowerCase()));
    }
    return policy;
}

const STARTER_CSP = "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'";

function checkCsp(headers: Record<string, string>): HeaderCheck {
    const base = { id: 'csp', name: 'Content-Security-Policy', max: 25 };
    const fix: [string, string] = ['Content-Security-Policy-Report-Only', STARTER_CSP];
    const value = headers['content-security-policy'];
    if (!value) {
        return headers['content-security-policy-report-only']
            ? { ...base, level: 'weak', points: 5, found: 'There is a policy, but it only reports. Browsers block nothing until it is sent as Content-Security-Policy.' }
            : { ...base, level: 'missing', points: 0, found: 'Without it, a script that someone manages to slip into the page runs with full rights. Start with the Report-Only version below, look at what it would block, then switch it on.', fix };
    }
    // Several policies arrive joined by commas. Each applies, so the strictest wins. Judge the one that limits scripts.
    const policies = value.split(',').map(parseCsp);
    const policy = policies.find((item) => item.has('script-src')) ?? policies.find((item) => item.has('default-src')) ?? policies[0];
    const scripts = policy.get('script-src') ?? policy.get('default-src');
    if (!scripts) return { ...base, level: 'weak', points: 8, found: `The policy sets ${Array.from(policy.keys()).slice(0, 3).join(', ')}, but says nothing about scripts, which is its most important job.`, fix };

    const trusted = scripts.some((source) => /^'(?:nonce-|sha(?:256|384|512)-|strict-dynamic')/.test(source));
    const problems: string[] = [];
    if (scripts.includes("'unsafe-inline'") && !trusted) problems.push("allows 'unsafe-inline' scripts, so injected code still runs");
    if (!scripts.includes("'strict-dynamic'")) {
        const open = scripts.filter((source) => ['*', 'http:', 'https:', 'data:'].includes(source));
        if (open.length) problems.push(`allows scripts from ${open.includes('*') || open.includes('https:') || open.includes('http:') ? 'any website' : open.join(' ')}`);
    }
    if (problems.length) return { ...base, level: 'weak', points: 12, found: `The policy ${problems.join(' and ')}. Use nonces or hashes instead.` };
    return scripts.includes("'unsafe-eval'")
        ? { ...base, level: 'good', points: 22, found: "Scripts are limited to the sources listed. It still allows 'unsafe-eval', which some libraries need." }
        : { ...base, level: 'good', points: 25, found: 'Scripts can only come from the sources the policy lists.' };
}

function checkCookies(cookies: string[], isHttps: boolean): HeaderCheck {
    const base = { id: 'cookies', name: 'Cookies', max: 15 };
    if (!cookies.length) return { ...base, level: 'good', points: 15, found: 'This page sets no cookies.' };
    const read = cookies.map((cookie) => {
        const [pair, ...flags] = cookie.split(';').map((part) => part.trim());
        const names = flags.map((flag) => flag.toLowerCase());
        return { name: pair.split('=')[0], secure: names.includes('secure'), httpOnly: names.includes('httponly'), sameSite: names.find((flag) => flag.startsWith('samesite=')) };
    });
    const list = (names: string[]) => names.slice(0, 3).join(', ') + (names.length > 3 ? ` and ${names.length - 3} more` : '');
    const open = isHttps ? read.filter((cookie) => !cookie.secure).map((cookie) => cookie.name) : [];
    // Cookies that look like a login. Scripts have no business reading those.
    const login = read.filter((cookie) => !cookie.httpOnly && /sess|auth|token|jwt|^sid$|login|remember/i.test(cookie.name) && !/csrf|xsrf/i.test(cookie.name)).map((cookie) => cookie.name);
    const problems = [
        open.length && `${list(open)} can travel over http, because Secure is missing`,
        login.length && `scripts can read ${list(login)}, because HttpOnly is missing`,
    ].filter(Boolean);
    if (problems.length) return { ...base, level: 'weak', points: problems.length > 1 ? 3 : 8, found: `${problems.join('. Also, ')}.`, fix: ['Set-Cookie', 'name=value; Secure; HttpOnly; SameSite=Lax; Path=/'] };
    const count = `${cookies.length} ${cookies.length === 1 ? 'cookie' : 'cookies'}`;
    return { ...base, level: 'good', points: 15, found: `${count}, sent over https only.${read.some((cookie) => !cookie.sameSite) ? ' Browsers treat the ones without SameSite as Lax.' : ''}` };
}

export function auditHeaders({ url, headers, cookies, upgrades }: AuditInput): Audit {
    const isHttps = url.startsWith('https:');
    const checks: HeaderCheck[] = [];

    const hsts = headers['strict-transport-security'];
    const age = Number(hsts?.match(/max-age="?(\d+)/i)?.[1] ?? 0);
    const days = Math.round(age / 86400);
    const hstsFix: [string, string] = ['Strict-Transport-Security', 'max-age=31536000; includeSubDomains'];
    checks.push(!isHttps ? { id: 'hsts', name: 'HTTPS', max: 20, level: 'missing', points: 0, found: 'The page is sent without encryption. Anyone on the way can read and change it. Get a certificate first, for example a free one from Let\'s Encrypt.' }
        : !hsts || !age ? { id: 'hsts', name: 'Strict-Transport-Security', max: 20, level: 'missing', points: upgrades ? 6 : 0, found: `${upgrades === false ? 'The http:// address doesn\'t lead to https://, and there' : 'There'} is no header that tells browsers to always use https. The first visit can be intercepted.`, fix: hstsFix }
        : age < 15_552_000 ? { id: 'hsts', name: 'Strict-Transport-Security', max: 20, level: 'weak', points: 12, found: `Browsers remember to use https for only ${days < 1 ? 'less than a day' : `${days} ${days === 1 ? 'day' : 'days'}`}. Use a year once you are sure everything works.`, fix: hstsFix }
        : { id: 'hsts', name: 'Strict-Transport-Security', max: 20, level: 'good', points: 20, found: `Browsers use https for the next ${days} days, even when someone types http.${/includesubdomains/i.test(hsts) ? ' Subdomains are included.' : ' Subdomains are not included.'}` });

    checks.push(checkCsp(headers));

    const ancestors = headers['content-security-policy']?.split(',').map(parseCsp).map((policy) => policy.get('frame-ancestors')).find(Boolean);
    const frame = headers['x-frame-options']?.trim().toUpperCase();
    checks.push({
        id: 'frame', name: 'Protection from being framed', max: 15,
        ...(ancestors ? (ancestors.includes('*') ? { level: 'weak' as const, points: 4, found: 'frame-ancestors allows every website.' } : { level: 'good' as const, points: 15, found: 'The policy\'s frame-ancestors decides who may show this page inside a frame.' })
            : /^(DENY|SAMEORIGIN)(,\s*\1)*$/.test(frame ?? '') ? { level: 'good' as const, points: 15, found: `X-Frame-Options: ${frame!.split(',')[0]} keeps other websites from putting this page in a frame.` }
            : frame ? { level: 'weak' as const, points: 3, found: `Browsers ignore "${headers['x-frame-options'].slice(0, 40)}". Only DENY and SAMEORIGIN work.`, fix: ['X-Frame-Options', 'SAMEORIGIN'] as [string, string] }
            : { level: 'missing' as const, points: 0, found: 'Another website can load this page in an invisible frame and trick people into clicking on it.', fix: ['X-Frame-Options', 'SAMEORIGIN'] as [string, string] }),
    });

    const sniff = headers['x-content-type-options']?.toLowerCase().split(',')[0].trim();
    checks.push({
        id: 'sniff', name: 'X-Content-Type-Options', max: 10,
        ...(sniff === 'nosniff' ? { level: 'good' as const, points: 10, found: 'Browsers trust the file type you send and don\'t guess another one.' }
            : { level: sniff ? 'weak' as const : 'missing' as const, points: 0, found: sniff ? 'The only value that works is nosniff.' : 'Browsers may guess the type of a file. An uploaded picture could then run as a script.', fix: ['X-Content-Type-Options', 'nosniff'] as [string, string] }),
    });

    checks.push(checkCookies(cookies, isHttps));

    const referrer = headers['referrer-policy']?.toLowerCase().split(',').map((part) => part.trim()).filter(Boolean).pop();
    checks.push({
        id: 'referrer', name: 'Referrer-Policy', max: 5,
        ...(!referrer ? { level: 'missing' as const, points: 2, found: 'Current browsers then send only your domain to other websites, which is fine. Set it for older ones.', fix: ['Referrer-Policy', 'strict-origin-when-cross-origin'] as [string, string] }
            : ['unsafe-url', 'no-referrer-when-downgrade'].includes(referrer) ? { level: 'weak' as const, points: 1, found: `With ${referrer}, other websites see the full address of the page, including anything private in it.`, fix: ['Referrer-Policy', 'strict-origin-when-cross-origin'] as [string, string] }
            : { level: 'good' as const, points: 5, found: `${referrer} keeps full addresses away from other websites.` }),
    });

    checks.push({
        id: 'permissions', name: 'Permissions-Policy', max: 5,
        ...(headers['permissions-policy'] ? { level: 'good' as const, points: 5, found: 'The page says which features, such as camera or location, it and its frames may use.' }
            : { level: 'missing' as const, points: 0, found: 'You can switch off the camera, microphone and location, so that code from others can\'t ask for them.', fix: ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'] as [string, string] }),
    });

    const leaks = ['server', 'x-powered-by', 'x-aspnet-version', 'x-aspnetmvc-version', 'x-generator'].filter((name) => headers[name] && (name !== 'server' || /\d/.test(headers[name])));
    checks.push({
        id: 'leaks', name: 'No version numbers', max: 5,
        ...(leaks.length ? { level: 'weak' as const, points: 1, found: `${leaks.map((name) => `${name}: ${headers[name].slice(0, 40)}`).join(', ')}. That helps attackers look up known holes.` }
            : { level: 'good' as const, points: 5, found: 'The server doesn\'t say which software version it runs.' }),
    });

    const remove: Audit['remove'] = [];
    if (headers['x-xss-protection'] && !headers['x-xss-protection'].trim().startsWith('0')) remove.push({ name: 'X-XSS-Protection', why: 'Browsers dropped this filter, and in old ones it opened new holes. Remove it, or send 0.' });
    if (headers['expect-ct']) remove.push({ name: 'Expect-CT', why: 'Browsers check this by themselves since 2021 and ignore the header.' });
    if (headers['public-key-pins']) remove.push({ name: 'Public-Key-Pins', why: 'No browser supports it any more, and a mistake in it could lock visitors out.' });
    if (headers['feature-policy']) remove.push({ name: 'Feature-Policy', why: 'It was renamed. Use Permissions-Policy.' });
    if (headers.p3p) remove.push({ name: 'P3P', why: 'Only Internet Explorer ever read it.' });

    const score = checks.reduce((sum, check) => sum + check.points, 0);
    const grade = !isHttps ? 'F' : score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 45 ? 'D' : score >= 25 ? 'E' : 'F';
    return { grade, score, checks, remove };
}

type Fix = [string, string];

export const SERVERS: [string, string, (fixes: Fix[]) => string][] = [
    ['nginx', 'Nginx', (fixes) => `# Inside the server { } block\n${fixes.map(([name, value]) => `add_header ${name} "${value}" always;`).join('\n')}`],
    ['apache', 'Apache or .htaccess', (fixes) => `# Needs mod_headers\n${fixes.map(([name, value]) => `Header always set ${name} "${value}"`).join('\n')}`],
    ['vercel', 'Vercel (vercel.json)', (fixes) => JSON.stringify({ headers: [{ source: '/(.*)', headers: fixes.map(([key, value]) => ({ key, value })) }] }, null, 2)],
    ['next', 'Next.js (next.config.js)', (fixes) => `async headers() {\n  return [{\n    source: '/:path*',\n    headers: [\n${fixes.map(([key, value]) => `      { key: '${key}', value: ${JSON.stringify(value)} },`).join('\n')}\n    ],\n  }];\n}`],
    ['file', 'Netlify or Cloudflare Pages (_headers)', (fixes) => `/*\n${fixes.map(([name, value]) => `  ${name}: ${value}`).join('\n')}`],
    ['express', 'Express (Node.js)', (fixes) => `app.use((req, res, next) => {\n${fixes.map(([name, value]) => `  res.setHeader('${name}', ${JSON.stringify(value)});`).join('\n')}\n  next();\n});`],
    ['caddy', 'Caddy', (fixes) => `header {\n${fixes.map(([name, value]) => `    ${name} "${value}"`).join('\n')}\n}`],
];

/** What the headers people see most often are for. */
export const HEADER_MEANINGS: Record<string, string> = {
    'accept-ch': 'Asks the browser for details about the device on later requests',
    'accept-ranges': 'Whether parts of the file can be requested, for example to resume a download',
    'access-control-allow-credentials': 'Whether other websites may send this one\'s cookies along',
    'access-control-allow-headers': 'Headers that scripts on other websites may send',
    'access-control-allow-methods': 'Methods that scripts on other websites may use',
    'access-control-allow-origin': 'Which other websites\' scripts may read the answer',
    'access-control-expose-headers': 'Headers that scripts on other websites may read',
    age: 'How many seconds the answer has been in a shared cache',
    allow: 'Which methods this address accepts',
    'alt-svc': 'Says the site can also be reached another way, usually HTTP/3',
    'cache-control': 'Who may keep a copy, and for how long',
    'cdn-cache-control': 'Cache rules for the CDN only',
    'cf-cache-status': 'Whether Cloudflare answered from its cache',
    'cf-ray': 'Cloudflare\'s number for this request, useful when asking for support',
    connection: 'Whether the connection stays open for more requests',
    'content-disposition': 'Whether to show the file or download it, and under which name',
    'content-encoding': 'How the answer is compressed: gzip, br (Brotli) or zstd',
    'content-language': 'The language the page is meant for',
    'content-length': 'Size of the answer in bytes, as sent',
    'content-location': 'Another address for the same content',
    'content-security-policy': 'Where scripts, styles, pictures and frames may come from',
    'content-security-policy-report-only': 'A policy on trial: problems are reported, nothing is blocked',
    'content-type': 'What kind of file it is and how its text is encoded',
    'cross-origin-embedder-policy': 'Only loads files from elsewhere that agreed to it',
    'cross-origin-opener-policy': 'Keeps windows from other websites apart from this one',
    'cross-origin-resource-policy': 'Which websites may load this file',
    date: 'When the server sent the answer',
    etag: 'A fingerprint of the content, so browsers can ask "has it changed?"',
    expires: 'Until when a copy is fresh. Cache-Control replaces it',
    'keep-alive': 'How long the connection stays open',
    'last-modified': 'When the content last changed',
    link: 'Files to fetch early, or related addresses',
    location: 'Where to go instead',
    nel: 'Asks browsers to report network errors',
    'origin-agent-cluster': 'Asks the browser to give this website its own process',
    'permissions-policy': 'Which features, such as camera or location, may be used',
    pragma: 'An old way to say "don\'t cache"',
    'referrer-policy': 'How much of the address other websites get to see',
    'report-to': 'Where browsers send reports',
    'reporting-endpoints': 'Where browsers send reports',
    server: 'The software that answered',
    'server-timing': 'How long the server\'s steps took',
    'set-cookie': 'Stores a small piece of data in the browser',
    'strict-transport-security': 'Tells browsers to always use https here',
    'timing-allow-origin': 'Which websites may measure loading times in detail',
    'transfer-encoding': 'The answer comes in pieces, because its size wasn\'t known at the start',
    trailer: 'Which headers follow after the content',
    upgrade: 'Offers another protocol',
    vary: 'Which request headers change the answer, so caches keep separate copies',
    via: 'Proxies on the way',
    'www-authenticate': 'How to log in',
    'x-amz-cf-id': 'Amazon CloudFront\'s number for this request',
    'x-amz-cf-pop': 'Which CloudFront location answered',
    'x-cache': 'Whether a CDN answered from its cache',
    'x-content-type-options': 'nosniff keeps browsers from guessing file types',
    'x-dns-prefetch-control': 'Whether browsers look up linked websites early',
    'x-download-options': 'Only did something in Internet Explorer',
    'x-frame-options': 'Whether other websites may show this page in a frame',
    'x-permitted-cross-domain-policies': 'Was for Flash and Acrobat. Harmless',
    'x-powered-by': 'The software behind the site. Better left out',
    'x-robots-tag': 'Tells search engines whether to index this address',
    'x-served-by': 'Which CDN server answered',
    'x-ua-compatible': 'Was for Internet Explorer',
    'x-vercel-cache': 'Whether Vercel answered from its cache',
    'x-vercel-id': 'Vercel\'s number for this request, with the location that answered',
    'x-xss-protection': 'An old filter that browsers removed',
};
