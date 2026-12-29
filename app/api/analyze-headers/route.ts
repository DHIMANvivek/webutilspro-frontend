import { problemResponse, readAddress, safeFetch, tooMany } from '@/lib/safe-fetch';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** What a browser asks for. Some websites answer other programs differently. */
const LIKE_A_BROWSER = { accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'accept-language': 'en-US,en;q=0.9' };

/** Follows http:// one step at a time to see whether it ends up on https://. */
async function upgrades(url: URL): Promise<boolean | null> {
    const plain = new URL('/', url);
    plain.protocol = 'http:';
    plain.port = '';
    try {
        return (await safeFetch(plain, { headers: LIKE_A_BROWSER, timeout: 6000, maxRedirects: 4 })).url.startsWith('https:');
    } catch {
        return null;
    }
}

export async function POST(request: Request) {
    if (tooMany(request)) return Response.json({ error: 'That was a lot of checks. Wait a minute and try again.' }, { status: 429 });
    try {
        const { url: input } = await request.json().catch(() => ({}));
        const url = readAddress(input);
        const [page, isUpgraded] = await Promise.all([safeFetch(url, { headers: LIKE_A_BROWSER }), url.port ? null : upgrades(url)]);
        const { url: final, status, headers, cookies, steps } = page;
        return Response.json({ url: final, status, headers, cookies, steps, upgrades: isUpgraded });
    } catch (error) {
        return problemResponse(error);
    }
}
