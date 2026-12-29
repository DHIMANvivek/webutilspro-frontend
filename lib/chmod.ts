export const WHO = ['Owner', 'Group', 'Everyone else'] as const;
export const ACTIONS = [['Read', 4], ['Write', 2], ['Run', 1]] as const;

/** A mode is kept as one number: 0o755, or 0o4755 with the setuid bit. */
export function parseMode(text: string): number | null {
    const input = text.trim();
    if (/^0?[0-7]{3,4}$/.test(input)) return parseInt(input.slice(-4), 8);
    // As printed by ls -l, with or without the file type in front.
    const letters = input.match(/^[-dlbcps]?([r-][w-][xsS-])([r-][w-][xsS-])([r-][w-][xtT-])[.+@]?$/);
    if (!letters) return null;
    return letters.slice(1).reduce((mode, part, i) => {
        const bits = (part[0] === 'r' ? 4 : 0) + (part[1] === 'w' ? 2 : 0) + (/[xst]/.test(part[2]) ? 1 : 0);
        return mode | (bits << (6 - i * 3)) | (/[sStT]/.test(part[2]) ? 0o4000 >> i : 0);
    }, 0);
}

export const toOctal = (mode: number) => mode.toString(8).padStart(3, '0');

export function toLetters(mode: number) {
    return [0, 1, 2].map((i) => {
        const bits = (mode >> (6 - i * 3)) & 7;
        const special = mode & (0o4000 >> i);
        const mark = i === 2 ? 't' : 's';
        return (bits & 4 ? 'r' : '-') + (bits & 2 ? 'w' : '-') + (special ? (bits & 1 ? mark : mark.toUpperCase()) : bits & 1 ? 'x' : '-');
    }).join('');
}

/** u=rwx,g=rx,o=rx */
export function toSymbols(mode: number) {
    return ['u', 'g', 'o'].map((who, i) => {
        const bits = (mode >> (6 - i * 3)) & 7;
        const special = mode & (0o4000 >> i) ? (i === 2 ? 't' : 's') : '';
        return `${who}=${bits & 4 ? 'r' : ''}${bits & 2 ? 'w' : ''}${bits & 1 ? 'x' : ''}${special}`;
    }).join(',');
}

const VERBS = ['read', 'change', 'run'];

export function describeMode(mode: number, folder = false) {
    const verbs = folder ? ['list', 'add and delete files in', 'open'] : VERBS;
    return WHO.map((who, i) => {
        const bits = (mode >> (6 - i * 3)) & 7;
        const can = verbs.filter((_, j) => bits & (4 >> j));
        const text = can.length > 1 ? `${can.slice(0, -1).join(', ')} and ${can[can.length - 1]}` : can[0];
        return { who, text: text ? `can ${text} it` : 'can do nothing with it' };
    });
}
