import { diffArrays, diffWordsWithSpace } from 'diff';

export interface DiffRow {
    kind: 'same' | 'added' | 'removed';
    /** Line numbers in the old and the new text. */
    from?: number;
    to?: number;
    /** The line in pieces. Marked pieces are the ones that differ. */
    parts: { text: string; marked: boolean }[];
}

export interface DiffOptions {
    ignoreCase: boolean;
    ignoreSpaces: boolean;
}

const split = (text: string) => (text ? text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n') : []);

export function compareTexts(before: string, after: string, { ignoreCase, ignoreSpaces }: DiffOptions): DiffRow[] {
    const key = (line: string) => {
        const text = ignoreSpaces ? line.replace(/\s+/g, ' ').trim() : line;
        return ignoreCase ? text.toLowerCase() : text;
    };
    const changes = diffArrays(split(before), split(after), { comparator: (a, b) => key(a) === key(b) });
    const rows: DiffRow[] = [];
    let from = 1, to = 1;
    const plain = (text: string) => [{ text, marked: false }];

    for (let i = 0; i < changes.length; i++) {
        const change = changes[i];
        const next = changes[i + 1];
        if (change.removed && next?.added) {
            // Pair up changed lines, so only the words that differ are marked.
            const removed: DiffRow[] = [], added: DiffRow[] = [];
            change.value.forEach((line, at) => {
                const partner = next.value[at];
                const words = partner === undefined ? [] : diffWordsWithSpace(line, partner, { ignoreCase });
                const shared = words.filter((word) => !word.added && !word.removed).reduce((sum, word) => sum + word.value.trim().length, 0);
                const similar = shared >= Math.max(line.trim().length, partner?.trim().length ?? 0) * 0.3 && shared > 0;
                removed.push({ kind: 'removed', from: from++, parts: similar ? words.filter((word) => !word.added).map((word) => ({ text: word.value, marked: !!word.removed })) : plain(line) });
                if (partner !== undefined) added.push({ kind: 'added', to: to++, parts: similar ? words.filter((word) => !word.removed).map((word) => ({ text: word.value, marked: !!word.added })) : plain(partner) });
            });
            next.value.slice(change.value.length).forEach((line) => added.push({ kind: 'added', to: to++, parts: plain(line) }));
            rows.push(...removed, ...added);
            i++;
        } else {
            change.value.forEach((line) => rows.push(
                change.added ? { kind: 'added', to: to++, parts: plain(line) }
                    : change.removed ? { kind: 'removed', from: from++, parts: plain(line) }
                    : { kind: 'same', from: from++, to: to++, parts: plain(line) },
            ));
        }
    }
    return rows;
}

/** Hides long stretches without changes, keeping three lines around each change. */
export function foldRows(rows: DiffRow[], context = 3): (DiffRow | { kind: 'fold'; count: number; at: number })[] {
    const near = rows.map((_, i) => rows.slice(Math.max(0, i - context), i + context + 1).some((row) => row.kind !== 'same'));
    const result: ReturnType<typeof foldRows> = [];
    for (let i = 0; i < rows.length; i++) {
        if (near[i]) { result.push(rows[i]); continue; }
        let end = i;
        while (end < rows.length && !near[end]) end++;
        if (end - i > 2) { result.push({ kind: 'fold', count: end - i, at: i }); i = end - 1; }
        else result.push(rows[i]);
    }
    return result;
}
