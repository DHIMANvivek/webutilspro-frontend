// Reads a five-field cron line, describes it in plain English and finds its next runs.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const FIELDS = [
    { name: 'minute', min: 0, max: 59 },
    { name: 'hour', min: 0, max: 23 },
    { name: 'day of month', min: 1, max: 31 },
    { name: 'month', min: 1, max: 12 },
    { name: 'day of week', min: 0, max: 7 },
];
const SHORTCUTS: Record<string, string> = {
    '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0',
    '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *',
};

export interface Cron {
    fields: string[];
    values: Set<number>[];
}

const toNumber = (text: string, index: number) => {
    const names = index === 3 ? MONTHS : index === 4 ? DAYS : null;
    const at = names?.findIndex((name) => name.slice(0, 3).toLowerCase() === text.toLowerCase()) ?? -1;
    return at >= 0 ? at + (index === 3 ? 1 : 0) : /^\d+$/.test(text) ? Number(text) : NaN;
};

/** Returns the parsed schedule, or a sentence saying which field is wrong. */
export function parseCron(input: string): Cron | string {
    const line = SHORTCUTS[input.trim().toLowerCase()] ?? input.trim();
    const fields = line.split(/\s+/);
    if (fields.length !== 5) return `A cron schedule has 5 fields. This one has ${fields.length}.`;

    const values: Set<number>[] = [];
    for (const [index, field] of fields.entries()) {
        const { name, min, max } = FIELDS[index];
        const set = new Set<number>();
        for (const part of field.split(',')) {
            const match = part.match(/^(\*|[\w]+(?:-[\w]+)?)(?:\/(\d+))?$/);
            if (!match) return `"${field}" isn't a valid ${name}.`;
            const [, range, step] = match;
            const [from, to] = range === '*'
                ? [min, index === 4 ? 6 : max]
                : range.includes('-') ? range.split('-').map((item) => toNumber(item, index)) : [toNumber(range, index), step ? max : toNumber(range, index)];
            if ([from, to].some((n) => Number.isNaN(n) || n < min || n > max) || from > to || step === '0') {
                return `"${part}" is outside the ${name} range, ${min} to ${max}.`;
            }
            for (let n = from; n <= to; n += Number(step ?? 1)) set.add(index === 4 ? n % 7 : n);
        }
        values.push(set);
    }
    return { fields, values };
}

const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
const two = (n: number) => String(n).padStart(2, '0');
const ordinal = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th'}`;

/** 1,2,3,4,5 becomes "Monday to Friday"; anything else is listed. */
function names(set: Set<number>, name: (n: number) => string) {
    const items = Array.from(set).sort((a, b) => a - b);
    const isRun = items.length > 2 && items.every((n, i) => !i || n === items[i - 1] + 1);
    return isRun ? `${name(items[0])} to ${name(items[items.length - 1])}` : list(items.map(name));
}

/** "from 09:00 to 17:59" for hours in a row, otherwise a list. */
function during(hours: Set<number>) {
    const items = Array.from(hours).sort((a, b) => a - b);
    const isRun = items.every((hour, i) => !i || hour === items[i - 1] + 1);
    return isRun ? `from ${two(items[0])}:00 to ${two(items[items.length - 1])}:59` : `in the hours that start at ${list(items.map((hour) => `${two(hour)}:00`))}`;
}

export function describeCron({ fields, values }: Cron): string {
    const [minute, , day, month, weekday] = fields;
    const [minutes, hours] = values;
    const step = (field: string) => Number(field.match(/^\*\/(\d+)$/)?.[1] ?? 0);
    const [everyMinutes, everyHours] = [step(minute), step(fields[1])];
    const past = `${list(Array.from(minutes).map(String))} ${minutes.size === 1 && minutes.has(1) ? 'minute' : 'minutes'} past`;
    const allDay = hours.size === 24;
    const inRow = hours.size > 2 && Array.from(hours).sort((a, b) => a - b).every((hour, i, all) => !i || hour === all[i - 1] + 1);
    let when: string;
    if (minutes.size === 60) when = `Every minute${allDay ? '' : ` ${during(hours)}`}`;
    // Counting starts again at every full hour, so */45 means minute 0 and 45. It doesn't mean every 45 minutes.
    else if (everyMinutes && 60 % everyMinutes && minutes.size < 5 && allDay) when = `At ${past} every hour`;
    else if (everyMinutes) when = `Every ${everyMinutes} minutes${60 % everyMinutes ? ', counted from each full hour' : ''}${allDay ? '' : ` ${during(hours)}`}`;
    else if (allDay) when = minutes.size === 1 && minutes.has(0) ? 'Every hour, on the hour' : `At ${past} every hour`;
    else if (everyHours && 24 % everyHours === 0 && minutes.size === 1) when = `Every ${everyHours} hours, ${minutes.has(0) ? 'on the hour' : `at ${past} the hour`}`;
    else if (inRow && (hours.size > 3 || minutes.size > 1)) {
        const all = Array.from(hours).sort((a, b) => a - b);
        when = `${minutes.size === 1 && minutes.has(0) ? 'Every hour' : `At ${past} each hour`} from ${two(all[0])}:00 to ${two(all[all.length - 1])}:00`;
    } else when = `At ${list(Array.from(hours).flatMap((h) => Array.from(minutes).map((m) => `${two(h)}:${two(m)}`)))}`;

    if (/^At \d\d:/.test(when) && [day, month, weekday].every((field) => field === '*')) return `${when}, every day`;

    const days = day !== '*' ? `on the ${names(values[2], ordinal)}` : '';
    const weekdays = weekday !== '*' && values[4].size < 7 ? names(values[4], (n) => DAYS[n]) : '';
    const both = days && weekdays ? `${days}${eitherDay(fields) ? ' or on ' : ', but only if it is a '}${weekdays}` : days || weekdays;
    const months = month !== '*' ? `in ${names(values[3], (n) => MONTHS[n - 1])}` : '';
    return [when, both, months].filter(Boolean).join(', ');
}

// When both day fields are limited, a day matches if either one does. A field that starts with * doesn't count as limited, even with a step.
const eitherDay = (fields: string[]) => !fields[2].startsWith('*') && !fields[4].startsWith('*');

/** The next `count` run times, for a computer on the reader's own time or on UTC. */
export function nextRuns({ fields, values }: Cron, count = 5, from = new Date(), utc = false): Date[] {
    const runs: Date[] = [];
    // Walk through what the clock on the wall shows, and turn it into a real moment at the end.
    const at = new Date(utc ? from.getTime() : Date.UTC(from.getFullYear(), from.getMonth(), from.getDate(), from.getHours(), from.getMinutes()));
    at.setUTCSeconds(0, 0);
    at.setUTCMinutes(at.getUTCMinutes() + 1);
    const either = eitherDay(fields);
    const limit = new Date(at).setUTCFullYear(at.getUTCFullYear() + 9);
    while (runs.length < count && at.getTime() < limit) {
        const dayOk = values[2].has(at.getUTCDate());
        const weekdayOk = values[4].has(at.getUTCDay());
        if (!values[3].has(at.getUTCMonth() + 1)) {
            at.setUTCMonth(at.getUTCMonth() + 1, 1);
            at.setUTCHours(0, 0);
        } else if (either ? !(dayOk || weekdayOk) : !(dayOk && weekdayOk)) {
            at.setUTCDate(at.getUTCDate() + 1);
            at.setUTCHours(0, 0);
        } else if (!values[1].has(at.getUTCHours())) {
            at.setUTCHours(at.getUTCHours() + 1, 0);
        } else {
            if (values[0].has(at.getUTCMinutes())) {
                const run = utc ? new Date(at) : new Date(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate(), at.getUTCHours(), at.getUTCMinutes());
                // When clocks jump forward, an hour of the wall clock never happens. Don't list it twice.
                if (!runs.length || run > runs[runs.length - 1]) runs.push(run);
            }
            at.setUTCMinutes(at.getUTCMinutes() + 1);
        }
    }
    return runs;
}
