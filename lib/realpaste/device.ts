export interface Device {
    kind: 'phone' | 'computer';
    name: string;
}

export function thisDevice(): Device {
    const agent = navigator.userAgent;
    // An iPad calls itself a Mac. Only its touch screen gives it away.
    if (/iPad/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)) return { kind: 'phone', name: 'iPad' };
    if (/iPhone/.test(agent)) return { kind: 'phone', name: 'iPhone' };
    if (/Android/.test(agent)) return { kind: 'phone', name: /Mobile/.test(agent) ? 'Android phone' : 'Android tablet' };
    const system = /Windows/.test(agent) ? 'Windows computer' : /Macintosh/.test(agent) ? 'Mac' : /CrOS/.test(agent) ? 'Chromebook' : /Linux/.test(agent) ? 'Linux computer' : 'computer';
    return { kind: 'computer', name: system };
}

/** What the other side says about itself is only used when it makes sense. */
export function readDevice(input: unknown): Device {
    const { kind, name } = (input ?? {}) as Partial<Device>;
    return { kind: kind === 'phone' ? 'phone' : 'computer', name: typeof name === 'string' && name ? name.slice(0, 30) : 'other device' };
}
