import dns from 'node:dns/promises';
import net from 'node:net';
import { FetchProblem, isPublicAddress, problemResponse, readAddress, tooMany } from '@/lib/safe-fetch';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const none = () => [] as string[];
const number = (value: unknown) => (value === undefined || value === 'nil' || value === null || Number.isNaN(Number(value)) ? null : Number(value));

/** City-level location and owner of an address, from GeoJS. It uses MaxMind's free GeoLite2 data. */
async function locate(ip: string) {
    const response = await fetch(`https://get.geojs.io/v1/ip/geo/${ip}.json`, { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.json();
    // Without a city, the point is only the middle of the country.
    const exact = Boolean(data.city);
    return { city: data.city ?? null, country: data.country_code ?? null, latitude: exact ? number(data.latitude) : null, longitude: exact ? number(data.longitude) : null, network: data.organization_name && data.organization_name !== 'Unknown' ? data.organization_name : null, asn: data.asn ?? null };
}

/** The name servers belong to the registered domain, so walk up from www.shop.example.com to example.com. */
async function nameServers(host: string) {
    const parts = host.split('.');
    for (let from = 0; from < parts.length - 1; from += 1) {
        const found = await dns.resolveNs(parts.slice(from).join('.')).catch(none);
        if (found.length) return found.sort();
    }
    return [];
}

export async function GET(request: Request) {
    if (tooMany(request)) return Response.json({ error: 'That was a lot of websites. Wait a minute and try again.' }, { status: 429 });
    try {
        const host = readAddress(new URL(request.url).searchParams.get('domain')).hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
        const isIp = net.isIP(host) !== 0;
        const [v4, v6, names, mail] = isIp ? [net.isIPv4(host) ? [host] : [], net.isIPv6(host) ? [host] : [], [], []] : await Promise.all([
            dns.resolve4(host).catch(none), dns.resolve6(host).catch(none), nameServers(host),
            dns.resolveMx(host).then((all) => all.sort((a, b) => a.priority - b.priority).map(({ exchange }) => exchange).filter(Boolean)).catch(none),
        ]);
        const ip = v4[0] ?? v6[0];
        if (!ip) throw new FetchProblem('No server was found under that name. Check the spelling.');
        if (!isPublicAddress(ip)) throw new FetchProblem('That name points to a private network, so there is nothing to look up.');
        const [place, reverse] = await Promise.all([locate(ip).catch(() => null), dns.reverse(ip).catch(none)]);
        const header = (name: string) => request.headers.get(`x-vercel-ip-${name}`);
        const [latitude, longitude] = [number(header('latitude')), number(header('longitude'))];
        return Response.json({
            host, ip, v4, v6, names, mail, reverse: reverse[0] ?? null, place,
            // Only known on the live site, where the hosting works it out from the connection.
            you: latitude === null || longitude === null ? null : { latitude, longitude, city: header('city') ? decodeURIComponent(header('city')!) : null, country: header('country') },
        });
    } catch (error) {
        return problemResponse(error);
    }
}
