/** Splits text into words in a way that also works for O'Neil, e-mail and "naïve". */
const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;

/** A word with a capital inside, such as camelCase, counts as two for names in code. */
const parts = (text: string) => (text.replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2').replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2').match(WORD) ?? []).map((word) => word.toLowerCase().replace(/['’]/g, ''));
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
const perLine = (change: (line: string) => string) => (text: string) => text.split('\n').map((line) => (line.trim() ? change(line) : '')).join('\n');
const lines = (text: string) => text.split(/\r?\n/);

const SMALL = new Set(['a', 'an', 'the', 'and', 'but', 'or', 'nor', 'for', 'of', 'in', 'on', 'at', 'to', 'by', 'as', 'up', 'off', 'per', 'via', 'vs']);

function titleCase(text: string) {
    const words = text.toLowerCase().split(/(\s+)/);
    const last = words.length - 1;
    return words.map((word, i) => {
        const isEdge = i === 0 || i === last || /[.!?:]$/.test(words[i - 2] ?? '');
        return !isEdge && SMALL.has(word) ? word : word.replace(/[\p{L}]/u, (char) => char.toUpperCase());
    }).join('');
}

const sentenceCase = (text: string) => text.toLowerCase().replace(/(^\s*|[.!?]["”']?\s+|\n\s*)(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase()).replace(/\bi\b/g, 'I');

export const TEXT_ACTIONS: { id: string; label: string; group: string; run: (text: string) => string }[] = [
    { id: 'upper', label: 'UPPER CASE', group: 'Letters', run: (text) => text.toUpperCase() },
    { id: 'lower', label: 'lower case', group: 'Letters', run: (text) => text.toLowerCase() },
    { id: 'title', label: 'Title Case', group: 'Letters', run: perLine(titleCase) },
    { id: 'sentence', label: 'Sentence case', group: 'Letters', run: sentenceCase },
    { id: 'camel', label: 'camelCase', group: 'Names in code', run: perLine((line) => parts(line).map((word, i) => (i ? capital(word) : word)).join('')) },
    { id: 'pascal', label: 'PascalCase', group: 'Names in code', run: perLine((line) => parts(line).map(capital).join('')) },
    { id: 'snake', label: 'snake_case', group: 'Names in code', run: perLine((line) => parts(line).join('_')) },
    { id: 'kebab', label: 'kebab-case', group: 'Names in code', run: perLine((line) => parts(line).join('-')) },
    { id: 'constant', label: 'CONSTANT_CASE', group: 'Names in code', run: perLine((line) => parts(line).join('_').toUpperCase()) },
    { id: 'spaces', label: 'Remove extra spaces', group: 'Clean up', run: (text) => lines(text).map((line) => line.replace(/[^\S\n]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim() },
    { id: 'joined', label: 'Join broken lines', group: 'Clean up', run: (text) => text.replace(/\r/g, '').replace(/(\w)-\n(\w)/g, '$1$2').replace(/([^\n])\n(?=[^\n])/g, '$1 ').replace(/ {2,}/g, ' ') },
    { id: 'plain', label: 'Straighten quotes and dashes', group: 'Clean up', run: (text) => text.replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[\u00a0\u2009\u202f]/g, ' ').replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g, '') },
    { id: 'accents', label: 'Remove accents', group: 'Clean up', run: (text) => text.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC').replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/Ø/g, 'O').replace(/ł/g, 'l').replace(/Ł/g, 'L') },
    { id: 'blank', label: 'Remove empty lines', group: 'Lines', run: (text) => lines(text).filter((line) => line.trim()).join('\n') },
    { id: 'unique', label: 'Remove repeated lines', group: 'Lines', run: (text) => Array.from(new Set(lines(text))).join('\n') },
    { id: 'sort', label: 'Sort A to Z', group: 'Lines', run: (text) => lines(text).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })).join('\n') },
    { id: 'reverse', label: 'Turn the order around', group: 'Lines', run: (text) => lines(text).reverse().join('\n') },
    { id: 'number', label: 'Number the lines', group: 'Lines', run: (text) => lines(text).map((line, i) => `${i + 1}. ${line}`).join('\n') },
];

export interface TextStats {
    characters: number;
    noSpaces: number;
    words: number;
    sentences: number;
    paragraphs: number;
    lines: number;
    minutes: number;
}

const count = (text: string, granularity: 'grapheme' | 'word' | 'sentence') => {
    let total = 0;
    for (const part of Array.from(new Intl.Segmenter(undefined, { granularity }).segment(text))) {
        if (granularity === 'grapheme' || (granularity === 'word' ? part.isWordLike : /[\p{L}\p{N}]/u.test(part.segment))) total++;
    }
    return total;
};

export function measureText(text: string): TextStats {
    const hasSegmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl;
    // Chinese, Japanese and Thai have no spaces between words, so only the browser's own rules can count them.
    const words = hasSegmenter && /[\u3040-\u30ff\u3400-\u9fff\u0e00-\u0eff]/.test(text) ? count(text, 'word') : text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
    return {
        characters: hasSegmenter && text.length < 200_000 ? count(text, 'grapheme') : Array.from(text).length,
        noSpaces: hasSegmenter && text.length < 200_000 ? count(text.replace(/\s/g, ''), 'grapheme') : Array.from(text.replace(/\s/g, '')).length,
        words,
        sentences: hasSegmenter ? count(text, 'sentence') : (text.match(/[^.!?]+[.!?]*/g) ?? []).filter((part) => part.trim()).length,
        paragraphs: text.split(/\n\s*\n/).filter((part) => part.trim()).length,
        lines: text ? text.split('\n').length : 0,
        minutes: words / 230,
    };
}
