import { NextResponse } from 'next/server';

type StoreItem = { id: number; name: string; tiny_image: string; price?: { final: number } };

export async function GET(request: Request) {
    const query = new URL(request.url).searchParams.get('q')?.trim().slice(0, 100);

    if (!query) {
        return NextResponse.json({ error: 'Query required' }, { status: 400 });
    }

    try {
        const res = await fetch(
            `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(query)}&l=english&cc=US`,
            { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) },
        );
        if (!res.ok) throw new Error(`Steam search returned ${res.status}`);

        const data: { items?: StoreItem[] } = await res.json();
        return NextResponse.json(
            (data.items ?? []).map((item) => ({
                id: item.id,
                name: item.name,
                // Some networks block the picture host that Steam names here. The big pictures already come from this one.
                image: item.tiny_image.replace(/^https?:\/\/[^/]+/, 'https://shared.fastly.steamstatic.com'),
                priced: Boolean(item.price),
            })),
        );
    } catch (error) {
        console.error('Steam search error:', error);
        return NextResponse.json({ error: 'Steam search is unavailable' }, { status: 502 });
    }
}
