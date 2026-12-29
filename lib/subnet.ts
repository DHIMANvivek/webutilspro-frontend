export interface Subnet {
    version: 4 | 6;
    prefix: number;
    /** All addresses are BigInt so that IPv4 and IPv6 share the same maths. */
    address: bigint;
    network: bigint;
    last: bigint;
    firstHost: bigint;
    lastHost: bigint;
    /** Addresses you can give to devices. */
    hosts: bigint;
    total: bigint;
}

export function parseIp(text: string): { version: 4 | 6; value: bigint } | null {
    const v4 = text.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (v4) {
        const parts = v4.slice(1).map(Number);
        return parts.every((part) => part <= 255) ? { version: 4, value: parts.reduce((sum, part) => sum * BigInt(256) + BigInt(part), BigInt(0)) } : null;
    }
    if (!text.includes(':') || !/^[0-9a-f:.]+$/i.test(text)) return null;
    // The last 32 bits may be written as IPv4: ::ffff:10.0.0.1
    const tail = text.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/);
    if (tail) {
        const inner = parseIp(tail[2]);
        if (!inner) return null;
        return parseIp(`${tail[1]}${(inner.value >> BigInt(16)).toString(16)}:${(inner.value & BigInt(0xffff)).toString(16)}`);
    }
    const halves = text.split('::');
    if (halves.length > 2) return null;
    const [left, right] = halves.map((half) => (half ? half.split(':') : []));
    const missing = 8 - left.length - (right?.length ?? 0);
    if (right ? missing < 1 : missing !== 0) return null;
    const groups = right ? [...left, ...Array(missing).fill('0'), ...right] : left;
    if (!groups.every((group) => /^[0-9a-f]{1,4}$/i.test(group))) return null;
    return { version: 6, value: groups.reduce((sum, group) => sum * BigInt(65536) + BigInt(parseInt(group, 16)), BigInt(0)) };
}

export function formatIp(value: bigint, version: 4 | 6): string {
    if (version === 4) return [24, 16, 8, 0].map((shift) => Number((value >> BigInt(shift)) & BigInt(255))).join('.');
    const groups = Array.from({ length: 8 }, (_, i) => Number((value >> BigInt(112 - i * 16)) & BigInt(0xffff)).toString(16));
    // The longest run of two or more zeros becomes ::
    let best = { start: -1, length: 1 };
    for (let i = 0; i < 8; i++) {
        let length = 0;
        while (groups[i + length] === '0') length++;
        if (length > best.length) best = { start: i, length };
    }
    return best.start < 0 ? groups.join(':') : `${groups.slice(0, best.start).join(':')}::${groups.slice(best.start + best.length).join(':')}`;
}

/** 255.255.252.0 becomes 22. Wildcard masks such as 0.0.3.255 work too. */
function maskToPrefix(text: string): number | null {
    const mask = parseIp(text);
    if (mask?.version !== 4) return null;
    const bits = mask.value.toString(2).padStart(32, '0');
    if (/^1*0*$/.test(bits)) return bits.replace(/0/g, '').length;
    return /^0*1*$/.test(bits) ? bits.replace(/1/g, '').length : null;
}

/** Reads "10.0.0.0/22", "10.0.0.5 255.255.252.0" or a single address. Throws a sentence when it can't. */
export function parseSubnet(input: string): Subnet {
    const [ip, size] = input.trim().split(/\s*\/\s*|\s+/);
    const address = parseIp(ip ?? '');
    if (!address) throw new Error(`"${ip}" isn't an IP address. Each part of an IPv4 address goes from 0 to 255.`);
    const bits = address.version === 4 ? 32 : 128;
    const prefix = size === undefined ? bits : /^\d{1,3}$/.test(size) ? Number(size) : maskToPrefix(size);
    if (prefix === null) throw new Error(`"${size}" isn't a netmask. In a mask all the ones come before the zeros, as in 255.255.252.0.`);
    if (prefix > bits) throw new Error(`The number after the slash goes from 0 to ${bits}.`);
    return subnetOf(address.value, prefix, address.version);
}

export function subnetOf(address: bigint, prefix: number, version: 4 | 6): Subnet {
    const size = BigInt((version === 4 ? 32 : 128) - prefix);
    const total = BigInt(1) << size;
    const network = (address >> size) << size;
    const last = network + total - BigInt(1);
    // IPv4 keeps the first address for the network and the last for broadcast. /31 and /32 are the exceptions.
    const reserved = version === 4 && prefix < 31;
    return {
        version, prefix, address, network, last, total,
        firstHost: reserved ? network + BigInt(1) : network,
        lastHost: reserved ? last - BigInt(1) : last,
        hosts: reserved ? total - BigInt(2) : total,
    };
}

export const netmask = (prefix: number) => formatIp(((BigInt(1) << BigInt(prefix)) - BigInt(1)) << BigInt(32 - prefix), 4);
export const wildcard = (prefix: number) => formatIp((BigInt(1) << BigInt(32 - prefix)) - BigInt(1), 4);

const RANGES: [string, string][] = [
    ['10.0.0.0/8', 'Private network'], ['172.16.0.0/12', 'Private network'], ['192.168.0.0/16', 'Private network'],
    ['127.0.0.0/8', 'This computer (loopback)'], ['169.254.0.0/16', 'Link-local, given when no DHCP server answers'],
    ['100.64.0.0/10', 'Shared by internet providers (CGNAT)'], ['224.0.0.0/4', 'Multicast'], ['240.0.0.0/4', 'Reserved'], ['0.0.0.0/8', 'Reserved'],
    ['192.0.2.0/24', 'For examples in documentation'], ['198.51.100.0/24', 'For examples in documentation'], ['203.0.113.0/24', 'For examples in documentation'],
    ['198.18.0.0/15', 'For benchmark tests'],
    ['::1/128', 'This computer (loopback)'], ['fc00::/7', 'Private network (unique local)'], ['fe80::/10', 'Link-local'], ['ff00::/8', 'Multicast'], ['2001:db8::/32', 'For examples in documentation'],
];

export const contains = (outer: Subnet, inner: Subnet) => outer.version === inner.version && inner.network >= outer.network && inner.last <= outer.last;

export function kindOf(subnet: Subnet) {
    return RANGES.find(([range]) => contains(parseSubnet(range), subnet))?.[1] ?? 'Public internet';
}

/** Cuts a network into equal parts. Returns the first `limit` of them. */
export function splitSubnet(subnet: Subnet, prefix: number, limit = 256): Subnet[] {
    const count = BigInt(1) << BigInt(prefix - subnet.prefix);
    const step = BigInt(1) << BigInt((subnet.version === 4 ? 32 : 128) - prefix);
    const shown = count > BigInt(limit) ? limit : Number(count);
    return Array.from({ length: shown }, (_, i) => subnetOf(subnet.network + step * BigInt(i), prefix, subnet.version));
}
