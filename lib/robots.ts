// Reads robots.txt the way Google documents it (RFC 9309 plus Google's own notes).

export interface RobotsRule {
    line: number;
    type: 'allow' | 'disallow';
    path: string;
}

interface Group {
    agents: string[];
    rules: RobotsRule[];
}

export interface Robots {
    groups: Group[];
    sitemaps: string[];
    problems: { line: number; message: string }[];
}

export interface Verdict {
    allowed: boolean;
    /** The rule that decides, or null when nothing matches. */
    rule: RobotsRule | null;
    /** The user-agent line this crawler follows, or null when no group is meant for it. */
    group: string | null;
}

const TYPOS: Record<string, string> = {
    disalow: 'Disallow', dissallow: 'Disallow', disallaw: 'Disallow', diasllow: 'Disallow', dissalow: 'Disallow', 'dis-allow': 'Disallow', alow: 'Allow', useragent: 'User-agent',
    'user agent': 'User-agent', 'user-agents': 'User-agent', 'site-map': 'Sitemap', sitemaps: 'Sitemap',
};
const IGNORED: Record<string, string> = {
    noindex: "Google stopped reading noindex in robots.txt in 2019. Use a robots meta tag on the page instead.",
    nofollow: "Google does not read nofollow in robots.txt.",
};
const OTHER = new Set(['crawl-delay', 'host', 'clean-param', 'request-rate', 'visit-time', 'content-signal']);

export function parseRobots(text: string): Robots {
    const groups: Group[] = [];
    const sitemaps: string[] = [];
    const problems: Robots['problems'] = [];
    let group: Group | null = null;
    let readingAgents = false;

    text.replace(/^\ufeff/, '').split(/\r\n|\r|\n/).forEach((source, index) => {
        const line = index + 1;
        const body = source.replace(/#.*/, '').trim();
        if (!body) return;
        const at = body.indexOf(':');
        if (at < 0) return void problems.push({ line, message: `"${body.slice(0, 40)}" has no colon, so crawlers skip it.` });
        const name = body.slice(0, at).trim().toLowerCase();
        const value = body.slice(at + 1).trim();
        const key = TYPOS[name]?.toLowerCase() ?? name;
        if (TYPOS[name]) problems.push({ line, message: `"${body.slice(0, at).trim()}" should be ${TYPOS[name]}. Google forgives some spelling mistakes, other crawlers don't.` });

        if (key === 'user-agent') {
            if (!readingAgents || !group) groups.push(group = { agents: [], rules: [] });
            group.agents.push(value);
            readingAgents = true;
        } else if (key === 'allow' || key === 'disallow') {
            readingAgents = false;
            if (!group) return void problems.push({ line, message: 'This rule comes before any User-agent line, so no crawler follows it.' });
            if (value && !/^[/*$]/.test(value)) problems.push({ line, message: `The path should start with /. "${value}" may match nothing.` });
            // An empty Disallow means "nothing is blocked".
            if (value) group.rules.push({ line, type: key, path: value });
        } else if (key === 'sitemap') {
            if (/^https?:\/\//i.test(value)) sitemaps.push(value);
            else problems.push({ line, message: 'A sitemap needs its full address, starting with https://.' });
        } else if (IGNORED[key]) {
            problems.push({ line, message: IGNORED[key] });
        } else if (!OTHER.has(key)) {
            problems.push({ line, message: `Crawlers don't know "${body.slice(0, at).trim()}", so they skip this line.` });
        }
    });
    return { groups, sitemaps, problems };
}

/** The same address can be written with or without %-codes. Bring both sides to one form before comparing. */
function normalise(path: string) {
    return path
        .replace(/%([0-9a-f]{2})/gi, (code, hex) => {
            const char = String.fromCharCode(parseInt(hex, 16));
            return /[A-Za-z0-9\-._~]/.test(char) ? char : code.toUpperCase();
        })
        .replace(/[^\x21-\x7e]/gu, (char) => encodeURIComponent(char));
}

function matches(rule: string, path: string) {
    const ends = rule.endsWith('$');
    const pattern = normalise(ends ? rule.slice(0, -1) : rule).split(/\*+/).map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
    return new RegExp(`^${pattern}${ends ? '$' : ''}`, 's').test(path);
}

/** These ignore "User-agent: *" and only follow a group that names them. */
const NEEDS_OWN_GROUP = ['adsbot-google', 'mediapartners-google'];

/** `url` can be a full address or just the path. */
export function checkRobots(robots: Robots, agent: string, url: string): Verdict {
    const path = normalise(/^https?:\/\//i.test(url) ? url.replace(/^https?:\/\/[^/?#]*/i, '').replace(/#.*/, '') || '/' : url.startsWith('/') ? url : `/${url}`);
    if (path === '/robots.txt') return { allowed: true, rule: null, group: null };

    // The most specific name wins: "Googlebot-Image" beats "Googlebot", which beats "*".
    const wanted = agent.toLowerCase();
    const names = robots.groups.flatMap((group) => group.agents.map((name) => name.toLowerCase().split('/')[0].trim()));
    const best = names.filter((name) => name && name !== '*' && (wanted === name || wanted.startsWith(`${name}-`))).sort((a, b) => b.length - a.length)[0];
    const chosen = best ?? (names.includes('*') && !NEEDS_OWN_GROUP.includes(wanted) ? '*' : undefined);
    if (chosen === undefined) return { allowed: true, rule: null, group: null };

    // Groups for the same crawler are read as one. The longest matching path decides, and Allow wins a tie.
    const rules = robots.groups.filter((group) => group.agents.some((name) => name.toLowerCase().split('/')[0].trim() === chosen)).flatMap((group) => group.rules);
    const hit = rules
        .filter((rule) => matches(rule.path, path))
        .sort((a, b) => normalise(b.path).length - normalise(a.path).length || (a.type === 'allow' ? -1 : 1))[0];
    return { allowed: !hit || hit.type === 'allow', rule: hit ?? null, group: chosen };
}

export const CRAWLERS: [string, string][] = [
    ['Googlebot', 'Google Search'],
    ['Googlebot-Image', 'Google Images'],
    ['Mediapartners-Google', 'Google AdSense'],
    ['Bingbot', 'Bing and Copilot'],
    ['DuckDuckBot', 'DuckDuckGo'],
    ['Applebot', 'Siri and Spotlight'],
    ['Google-Extended', 'Training Gemini'],
    ['GPTBot', 'Training ChatGPT'],
    ['OAI-SearchBot', 'ChatGPT search'],
    ['ClaudeBot', 'Training Claude'],
    ['PerplexityBot', 'Perplexity search'],
    ['CCBot', 'Common Crawl'],
    ['AhrefsBot', 'Ahrefs SEO tools'],
    ['SemrushBot', 'Semrush SEO tools'],
];
