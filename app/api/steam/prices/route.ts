import { NextResponse } from 'next/server';
import { getGameName, getGamePrices } from '@/lib/steam';

export async function GET(request: Request) {
    const params = new URL(request.url).searchParams;
    const id = params.get('id');

    if (!id || !/^\d{1,10}$/.test(id)) {
        return NextResponse.json({ error: 'A numeric Steam app ID is required' }, { status: 400 });
    }

    try {
        const [prices, name] = await Promise.all([getGamePrices(id), params.has('name') ? getGameName(id) : undefined]);
        return NextResponse.json({ ...prices, name });
    } catch (error) {
        console.error('Steam prices error:', error);
        return NextResponse.json({ error: 'Failed to fetch prices' }, { status: 502 });
    }
}
