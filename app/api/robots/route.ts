import { FetchProblem, problemResponse, readAddress, safeFetch, tooMany } from '@/lib/safe-fetch';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Google reads the first 500 KiB of a robots.txt file and ignores the rest. */
const LIMIT = 500 * 1024;

export async function GET(request: Request) {
    if (tooMany(request)) return Response.json({ error: 'That was a lot of files. Wait a minute and try again.' }, { status: 429 });
    try {
        const url = new URL('/robots.txt', readAddress(new URL(request.url).searchParams.get('url')));
        const { url: final, status, headers, body, cut } = await safeFetch(url, { maxBytes: LIMIT, headers: { accept: 'text/plain,*/*;q=0.5' } });
        if (status >= 500 || status === 429) throw new FetchProblem(`The server answered with error ${status}. Google then treats the whole website as blocked until it works again.`);
        if (status >= 400) throw new FetchProblem(`There is no robots.txt at ${final} (error ${status}). Without one, crawlers may visit every page.`);
        if (/html/i.test(headers['content-type'] ?? '') && /^\s*<(?:!doctype|html)/i.test(body)) throw new FetchProblem(`${final} shows a web page instead of a text file, so crawlers find no rules in it.`);
        return Response.json({ url: final, text: body, cut });
    } catch (error) {
        return problemResponse(error);
    }
}
