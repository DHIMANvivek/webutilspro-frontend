import { NextResponse } from 'next/server';
import { openDoors, readTable } from '@/lib/visa';

export const dynamic = 'force-dynamic';

// The maintained successor of ilyankou/passport-index-dataset, which stopped in January 2025. MIT licence.
const SOURCE = 'https://raw.githubusercontent.com/imorte/passport-index-data/main';
const load = async (file: string) => {
    const response = await fetch(`${SOURCE}/${file}`, { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`${file}: ${response.status}`);
    return response.text();
};

export async function GET(request: Request) {
    const code = new URL(request.url).searchParams.get('code')?.toUpperCase();
    try {
        const table = readTable(await load('passport-index-matrix-iso2.csv'));
        if (code) {
            const rules = table.get(code);
            if (!rules) return NextResponse.json({ error: 'There is no data for this passport.' }, { status: 404 });
            return NextResponse.json({ rules }, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' } });
        }
        const updated = await load('README.md').then((text) => text.match(/Last updated: \**([^*\n]+?)\**\.?\s*$/m)?.[1] ?? null).catch(() => null);
        const doors = Object.fromEntries([...table].map(([passport, rules]) => [passport, openDoors(rules)]));
        return NextResponse.json({ doors, updated, here: request.headers.get('x-vercel-ip-country') }, { headers: { 'Cache-Control': 'private, max-age=3600' } });
    } catch (error) {
        console.error('Visa data:', error);
        return NextResponse.json({ error: 'The visa data could not be loaded. Try again in a moment.' }, { status: 502 });
    }
}
