import { randomBelow, shuffle } from './random';

export interface PasswordOptions {
    length: number;
    lower: boolean;
    upper: boolean;
    digits: boolean;
    symbols: boolean;
    /** Leaves out characters that look alike, such as l, 1 and I. */
    clear: boolean;
}

const SETS = { lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789', symbols: '!@#$%^&*()-_=+[]{};:,.?/' };

export function setsFor(options: PasswordOptions) {
    return (Object.keys(SETS) as (keyof typeof SETS)[]).filter((name) => options[name]).map((name) => (options.clear ? SETS[name].replace(/[lI1O0o|S5B8Z2]/g, '') : SETS[name]));
}

/** At least one character of every chosen kind, in random places. */
export function makePassword(options: PasswordOptions) {
    const sets = setsFor(options);
    if (!sets.length) return '';
    const pool = sets.join('');
    const pick = (text: string) => text[randomBelow(text.length)];
    const required = sets.slice(0, options.length).map(pick);
    return shuffle([...required, ...Array.from({ length: options.length - required.length }, () => pick(pool))]).join('');
}

const COMMON = new Set('123456 password 12345678 qwerty 123456789 12345 1234 111111 1234567 dragon 123123 baseball abc123 football monkey letmein shadow master 666666 qwertyuiop 123321 mustang 1234567890 michael 654321 superman 1qaz2wsx 7777777 121212 000000 qazwsx 123qwe killer trustno1 jordan jennifer zxcvbnm asdfgh hunter buster soccer harley batman andrew tigger sunshine iloveyou 2000 charlie robert thomas hockey ranger daniel starwars klaster 112233 george computer michelle jessica pepper 1111 zxcvbn 555555 11111111 131313 freedom 777777 pass maggie 159753 aaaaaa ginger princess joshua cheese amanda summer love ashley nicole chelsea biteme matthew access yankees 987654321 dallas austin thunder taylor matrix admin welcome secret login hello test guest root user changeme default passw0rd p@ssword p@ssw0rd qwerty123 password1 password123 admin123 letmein1 welcome1 iloveyou1 india123 pokemon naruto whatever samsung google apple internet flower lovely purple orange banana cookie chocolate family friends forever angel junior london paris spring autumn winter january december monday friday'.split(' '));
const RUNS = ['abcdefghijklmnopqrstuvwxyz', '01234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1qaz2wsx3edc4rfv'];

const unleet = (text: string) => text.toLowerCase().replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[$5]/g, 's').replace(/7/g, 't');

export interface Strength {
    /** How many guesses a clever attacker needs, as a power of 10. */
    guesses: number;
    reasons: string[];
}

/** Estimates guesses by taking the password apart into words, runs, years, repeats and random characters. */
export function measurePassword(password: string): Strength {
    const lower = password.toLowerCase();
    if (!password) return { guesses: 0, reasons: [] };
    if (COMMON.has(lower)) return { guesses: 2, reasons: ['It is one of the most used passwords in the world.'] };

    const reasons = new Set<string>();
    const taken = Array<boolean>(password.length).fill(false);
    let guesses = 0;
    const claim = (from: number, length: number, cost: number, reason: string) => {
        if (taken.slice(from, from + length).some(Boolean)) return;
        taken.fill(true, from, from + length);
        guesses += cost;
        reasons.add(reason);
    };

    // Longest first, so "sunshine" isn't read as "sun".
    const plain = unleet(password);
    for (const word of Array.from(COMMON).filter((item) => /[a-z]{4,}/.test(item)).sort((a, b) => b.length - a.length)) {
        const at = lower.includes(word) ? lower.indexOf(word) : plain.indexOf(word);
        if (at >= 0) claim(at, word.length, 2.7, `It contains the common word "${password.slice(at, at + word.length)}".`);
    }
    for (const run of RUNS) for (const line of [run, Array.from(run).reverse().join('')]) {
        for (let size = Math.min(line.length, password.length); size >= 4; size--) for (let i = 0; i + size <= line.length; i++) {
            const at = lower.indexOf(line.slice(i, i + size));
            if (at >= 0) claim(at, size, 2, `"${password.slice(at, at + size)}" is a row of neighbouring keys or letters.`);
        }
    }
    for (const match of Array.from(password.matchAll(/(?:19|20)\d\d/g))) claim(match.index!, 4, 2, `"${match[0]}" looks like a year.`);
    for (const match of Array.from(password.matchAll(/(.)\1{2,}/g))) claim(match.index!, match[0].length, 1.5, `"${match[0]}" repeats one character.`);
    for (const match of Array.from(password.matchAll(/(.{2,})\1+/g))) claim(match.index! + match[1].length, match[0].length - match[1].length, 0.5, `"${match[1]}" is repeated.`);

    const rest = Array.from(password).filter((_, i) => !taken[i]).join('');
    const size = (/[a-z]/.test(rest) ? 26 : 0) + (/[A-Z]/.test(rest) ? 26 : 0) + (/\d/.test(rest) ? 10 : 0) + (/[^A-Za-z0-9]/.test(rest) ? 33 : 0);
    guesses += rest.length * Math.log10(size || 1);
    // Only small letters in one block is probably a word that isn't on the short list here.
    if (/^[a-z]+$/i.test(rest) && rest.length >= 4 && rest.length <= 14 && rest === rest.toLowerCase()) {
        guesses = Math.min(guesses, 5 + (password.length - rest.length));
        reasons.add('If this is a word, a name or a place, it is in the lists that attackers try first.');
    }
    if (password.length < 10) reasons.add(`Only ${password.length} character${password.length === 1 ? '' : 's'}. Every extra one multiplies the work.`);
    return { guesses, reasons: Array.from(reasons) };
}

/** A stolen, badly protected password list can be tested at about 100 billion tries a second. */
export const FAST = 11;
/** A website that uses bcrypt or Argon2 slows that down to roughly 10,000 a second. */
export const SLOW = 4;

export function timeToGuess(guesses: number, speed: number) {
    // On average half of all tries are needed.
    const seconds = 10 ** (guesses - speed) / 2;
    if (seconds < 1) return 'less than a second';
    const units: [number, string][] = [[31_557_600, 'year'], [2_629_800, 'month'], [86_400, 'day'], [3600, 'hour'], [60, 'minute'], [1, 'second']];
    const [size, name] = units.find(([length]) => seconds >= length)!;
    const count = seconds / size;
    if (name === 'year') {
        if (count > 1.4e10) return 'longer than the universe has existed';
        const [step, word] = ([[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']] as [number, string][]).find(([length]) => count >= length) ?? [1, ''];
        return `about ${Math.round(count / step)} ${word ? `${word} ` : ''}year${Math.round(count / step) === 1 && !word ? '' : 's'}`;
    }
    return `about ${Math.round(count)} ${name}${Math.round(count) === 1 ? '' : 's'}`;
}

/** Asks Have I Been Pwned how often a password appears in leaks. Only 5 of the 40 hash characters are sent. */
export async function countLeaks(password: string): Promise<number> {
    const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(password));
    const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
    const response = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, { headers: { 'Add-Padding': 'true' } });
    if (!response.ok) throw new Error('The leak list did not answer.');
    const line = (await response.text()).split('\n').find((item) => item.startsWith(hash.slice(5)));
    return line ? Number(line.split(':')[1]) : 0;
}
