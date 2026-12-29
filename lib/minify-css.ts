/**
 * Shrinks CSS without changing what it means: comments, spaces and long ways of writing the same value go,
 * but every rule stays where it was. Popular minifiers silently drop newer syntax such as nested rules, this one can't.
 */

const isName = (char = '') => /[\w%-]|[^\x00-\x7f]/.test(char);
const ZERO = /^(?:margin|padding|inset|border-radius|border-width|top|right|bottom|left|gap|row-gap|column-gap|outline-width|outline-offset|text-indent|letter-spacing)(?:-|$)/;
const SIDES = /^(?:margin|padding|inset|border-radius|border-width|border-color|border-style)$/;

/** A stretch of characters that need no special care. */
const PLAIN = /[^\\/"'uU;{}()[\]]+/y;

interface Piece {
    text: string;
    /** Strings and addresses are copied letter by letter. */
    exact: boolean;
}

export class CssError extends Error {
    constructor(css: string, at: number, message: string) {
        const lines = css.slice(0, at).split('\n');
        super(`Line ${lines.length}, column ${lines[lines.length - 1].length + 1}: ${message}`);
    }
}

export function minifyCss(css: string, inline = false): string {
    let at = 0;
    const fail = (position: number, message: string): never => { throw new CssError(css, position, message); };

    /** Reads one string, comment or address that starts here, or returns nothing. */
    const readExact = (): { text: string; comment: boolean } | null => {
        const start = at;
        const char = css[at];
        if (char === '/' && css[at + 1] === '*') {
            const end = css.indexOf('*/', at + 2);
            if (end < 0) fail(start, 'this comment is never closed with */.');
            at = end + 2;
            return { text: css.slice(start, at), comment: true };
        }
        if (char === '"' || char === '\'') {
            at++;
            while (css[at] !== char) {
                if (at >= css.length || css[at] === '\n') fail(start, `this text starts with ${char} but never ends.`);
                at += css[at] === '\\' ? 2 : 1;
            }
            return { text: css.slice(start, ++at), comment: false };
        }
        const address = char === 'u' || char === 'U' ? /^url\(\s*(?!["'\s])/i.exec(css.slice(at, at + 40)) : null;
        if (address && !isName(css[at - 1])) {
            const end = css.indexOf(')', at);
            if (end < 0) fail(start, 'this address is never closed with ).');
            at = end + 1;
            return { text: `url(${css.slice(start + address[0].length, end).trim()})`, comment: false };
        }
        return null;
    };

    /** Reads up to the character that ends a declaration, a rule header or a block. */
    const readPart = (blocksInside: boolean): { pieces: Piece[]; end: string; start: number } => {
        const pieces: Piece[] = [];
        const open: { char: string; at: number }[] = [];
        const start = at;
        const add = (text: string, exact: boolean) => {
            const last = pieces[pieces.length - 1];
            if (last && !last.exact && !exact) last.text += text;
            else pieces.push({ text, exact });
        };
        while (at < css.length) {
            PLAIN.lastIndex = at;
            const run = PLAIN.exec(css);
            if (run) { add(run[0], false); at += run[0].length; continue; }
            const before = css[at - 1];
            const exact = readExact();
            if (exact) {
                // A comment between two names keeps them apart. Everywhere else it can go.
                if (!exact.comment) add(exact.text, true);
                else if (isName(before) && isName(css[at])) add('/**/', true);
                continue;
            }
            const char = css[at];
            if (char === '\\') { add(css.slice(at, at + 2), true); at += 2; continue; }
            if (!open.length && (char === ';' || char === '}' || (char === '{' && !blocksInside))) break;
            if ('([{'.includes(char)) open.push({ char, at });
            else if (')]}'.includes(char)) {
                const last = open.pop();
                if (!last || '([{'.indexOf(last.char) !== ')]}'.indexOf(char)) fail(last ? last.at : at, last ? `this "${last.char}" is not closed.` : `there is one "${char}" too many.`);
            } else if (char === ';' && open[open.length - 1]?.char === '(') fail(open[open.length - 1].at, 'this "(" is not closed.');
            add(char, false);
            at++;
        }
        if (open.length) fail(open[open.length - 1].at, `this "${open[open.length - 1].char}" is not closed.`);
        return { pieces, end: css[at] ?? '', start };
    };

    const join = (pieces: Piece[], change: (text: string) => string) => pieces.map((piece) => (piece.exact ? piece.text : change(piece.text))).join('').trim();
    const squeeze = (text: string) => text.replace(/\s+/g, ' ').replace(/\s*,\s*/g, ',').replace(/([([]) /g, '$1').replace(/ ([)\]])/g, '$1');

    const header = (pieces: Piece[]) => {
        const isAt = pieces[0]?.text.trimStart().startsWith('@');
        return join(pieces, (text) => {
            const short = squeeze(text);
            if (isAt) return short.replace(/ ?(<=|>=|[<>]) ?/g, '$1').replace(/(\([\w-]+) ?: ?/g, '$1:');
            // The last rule leaves "2n + 1" readable to browsers and "a + b" just as clear.
            return short.replace(/ ?([>~+]) ?/g, '$1');
        });
    };

    const value = (name: string, pieces: Piece[]) => {
        let text = join(pieces, (part) => squeeze(part)
            .replace(/ ?! ?important/gi, '!important')
            .replace(/ ?\/ ?/g, '/')
            .replace(/(^|[\s(,/])([+-]?)0+(\.\d)/g, '$1$2$3')
            .replace(/#([0-9a-f]{3,8})\b/gi, (all, digits: string) => {
                const lower = digits.toLowerCase();
                return (lower.length === 6 || lower.length === 8) && /^(?:(.)\1)+$/.test(lower) ? `#${lower.replace(/(.)\1/g, '$1')}` : `#${lower}`;
            }));
        if (/[("']/.test(text)) return text;
        if (ZERO.test(name)) text = text.replace(/(^| )[+-]?0(?:px|em|rem|vh|vw|pt|cm|mm|in)(?= |!|$)/g, '$10');
        if (SIDES.test(name) && !text.includes('/')) {
            const [list, important] = text.split('!');
            const sides = list.split(' ');
            if (sides.length === 4 && sides[3] === sides[1]) sides.pop();
            if (sides.length === 3 && sides[2] === sides[0]) sides.pop();
            if (sides.length === 2 && sides[1] === sides[0]) sides.pop();
            text = sides.join(' ') + (important ? `!${important}` : '');
        }
        return text;
    };

    const block = (openedAt: number | null): string => {
        const out: string[] = [];
        // After a declaration comes a semicolon, but only when something follows it.
        let open = false;
        const push = (code: string, needsEnd: boolean) => {
            if (open) out.push(';');
            out.push(code);
            open = needsEnd;
        };
        while (true) {
            while (/\s/.test(css[at] ?? '') || css[at] === ';') at++;
            if (css.startsWith('<!--', at)) { at += 4; continue; }
            if (css.startsWith('-->', at)) { at += 3; continue; }
            if (css.startsWith('/*', at)) {
                const { text } = readExact()!;
                // Licence notes start with /*! and have to stay.
                if (text.startsWith('/*!')) push(text, false);
                continue;
            }
            if (at >= css.length) {
                if (openedAt !== null) fail(openedAt, 'this { is never closed with }.');
                // A line such as @import still needs its semicolon when it comes last.
                return out.join('') + (open && !inline ? ';' : '');
            }
            if (css[at] === '}') {
                if (openedAt === null) fail(at, 'there is one } too many.');
                at++;
                return out.join('');
            }
            if (css.startsWith('//', at)) fail(at, 'CSS has no // comments. This looks like Sass or Less, so turn it into CSS first.');
            const custom = css.startsWith('--', at) && /^--[^\s:{}]*\s*:/.test(css.slice(at, at + 200));
            const { pieces, end, start } = readPart(custom);
            if (end === '{') {
                const opened = at++;
                const inside = block(opened);
                const name = header(pieces);
                // A rule with nothing in it does nothing. An empty @layer does: it sets the order.
                if (!inside && !name.startsWith('@')) continue;
                push(`${name}{${inside}}`, false);
            } else if (pieces[0]?.text.startsWith('@')) {
                push(header(pieces), true);
            } else {
                const colon = pieces[0]?.exact ? -1 : pieces[0].text.indexOf(':');
                const shown = css.slice(start, at).trim().split('\n')[0].slice(0, 40);
                if (colon < 0) fail(start, openedAt === null && !inline ? `"${shown}" is not a complete rule. It needs a selector and { }.` : `"${shown}" has no colon between the name and the value.`);
                if (openedAt === null && !inline) fail(start, `"${shown}" is outside of any rule. Is there a } too many above it?`);
                const name = pieces[0].text.slice(0, colon).trim();
                const rest = [{ text: pieces[0].text.slice(colon + 1), exact: false }, ...pieces.slice(1)];
                if (!custom && !rest.some((piece) => piece.text.trim())) fail(start, `"${shown}" has no value.`);
                // Scripts can read custom properties, so only the spaces around them go. An empty one is allowed.
                push(custom ? `${name}:${join(rest, (text) => text) || ' '}` : `${name.toLowerCase()}:${value(name.toLowerCase(), rest)}`, true);
            }
        }
    };

    return block(null);
}
