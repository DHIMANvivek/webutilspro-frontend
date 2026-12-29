export type TimeUnit = 'auto' | 's' | 'ms' | 'us' | 'ns';

export const UNITS: [TimeUnit, string][] = [['auto', 'Work it out'], ['s', 'Seconds'], ['ms', 'Milliseconds'], ['us', 'Microseconds'], ['ns', 'Nanoseconds']];
const UNIT_NAMES = { s: 'seconds', ms: 'milliseconds', us: 'microseconds', ns: 'nanoseconds' };
const PER_MS = { s: 0.001, ms: 1, us: 1000, ns: 1_000_000 };

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const LIMIT = 8.64e15;

/** Browsers still report these places under their old names, and newer Linux systems no longer know all of those. */
const RENAMED: Record<string, string> = {
    'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Rangoon': 'Asia/Yangon', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Europe/Kiev': 'Europe/Kyiv',
    'America/Buenos_Aires': 'America/Argentina/Buenos_Aires', 'America/Catamarca': 'America/Argentina/Catamarca', 'America/Cordoba': 'America/Argentina/Cordoba', 'America/Jujuy': 'America/Argentina/Jujuy',
    'America/Mendoza': 'America/Argentina/Mendoza', 'America/Indianapolis': 'America/Indiana/Indianapolis', 'America/Louisville': 'America/Kentucky/Louisville', 'America/Godthab': 'America/Nuuk',
    'Atlantic/Faeroe': 'Atlantic/Faroe', 'Africa/Asmera': 'Africa/Asmara', 'Pacific/Enderbury': 'Pacific/Kanton', 'Pacific/Ponape': 'Pacific/Pohnpei', 'Pacific/Truk': 'Pacific/Chuuk',
};

/** The current name of a time zone, unless this browser is too old to know it. */
export function zoneName(zone: string) {
    const name = RENAMED[zone];
    if (!name) return zone;
    try { new Intl.DateTimeFormat('en', { timeZone: name }); return name; } catch { return zone; }
}

/** The reader's own time zone. */
export const localZone = () => zoneName(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');

/** What a clock in `zone` shows at this moment, as if it were UTC. */
function wallClock(time: number, zone: string) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
        timeZone: zone, hourCycle: 'h23', era: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    }).formatToParts(time).map(({ type, value }) => [type, value]));
    const wall = new Date(0);
    wall.setUTCFullYear(parts.era === 'BC' ? 1 - Number(parts.year) : Number(parts.year), Number(parts.month) - 1, Number(parts.day));
    wall.setUTCHours(Number(parts.hour), Number(parts.minute), Number(parts.second));
    return wall.getTime() + (((time % 1000) + 1000) % 1000);
}

/** Minutes ahead of UTC. */
export const offsetOf = (time: number, zone: string) => Math.round((wallClock(time, zone) - time) / 60_000);

/** Turns "what the clock shows" in a zone into the real moment. */
export function fromWallClock(wall: number, zone: string) {
    const guess = wall - offsetOf(wall, zone) * 60_000;
    // Close to a clock change the first guess can be an hour off, so correct it once.
    const better = wall - offsetOf(guess, zone) * 60_000;
    return wallClock(better, zone) === wall ? better : guess;
}

export interface TimeResult {
    time: number;
    /** How the input was understood. */
    note: string;
}

export function parseTime(input: string, unit: TimeUnit = 'auto', zone = 'UTC'): TimeResult | string {
    const text = input.trim().replace(/^["']|["']$/g, '');
    if (/^now$/i.test(text)) return { time: Date.now(), note: 'This moment' };

    if (/^[+-]?\d[\d_, ]*(?:\.\d+)?$/.test(text) && !/^\d{4}$/.test(text)) {
        const digits = text.replace(/[_, ]/g, '');
        const whole = digits.replace(/^[+-]/, '').replace(/\..*/, '').length;
        const used = unit === 'auto' ? (whole <= 11 ? 's' : whole <= 14 ? 'ms' : whole <= 17 ? 'us' : 'ns') : unit;
        const time = Number(digits) / PER_MS[used];
        if (Math.abs(time) > LIMIT) return `That is too far away for a calendar when read as ${UNIT_NAMES[used]}.`;
        return { time, note: unit === 'auto' ? `Read as ${UNIT_NAMES[used]}, because it has ${whole} ${whole === 1 ? 'digit' : 'digits'}` : `Read as ${UNIT_NAMES[used]}` };
    }

    const iso = text.match(/^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?(?:[T ,]+(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?)?\s*(Z|UTC|GMT|[+-]\d{2}:?\d{2})?$/i);
    const named = text.match(/^(?:[a-z]{3,9},?\s+)?(?:(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]{3})[a-z]*|([a-z]{3})[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?),?[\s-]+(\d{4})(?:[T ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(am|pm))?)?\s*(Z|UTC|GMT|[+-]\d{2}:?\d{2})?$/i);
    let year: number, month: number, day: number, hour = 0, minute = 0, second = 0, ms = 0, zoneText: string | undefined;
    if (iso) {
        [year, month, day, hour, minute, second] = [iso[1], iso[2], iso[3] ?? 1, iso[4] ?? 0, iso[5] ?? 0, iso[6] ?? 0].map(Number);
        ms = Number(`0.${iso[7] ?? 0}`) * 1000;
        zoneText = iso[8];
    } else if (named) {
        [year, day, hour, minute, second] = [named[5], named[1] ?? named[4], named[6] ?? 0, named[7] ?? 0, named[8] ?? 0].map(Number);
        month = MONTHS.indexOf((named[2] ?? named[3]).toLowerCase()) + 1;
        if (named[9]) hour = (hour % 12) + (/pm/i.test(named[9]) ? 12 : 0);
        zoneText = named[10];
    } else {
        // 03/04/2026 is 3 April in most of the world and March 4 in the USA. Guessing would be wrong half the time.
        if (/^\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/.test(text)) return 'Day or month first? Write the year first to be sure, for example 2026-12-29.';
        return 'Enter a number such as 1798761600, or a date such as 2027-01-01 09:30.';
    }

    const wall = Date.UTC(year, month - 1, day, hour, minute, second) + ms;
    const check = new Date(wall);
    if (month < 1 || month > 12 || check.getUTCDate() !== day || check.getUTCHours() !== hour || minute > 59 || second > 59) return 'That date or time doesn\'t exist. Check the day, the month and the hour.';
    if (zoneText) {
        const [, sign, hours, minutes] = zoneText.match(/([+-])(\d{2}):?(\d{2})/) ?? ['', '+', '0', '0'];
        return { time: wall - (sign === '-' ? -1 : 1) * (Number(hours) * 60 + Number(minutes)) * 60_000, note: `Read with the time zone it contains, ${zoneText.toUpperCase()}` };
    }
    return { time: fromWallClock(wall, zone), note: `Read as a time in ${zone.replace(/_/g, ' ')}` };
}

export function formatOffset(minutes: number) {
    const size = Math.abs(minutes);
    return `${minutes < 0 ? '-' : '+'}${String(Math.floor(size / 60)).padStart(2, '0')}:${String(size % 60).padStart(2, '0')}`;
}

/** 2026-12-29T10:30:00+05:30 */
export function isoIn(time: number, zone: string) {
    const wall = new Date(wallClock(time, zone)).toISOString();
    return wall.replace('.000Z', 'Z').replace('Z', formatOffset(offsetOf(time, zone)));
}

export function ago(time: number, now: number) {
    const seconds = Math.round((time - now) / 1000);
    const size = Math.abs(seconds);
    if (size < 1) return 'now';
    const units: [number, Intl.RelativeTimeFormatUnit][] = [[31_557_600, 'year'], [2_629_800, 'month'], [86_400, 'day'], [3600, 'hour'], [60, 'minute'], [1, 'second']];
    const [length, name] = units.find(([limit]) => size >= limit)!;
    return new Intl.RelativeTimeFormat('en', { numeric: 'always' }).format(Math.trunc(seconds / length), name);
}
