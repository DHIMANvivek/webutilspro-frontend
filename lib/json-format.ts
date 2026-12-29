// Formats JSON without reading the values, because JSON.parse rounds long numbers and drops repeated names.

const isSpace = (char: string) => char === ' ' || char === '\n' || char === '\r' || char === '\t';

/** Where the string that starts at `at` ends, including its closing quote. */
function stringEnd(text: string, at: number) {
    let end = at + 1;
    while (end < text.length && text[end] !== '"') end += text[end] === '\\' ? 2 : 1;
    return end + 1;
}

/** Where a number, true, false or null ends. */
function wordEnd(text: string, at: number) {
    let end = at;
    while (end < text.length && !isSpace(text[end]) && !',:]}'.includes(text[end])) end++;
    return end;
}

/** Writes valid JSON with this indentation, or on one line when it is empty. Every value is copied as it stands. */
export function formatJson(text: string, indent: string) {
    const out: string[] = [];
    let depth = 0;
    let at = 0;
    const line = () => (indent ? `\n${indent.repeat(depth)}` : '');
    while (at < text.length) {
        const char = text[at];
        if (isSpace(char)) at++;
        else if (char === '"') {
            const end = stringEnd(text, at);
            out.push(text.slice(at, end));
            at = end;
        } else if (char === '{' || char === '[') {
            at++;
            while (isSpace(text[at])) at++;
            if (text[at] === '}' || text[at] === ']') out.push(char, text[at++]);
            else { depth++; out.push(char, line()); }
        } else if (char === '}' || char === ']') {
            depth--;
            out.push(line(), char);
            at++;
        } else if (char === ',') {
            out.push(',', line());
            at++;
        } else if (char === ':') {
            out.push(indent ? ': ' : ':');
            at++;
        } else {
            const end = wordEnd(text, at);
            out.push(text.slice(at, end));
            at = end;
        }
    }
    return out.join('');
}

/** True for a whole number that comes out different after a program has read and written it. */
function losesDigits(number: string) {
    const value = Number(number);
    if (!Number.isFinite(value)) return true;
    return /^-?\d{16,}$/.test(number) && BigInt(number) !== BigInt(value);
}

export interface JsonWarning { line: number; message: string }

/** Things that are allowed in JSON, but that programs read in a way few people expect. */
export function jsonWarnings(text: string): JsonWarning[] {
    const warnings: JsonWarning[] = [];
    const open: (Map<string, number> | null)[] = [];
    let line = 1;
    for (let at = 0; at < text.length;) {
        const char = text[at];
        if (char === '\n') { line++; at++; }
        else if (char === '"') {
            const end = stringEnd(text, at);
            let next = end;
            while (isSpace(text[next])) next++;
            const names = open[open.length - 1];
            if (text[next] === ':' && names) {
                const name = JSON.parse(text.slice(at, end)) as string;
                if (names.has(name)) warnings.push({ line, message: `"${name}" is here twice, first on line ${names.get(name)}. Most programs only see the last one.` });
                else names.set(name, line);
            }
            at = end;
        } else if (char === '{' || char === '[') { open.push(char === '{' ? new Map() : null); at++; }
        else if (char === '}' || char === ']') { open.pop(); at++; }
        else if (char === '-' || (char >= '0' && char <= '9')) {
            const end = wordEnd(text, at);
            const number = text.slice(at, end);
            if (losesDigits(number)) {
                warnings.push({ line, message: Number.isFinite(Number(number)) ? `${number} is too long for JavaScript and many other programs, which read it as ${Number(number)}. In quotes, it stays as it is.` : `${number} is too large for a normal number. JavaScript reads it as Infinity.` });
            }
            at = end;
        } else at++;
    }
    return warnings;
}

/** Like JSON.parse, but whole numbers that would lose digits become text. */
export function parseExact(text: string): unknown {
    let out = '';
    let from = 0;
    for (let at = 0; at < text.length;) {
        const char = text[at];
        if (char === '"') at = stringEnd(text, at);
        else if (char === '-' || (char >= '0' && char <= '9')) {
            const end = wordEnd(text, at);
            const number = text.slice(at, end);
            if (losesDigits(number)) { out += text.slice(from, at) + `"${number}"`; from = end; }
            at = end;
        } else at++;
    }
    return JSON.parse(out + text.slice(from));
}
