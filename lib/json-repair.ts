// A forgiving JSON reader. It accepts almost-JSON, writes real JSON, and says what it had to change.
import { parseExact } from './json-format';

export interface JsonFix {
    line: number;
    column: number;
    message: string;
}

export interface JsonRepair {
    ok: boolean;
    /** Valid JSON, indented by two spaces. Empty when nothing could be read. */
    text: string;
    fixes: JsonFix[];
}

type Node =
    | { kind: 'object'; entries: [string, Node][] }
    | { kind: 'array'; items: Node[] }
    | { kind: 'raw'; text: string };

const QUOTES: Record<string, string> = { '"': '"', "'": "'", '`': '`', '“': '”', '”': '”', '‘': '’', '’': '’' };
const WORDS: Record<string, [string, string?]> = {
    true: ['true'], false: ['false'], null: ['null'],
    True: ['true', 'Python True became true'], TRUE: ['true', 'TRUE became true'],
    False: ['false', 'Python False became false'], FALSE: ['false', 'FALSE became false'],
    None: ['null', 'Python None became null'], NULL: ['null', 'NULL became null'], nil: ['null', 'nil became null'],
    undefined: ['null', 'undefined became null'], NaN: ['null', 'NaN became null, because JSON has no NaN'],
    Infinity: ['null', 'Infinity became null, because JSON has no Infinity'],
};
const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/;
const WHOLE = /^(?:-?\d[\d.eE+-]*|true|false|null)$/;
const MAX_DEPTH = 500;

const quote = (text: string) => JSON.stringify(text);
const short = (text: string) => (text.length > 24 ? `${text.slice(0, 22)}…` : text);

class Reader {
    pos = 0;
    depth = 0;
    /** How many of the open levels are lists. */
    lists = 0;
    /** How many Name(…) wrappers we are inside. */
    calls = 0;
    fixes: JsonFix[] = [];

    constructor(readonly src: string) {}

    note(message: string, at = this.pos) {
        const before = this.src.slice(0, at);
        const line = before.split('\n').length;
        const column = at - before.lastIndexOf('\n');
        const last = this.fixes[this.fixes.length - 1];
        if (last?.message === message && last.line === line) return;
        this.fixes.push({ line, column, message });
    }

    get char() { return this.src[this.pos]; }
    get done() { return this.pos >= this.src.length; }

    /** Skips spaces and comments. */
    space() {
        for (;;) {
            while (!this.done && /[\s\uFEFF\u200B]/.test(this.char)) this.pos++;
            const two = this.src.substr(this.pos, 2);
            const start = this.pos;
            if (two === '//' || this.char === '#') {
                const end = this.src.indexOf('\n', this.pos);
                this.pos = end < 0 ? this.src.length : end;
            } else if (two === '/*') {
                const end = this.src.indexOf('*/', this.pos + 2);
                this.pos = end < 0 ? this.src.length : end + 2;
            } else return;
            this.note('Comment removed', start);
        }
    }

    /** The next character that isn't a space, without moving. */
    peek(from: number) {
        let i = from;
        while (i < this.src.length && /\s/.test(this.src[i])) i++;
        return { char: this.src[i], index: i, newline: this.src.slice(from, i).includes('\n') };
    }

    /** Is the quote at `at` the end of the string, or a stray quote inside it? `inner` counts the stray ones so far. */
    closes(at: number, close: string, inner: number) {
        const next = this.peek(at + 1);
        if (next.char === undefined || ',:}]'.includes(next.char)) return true;
        if (next.newline) return true;
        // Two quotes in a row, as in "say "hi"": the second one ends the string.
        if (next.index === at + 1 && next.char === close) {
            const after = this.peek(at + 2);
            return !(after.char === undefined || after.newline || ',:}]'.includes(after.char));
        }
        if (next.char in QUOTES || '{[/#'.includes(next.char)) return true;
        if (this.src.startsWith('=>', next.index) || next.char === ')' || next.char === ';') return true;
        if (next.char === '+' && this.peek(next.index + 1).char in QUOTES) return true;
        // A letter follows. An opening quote stands before a word, and the one after it belongs to the text too.
        const lineEnd = this.src.indexOf('\n', at);
        const rest = this.src.slice(at + 1, lineEnd < 0 ? undefined : lineEnd);
        const partOfText = inner % 2 === 1 || (/[\s(]/.test(this.src[at - 1]) && /\w/.test(this.src[at + 1]));
        if (!partOfText && /^\s*[\w$-]+\s*:/.test(rest)) return true;
        // If a later quote on this line ends the string properly, this one was inside it.
        for (let i = rest.indexOf(close); i >= 0; i = rest.indexOf(close, i + 1)) {
            const after = this.peek(at + 2 + i);
            if (after.char === undefined || ',}]'.includes(after.char) || after.newline) return false;
            if (after.char === ':') return true;
        }
        return !partOfText;
    }

    string(): string {
        const start = this.pos;
        const open = this.char;
        const close = QUOTES[open];
        if (open !== '"') this.note(open === "'" ? 'Single quotes became double quotes' : open === '`' ? 'Backticks became double quotes' : 'Curly quotes became straight quotes');
        this.pos++;
        let out = '';
        let inner = 0;
        for (;;) {
            if (this.done) {
                this.note('Text was cut off, so its closing quote was added', start);
                return out;
            }
            const c = this.char;
            if ((c === close || (open === '“' && c === '"')) && this.closes(this.pos, close, inner)) {
                this.pos++;
                return out;
            }
            if (c === close) {
                inner++;
                this.note('Quote inside the text was escaped');
            }
            if (c === '\\') {
                const next = this.src[this.pos + 1];
                const hex = this.src.substr(this.pos + 2, 4);
                if (next === undefined) {
                    this.pos++;
                } else if (next === 'u' && /^[\da-fA-F]{4}$/.test(hex)) {
                    out += String.fromCharCode(parseInt(hex, 16));
                    this.pos += 6;
                } else if ('"\\/bfnrt'.includes(next)) {
                    out += { b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' }[next] ?? next;
                    this.pos += 2;
                } else if (next === 'x' && /^[\da-fA-F]{2}/.test(hex)) {
                    this.note('\\x escape rewritten');
                    out += String.fromCharCode(parseInt(hex.slice(0, 2), 16));
                    this.pos += 4;
                } else if (next in QUOTES || next === '\n') {
                    this.note(next === '\n' ? 'Line continuation joined up' : 'Unneeded backslash removed');
                    out += next === '\n' ? '' : next;
                    this.pos += 2;
                } else {
                    this.note('Single backslash doubled');
                    out += '\\';
                    this.pos++;
                }
                continue;
            }
            if (c === '\n' || c === '\r' || c === '\t') {
                // A bare key or value with no closing quote on its line: stop at the line end.
                if (c !== '\t' && this.endsAtLine(start)) {
                    this.note('Closing quote added');
                    return out.replace(/,\s*$/, () => { this.pos = this.src.lastIndexOf(',', this.pos); return ''; });
                }
                this.note(c === '\t' ? 'Tab inside text was escaped' : 'Line break inside text was escaped');
            }
            out += c;
            this.pos++;
        }
    }

    /** True when the string starting at `start` never closes on its own line but the next line starts a new item. */
    endsAtLine(start: number) {
        const next = this.src.slice(this.pos).match(/^[\r\n\s]*(["'“}\]]|[\w$]+\s*:)/);
        const quotesLeft = this.src.slice(this.pos).split(this.src[start] === '“' ? '”' : this.src[start]).length - 1;
        return Boolean(next) && (next![1].endsWith(':') || '}]'.includes(next![1]) || quotesLeft % 2 === 0);
    }

    value(): Node {
        this.space();
        const c = this.char;
        if (c === '{') return this.object();
        if (c === '[') return this.array();
        if (c in QUOTES) return this.joined();
        return this.word();
    }

    /** A string, plus any "a" + "b" joins. */
    joined(): Node {
        let text = this.string();
        for (;;) {
            const next = this.peek(this.pos);
            const after = next.char === '+' ? this.peek(next.index + 1) : null;
            if (!after || !(after.char in QUOTES)) return { kind: 'raw', text: quote(text) };
            this.note('Joined text into one string', next.index);
            this.pos = after.index;
            text += this.string();
        }
    }

    /** true, 12, None, or text somebody forgot to quote. */
    word(): Node {
        const start = this.pos;
        const call = this.src.slice(start).match(/^(new\s+)?[A-Za-z_$][\w$.]*\s*\(/);
        if (call) {
            this.pos += call[0].length;
            this.note(`${call[0].replace(/\s*\($/, '')}(…) unwrapped`, start);
            this.calls++;
            this.space();
            const inner = this.char === ')' ? { kind: 'raw' as const, text: 'null' } : this.value();
            this.space();
            while (!this.done && this.char === ',') { this.pos++; this.value(); this.space(); }
            this.calls--;
            if (this.char === ')') this.pos++;
            if (this.char === ';') this.pos++;
            return inner;
        }
        while (!this.done && !/[,\]}\n\r]/.test(this.char)) {
            if (this.char === ')' && this.calls) break;
            if (this.src.startsWith('//', this.pos) && this.src[this.pos - 1] !== ':') break;
            if (this.src.startsWith('/*', this.pos)) break;
            if (this.char === ';' && WHOLE.test(this.src.slice(start, this.pos))) break;
            // 7 "ok": true  or  1 2 3: the comma is missing, this isn't one long piece of text.
            if (/\s/.test(this.char)) {
                const sofar = this.src.slice(start, this.pos);
                const isWhole = NUMBER.test(sofar) || Object.prototype.hasOwnProperty.call(WORDS, sofar);
                if (isWhole && /^\s*(["'“{[]|-?\d|(true|false|null)\b|[\w$]+\s*:)/.test(this.src.slice(this.pos))) break;
            }
            this.pos++;
        }
        const text = this.src.slice(start, this.pos).trim().replace(/;$/, '');
        if (!text) {
            this.note('Missing value became null', start);
            return { kind: 'raw', text: 'null' };
        }
        const known = Object.prototype.hasOwnProperty.call(WORDS, text) ? WORDS[text] : undefined;
        if (known) {
            if (known[1]) this.note(known[1], start);
            return { kind: 'raw', text: known[0] };
        }
        if (NUMBER.test(text)) return { kind: 'raw', text };
        const plain = text.replace(/(?<=\d)_(?=\d)/g, '').replace(/^\+/, '').replace(/n$/, '');
        if (/^-?0[xob][\da-f]+$/i.test(plain)) {
            const negative = plain.startsWith('-');
            this.note(`${short(text)} written as an ordinary number`, start);
            return { kind: 'raw', text: (negative ? '-' : '') + BigInt(plain.replace('-', '')).toString() };
        }
        if (/^-?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(plain)) {
            const fixed = plain.replace(/^(-?)0+(?=\d)/, '$1').replace(/^(-?)\./, '$10.').replace(/\.(?=$|[eE])/, '');
            if (NUMBER.test(fixed)) {
                this.note(`Number ${short(text)} rewritten as ${short(fixed)}`, start);
                return { kind: 'raw', text: fixed };
            }
        }
        const cut = !this.done ? undefined : ['true', 'false', 'null'].find((word) => word.startsWith(text) && text.length > 1);
        if (cut) {
            this.note(`Cut-off "${text}" completed to ${cut}`, start);
            return { kind: 'raw', text: cut };
        }
        this.note(`Quotes added around ${short(text)}`, start);
        return { kind: 'raw', text: quote(text) };
    }

    key(): string {
        if (this.char in QUOTES) return this.string();
        const start = this.pos;
        const name = this.src.slice(start).match(/^[^\s:=,{}[\]"']+/)?.[0] ?? '';
        this.pos += name.length;
        if (name) this.note(`Quotes added around the key ${short(name)}`, start);
        return name;
    }

    /** Handles the gap between two items. Returns false at the end of the list. */
    separator(end: '}' | ']', previous: string) {
        this.space();
        if (this.char === ',') {
            const comma = this.pos;
            this.pos++;
            this.space();
            while (this.char === ',') {
                this.note('Extra comma removed');
                this.pos++;
                this.space();
            }
            if (this.char === end || (this.done && end)) {
                this.note(this.done ? 'Comma at the cut-off end removed' : 'Comma after the last item removed', comma);
            }
            return;
        }
        if (this.char === ';') {
            this.note('Semicolon became a comma');
            this.pos++;
            return;
        }
        if (!this.done && this.char !== end && !'}])'.includes(this.char)) this.note(`Comma missing after ${previous}`);
    }

    enter() {
        if (++this.depth > MAX_DEPTH) throw new Error('too deep');
    }

    object(): Node {
        this.enter();
        const start = this.pos++;
        const entries: [string, Node][] = [];
        for (;;) {
            this.space();
            if (this.char === '}') { this.pos++; break; }
            if (this.done || this.char === ']' || this.char === ')') {
                this.note('Closing } added', this.done ? start : this.pos);
                break;
            }
            if (this.char === ',') {
                this.note('Extra comma removed');
                this.pos++;
                continue;
            }
            if (this.src.startsWith('...', this.pos)) {
                this.note('… placeholder removed');
                this.pos += 3;
                continue;
            }
            const keyStart = this.pos;
            const key = this.key();
            if (this.pos === keyStart) {
                this.note(`Unexpected ${this.char} removed`);
                this.pos++;
                continue;
            }
            this.space();
            if (this.src.startsWith('=>', this.pos)) {
                this.note('=> became a colon');
                this.pos += 2;
            } else if (this.char === ':') {
                this.pos++;
            } else if (this.char === '=') {
                this.note('= became a colon');
                this.pos++;
            } else if (this.done) {
                this.note(`Cut-off key ${short(key)} left out`, keyStart);
                break;
            } else {
                this.note(`Colon missing after ${short(key)}`);
            }
            this.space();
            if (this.done || this.char === ',' || this.char === '}') {
                this.note(`${short(key)} had no value, so it became null`);
                entries.push([quote(key), { kind: 'raw', text: 'null' }]);
            } else {
                entries.push([quote(key), this.value()]);
            }
            this.separator('}', short(lastWord(entries[entries.length - 1][1])));
        }
        this.depth--;
        return { kind: 'object', entries };
    }

    array(): Node {
        this.enter();
        this.lists++;
        const start = this.pos++;
        const items: Node[] = [];
        for (;;) {
            this.space();
            if (this.char === ']') { this.pos++; break; }
            if (this.done || this.char === '}' || this.char === ')') {
                this.note('Closing ] added', this.done ? start : this.pos);
                break;
            }
            if (this.char === ',') {
                this.note('Extra comma removed');
                this.pos++;
                continue;
            }
            if (this.src.startsWith('...', this.pos)) {
                this.note('… placeholder removed');
                this.pos += 3;
                continue;
            }
            // [1, 2, "b": 3 inside an object: "b" is the object's next name, so the list ended before it.
            if (items.length && this.lists < this.depth && /^(["'“])(?:\\.|(?!\1)[^\\\n])*["'”]\s*:/.test(this.src.slice(this.pos, this.pos + 300))) {
                this.note('Closing ] added');
                break;
            }
            const before = this.pos;
            items.push(this.value());
            if (this.pos === before) this.pos++;
            this.separator(']', short(lastWord(items[items.length - 1])));
        }
        this.depth--;
        this.lists--;
        return { kind: 'array', items };
    }
}

const lastWord = (node: Node) => (node.kind === 'raw' ? node.text : node.kind === 'object' ? '}' : ']');

function write(node: Node, indent: string): string {
    if (node.kind === 'raw') return node.text;
    const inner = `${indent}  `;
    if (node.kind === 'array') {
        return node.items.length ? `[\n${node.items.map((item) => inner + write(item, inner)).join(',\n')}\n${indent}]` : '[]';
    }
    return node.entries.length ? `{\n${node.entries.map(([key, value]) => `${inner}${key}: ${write(value, inner)}`).join(',\n')}\n${indent}}` : '{}';
}

/** Strips what people paste around JSON: code fences, a sentence before it, escaped quotes. */
function unwrap(input: string, reader: (message: string) => void) {
    let text = input;
    const fence = text.match(/```[a-zA-Z0-9]*[ \t]*\r?\n?([\s\S]*?)(?:```|$)/);
    if (fence && /[[{]/.test(fence[1])) {
        // Blank lines stand in for what was removed, so line numbers still match what was pasted.
        text = '\n'.repeat(text.slice(0, fence.index! + fence[0].indexOf(fence[1])).split('\n').length - 1) + fence[1];
        reader('Code fence removed');
    }
    if (/^\s*[[{]\s*\\"/.test(text)) {
        text = text.replace(/\\(["\\/])/g, '$1');
        reader('Escaped quotes unescaped');
    }
    if (!text.includes('"') && /&quot;|&#34;/.test(text)) {
        text = text.replace(/&quot;|&#34;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        reader('HTML codes turned back into quotes');
    }
    return text;
}

export function repairJson(input: string): JsonRepair {
    const wrapped: string[] = [];
    const text = unwrap(input, (message) => wrapped.push(message));
    const reader = new Reader(text);
    reader.fixes = wrapped.map((message) => ({ line: 1, column: 1, message }));

    const start = text.search(/[[{]/);
    const lead = start < 0 ? '' : text.slice(0, start).replace(/\/\/.*|\/\*[\s\S]*?\*\/|#.*/g, '').trim();
    const isWrapper = /^(new\s+)?[\w$.]+\s*\($/.test(lead);
    if (start > 0 && lead && !isWrapper && !/^["'\d]/.test(lead)) {
        reader.note(/=$/.test(lead) ? 'Variable name before the JSON removed' : 'Text before the JSON removed', 0);
        reader.pos = start;
    }

    try {
        const nodes: Node[] = [];
        for (;;) {
            reader.space();
            if (reader.done) break;
            if (nodes.length && !/[[{]/.test(reader.char)) {
                const rest = text.slice(reader.pos).trim();
                if (!/^[,;]\s*[[{]/.test(rest)) {
                    if (!/^[;,)}\]]*$/.test(rest)) reader.note('Text after the JSON removed');
                    else reader.note(`Extra ${rest[0]} at the end removed`);
                    break;
                }
                reader.pos++;
                continue;
            }
            const before = reader.pos;
            nodes.push(reader.value());
            if (reader.pos === before) break;
        }
        if (!nodes.length) return { ok: false, text: '', fixes: [] };
        if (nodes.length > 1) reader.note(`${nodes.length} separate JSON values put in one list`, 0);
        reader.fixes.sort((a, b) => a.line - b.line || a.column - b.column);
        const root: Node = nodes.length > 1 ? { kind: 'array', items: nodes } : nodes[0];
        // A lone word is not a JSON document somebody wanted repaired.
        if (root.kind === 'raw' && start < 0 && reader.fixes.length) return { ok: false, text: '', fixes: reader.fixes };
        const out = write(root, '');
        JSON.parse(out);
        return { ok: true, text: out, fixes: reader.fixes };
    } catch {
        return { ok: false, text: '', fixes: reader.fixes };
    }
}

/** What each repair says about the text before it: the same finding, put as a mistake. */
const AS_PROBLEM: [RegExp, string][] = [
    [/^Comment removed$/, 'JSON has no comments'],
    [/^Single quotes became/, 'Text needs double quotes, not single ones'],
    [/^Backticks became/, 'Text needs double quotes, not backticks'],
    [/^Curly quotes became/, 'These quotes are curly. JSON needs straight ones: "'],
    [/^Text was cut off/, 'This text never ends. The closing quote is missing'],
    [/^Closing quote added$/, 'The closing quote is missing'],
    [/^Quote inside the text/, 'A quote inside the text needs a backslash before it: \\"'],
    [/^\\x escape/, 'JSON has no \\x codes. It writes them as \\u00…'],
    [/^Line continuation/, 'Text can’t go on in the next line with a backslash'],
    [/^Unneeded backslash/, 'This character must not have a backslash before it'],
    [/^Single backslash/, 'A backslash inside text has to be doubled: \\\\'],
    [/^Tab inside/, 'A tab inside text has to be written as \\t'],
    [/^Line break inside/, 'A line break inside text has to be written as \\n'],
    [/^Joined text/, 'JSON can’t join texts with +'],
    [/^(.+)\(…\) unwrapped$/, '$1(…) is code, not JSON'],
    [/^Missing value/, 'A value is missing here'],
    [/^NaN became/, 'JSON has no NaN. Write null'],
    [/^(undefined|Infinity) became/, 'JSON has no $1. Write null'],
    [/^(?:Python )?(\S+) became (true|false|null)$/, '$1 is written $2 in JSON'],
    [/^(.+) written as an ordinary number$/, '$1 is not a JSON number. Write it in the decimal system'],
    [/^Number (.+) rewritten as (.+)$/, '$1 is not a JSON number. Write $2, or put it in quotes'],
    [/^Cut-off "(.+)" completed/, 'The JSON ends in the middle of "$1"'],
    [/^Quotes added around the key (.+)$/, 'The name $1 needs double quotes'],
    [/^Quotes added around (.+)$/, '$1 needs double quotes'],
    [/^Extra comma removed$/, 'There is a comma too many'],
    [/^Comma at the cut-off end/, 'The JSON ends after a comma'],
    [/^Comma after the last item/, 'There must be no comma after the last item'],
    [/^Semicolon became/, 'A semicolon stands where a comma belongs'],
    [/^… placeholder/, 'Three dots are not JSON'],
    [/^Unexpected (.+) removed$/, '$1 doesn’t belong here'],
    [/^(=>?) became a colon$/, '$1 stands where a colon belongs'],
    [/^Cut-off key (.+) left out$/, 'The JSON ends in the middle of the name $1'],
    [/^(.+) had no value/, '$1 has no value'],
    [/^Code fence/, 'The ``` before the JSON are not part of it'],
    [/^Escaped quotes/, 'Every quote has a backslash before it. This JSON was inside another text'],
    [/^HTML codes/, 'The quotes are written as HTML codes, &quot;'],
    [/^Variable name/, 'There is a variable name before the JSON'],
    [/^Text before/, 'There is other text before the JSON'],
    [/^Text after/, 'There is other text after the JSON'],
    [/^Extra (.+) at the end/, 'There is an extra $1 at the end'],
    [/^(\d+) separate JSON values/, 'There are $1 separate JSON values. They need a list around them: [ … ]'],
];

/** The first thing wrong with a JSON text, in plain words. Null when it is valid. */
export function firstJsonProblem(input: string): JsonFix | null {
    try {
        JSON.parse(input);
        return null;
    } catch {
        const { fixes } = repairJson(input);
        const sign = ({ line, column }: JsonFix) => input.split('\n')[line - 1]?.[column - 1];
        // A bracket that is never closed counts from where it opens, but the mistake is usually further down.
        const neverClosed = (fix: JsonFix) => /^Closing [}\]] added$/.test(fix.message) && '{['.includes(sign(fix) ?? ' ');
        const fix = fixes.find((item) => !neverClosed(item)) ?? fixes[0];
        if (!input.trim()) return { line: 1, column: 1, message: 'There is no JSON here, only empty space' };
        if (input.startsWith('\ufeff')) return { line: 1, column: 1, message: 'An invisible sign, the byte order mark, stands before the JSON. Save the file as UTF-8 without BOM' };
        if (/^\s*<(?:!doctype|html|\?xml|head|body)/i.test(input)) return { line: 1, column: 1, message: 'This is a web page or XML, not JSON. A server often answers with one when something went wrong' };
        if (/^\s*\[object \w+\]\s*$/.test(input)) return { line: 1, column: 1, message: 'JavaScript writes this when an object is turned into plain text. Use JSON.stringify on the object first' };
        if (!fix) return { line: 1, column: 1, message: 'This is not JSON' };
        if (neverClosed(fix)) return { ...fix, message: `This ${sign(fix)} is never closed` };
        if (/^Closing (.) added$/.test(fix.message)) return { ...fix, message: fix.message.replace(/^Closing (.) added$/, 'A closing $1 is missing') };
        const rule = AS_PROBLEM.find(([pattern]) => pattern.test(fix.message));
        return rule ? { ...fix, message: fix.message.replace(new RegExp(`${rule[0].source.replace(/\$$/, '')}.*`, 's'), rule[1]) } : fix;
    }
}

/** Like JSON.parse, but the error says in words what is wrong and where, and very long numbers keep their digits as text. */
export function parseJson(text: string): unknown {
    const problem = firstJsonProblem(text);
    if (problem) throw new Error(`Line ${problem.line}: ${problem.message.replace(/\.$/, '')}. The JSON Repair tool can fix this.`);
    return parseExact(text);
}
