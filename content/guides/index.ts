import { readFile } from '@/lib/article';

export interface Guide {
    slug: string;
    title: string;
    description: string;
    lead: string;
    /** The one number worth remembering, and what it stands for. */
    finding: { value: string; label: string };
    /** The day the tests were run, as 2026-12-29. */
    date: string;
    /** A guide that compares published facts has a line "checked" in place of "date". It doesn't claim a test. */
    dated: 'Tested on' | 'Checked on';
    /** Ids of the tools the guide belongs to. */
    tools: string[];
    minutes: number;
    /** The headings, for the list of contents. */
    sections: { id: string; title: string }[];
    html: string;
}

const files = require.context('.', false, /^\.\/[\w-]+\.md$/);

/** The first three are also shown on the homepage. */
const ORDER = [
    'steam-price-groups',
    'security-headers-of-popular-sites',
    'missing-database-index',
    'ai-computer-control',
    'json-error-messages',
    'qr-code-damage-test',
    'jpeg-webp-avif',
    'weak-jwt-secrets',
    'minify-after-gzip',
    'url-encoding-table',
];

export const GUIDES: Guide[] = ORDER.map((slug) => {
    const { facts, text, html } = readFile(files(`./${slug}.md`));
    const [value, label] = facts.finding.split('|').map((part) => part.trim());
    return {
        slug, html, title: facts.title, description: facts.description, lead: facts.lead,
        date: facts.date ?? facts.checked, dated: facts.checked ? 'Checked on' : 'Tested on',
        finding: { value, label },
        tools: facts.tools.split(/\s*,\s*/),
        sections: Array.from(html.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g), ([, id, title]) => ({ id, title })),
        // Nobody reads tables and code word by word.
        minutes: Math.max(1, Math.round(text.replace(/^```[\s\S]*?^```|^\|.*$/gm, '').split(/\s+/).length / 200)),
    };
});

export const getGuide = (slug: string) => GUIDES.find((guide) => guide.slug === slug);

/** 2026-12-29 as "29 December 2026". */
export const longDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
