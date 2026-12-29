import { NextResponse } from 'next/server';
import { getGamePrices } from '@/lib/steam';

export async function GET(request: Request) {
    const id = new URL(request.url).searchParams.get('id');

    if (!id || !/^\d{1,10}$/.test(id)) {
        return NextResponse.json({ error: 'A numeric Steam app ID is required' }, { status: 400 });
    }

    try {
        return NextResponse.json(await getGamePrices(id));
    } catch (error) {
        console.error('Steam prices error:', error);
        return NextResponse.json({ error: 'Failed to fetch prices' }, { status: 502 });
    }
}
