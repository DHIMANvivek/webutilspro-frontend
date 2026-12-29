// What a passport holder needs to enter a country, from easiest to hardest.
export type Entry = 'free' | 'eta' | 'arrival' | 'evisa' | 'visa' | 'refused';
/** Entry rule and, for visa-free stays, the number of days. */
export type Rule = [Entry, number?];

export const ENTRIES: [Entry, string, string, string][] = [
    ['free', 'No visa', '#ffcc1a', 'Just go, with a valid passport.'],
    ['eta', 'Online registration', '#fff1b8', 'A short form before you fly, such as the US ESTA or the UK ETA.'],
    ['arrival', 'Visa on arrival', '#f0a05a', 'You get the visa at the airport or border.'],
    ['evisa', 'E-visa', '#a5d6ca', 'You apply online and wait for an answer before you travel.'],
    ['visa', 'Visa needed', '#417c70', 'You apply at an embassy or visa centre.'],
    ['refused', 'No entry', '#e5484d', 'Holders of this passport are not let in.'],
];

const WORDS: Record<string, Entry> = { 'visa free': 'free', eta: 'eta', 'visa on arrival': 'arrival', 'e-visa': 'evisa', 'visa required': 'visa', 'no admission': 'refused' };

/** Reads the table with one row per passport and one column per destination. */
export function readTable(csv: string) {
    const [head, ...lines] = csv.trim().split(/\r?\n/).map((line) => line.split(',').map((cell) => cell.trim()));
    const destinations = head.slice(1);
    return new Map(lines.map(([passport, ...cells]) => [passport, Object.fromEntries(cells.flatMap((cell, index): [string, Rule][] => {
        const rule: Rule | null = cell === '-1' ? null : /^\d+$/.test(cell) ? ['free', Number(cell)] : WORDS[cell] ? [WORDS[cell]] : null;
        return rule ? [[destinations[index], rule]] : [];
    }))]));
}

export type Rules = Record<string, Rule>;
const rank = (rule: Rule) => ENTRIES.findIndex(([entry]) => entry === rule[0]);

/** `either`: one person holds both passports. `both`: two people travel together. */
export function combine(first: Rules, second: Rules, own: [string, string], how: 'either' | 'both'): Rules {
    const home: Rule = ['free'];
    return Object.fromEntries([...new Set([...Object.keys(first), ...Object.keys(second)])].map((code) => {
        const a = first[code] ?? (code === own[0] ? home : ['visa'] as Rule);
        const b = second[code] ?? (code === own[1] ? home : ['visa'] as Rule);
        const [easy, hard] = rank(a) < rank(b) || (rank(a) === rank(b) && (a[1] ?? 999) >= (b[1] ?? 999)) ? [a, b] : [b, a];
        return [code, how === 'either' ? easy : hard];
    }));
}

/** Places you can go to without asking for a visa first. */
export const openDoors = (rules: Rules) => Object.values(rules).filter(([entry]) => entry === 'free' || entry === 'eta' || entry === 'arrival').length;
