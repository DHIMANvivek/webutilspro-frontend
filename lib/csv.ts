export const SEPARATORS = [[',', 'Comma'], [';', 'Semicolon'], ['\t', 'Tab']] as const;

type Row = Record<string, unknown>;

const isRecord = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value);

/** { address: { city: 'Delhi' } } becomes { 'address.city': 'Delhi' }. Lists stay together as JSON. */
function flatten(value: Row, prefix = ''): Row {
    const flat: Row = {};
    for (const [key, item] of Object.entries(value)) {
        if (isRecord(item) && Object.keys(item).length) Object.assign(flat, flatten(item, `${prefix}${key}.`));
        else flat[prefix + key] = item;
    }
    return flat;
}

export function jsonToCsv(json: unknown, separator = ','): string {
    // Many APIs wrap the list: { "data": [ ... ] }. Use the list when there is exactly one.
    const lists = isRecord(json) ? Object.values(json).filter((value) => Array.isArray(value) && value.some(isRecord)) : [];
    const items: unknown[] = Array.isArray(json) ? json : lists.length === 1 ? (lists[0] as unknown[]) : [json];
    const rows = items.map((item) => (isRecord(item) ? flatten(item) : { value: item }));
    const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
    const cell = (value: unknown) => {
        const text = value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
        return text.includes(separator) || /["\r\n]|^\s|\s$/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    return [columns, ...rows.map((row) => columns.map((column) => row[column]))].map((line) => line.map(cell).join(separator)).join('\n');
}

export function parseCsv(text: string, separator: string): string[][] {
    const rows: string[][] = [];
    let row: string[] = [];
    let cell = '';
    let quoted = false;
    let quoteLine = 0;
    let line = 1;
    const input = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
    for (let i = 0; i < input.length; i++) {
        const char = input[i];
        if (char === '\n') line++;
        if (quoted) {
            if (char !== '"') cell += char;
            else if (input[i + 1] === '"') { cell += '"'; i++; }
            else quoted = false;
        } else if (char === '"' && cell === '') { quoted = true; quoteLine = line; }
        else if (char === separator) { row.push(cell); cell = ''; }
        else if (char === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
        else cell += char;
    }
    if (quoted) throw new Error(`Line ${quoteLine}: a quote (") is opened but never closed.`);
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((cells) => cells.some((value) => value !== ''));
}

/** Picks the separator that appears most in the first line, outside quotes. */
export function guessSeparator(text: string): string {
    const first = text.replace(/"(?:[^"]|"")*"/g, '').split('\n')[0];
    const count = (separator: string) => first.split(separator).length;
    return [',', ';', '\t', '|'].reduce((best, separator) => (count(separator) > count(best) ? separator : best));
}

/** Reads numbers, true, false and lists, but leaves 007, 1.10 and long IDs as text so nothing is lost. */
function typed(text: string): unknown {
    if (text === 'true' || text === 'false') return text === 'true';
    if (/^-?\d/.test(text) && String(Number(text)) === text) return Number(text);
    if (/^[[{]/.test(text)) {
        try { return JSON.parse(text); } catch { return text; }
    }
    return text;
}

export function csvToJson(text: string): Row[] {
    const [header, ...rows] = parseCsv(text, guessSeparator(text));
    return rows.map((cells, index) => {
        if (cells.length > header.length) throw new Error(`Row ${index + 2} has ${cells.length} values, but there are only ${header.length} column names.`);
        // Without a prototype, a column called __proto__ is only a column.
        const item: Row = Object.create(null);
        header.forEach((name, at) => {
            // "address.city" goes back into a nested object, unless a plain "address" column is in the way.
            const path = name.trim().split('.');
            let target: Row = item;
            for (const part of path.slice(0, -1)) {
                if (!isRecord(target[part])) target[part] = Object.create(null);
                target = target[part] as Row;
            }
            target[path[path.length - 1]] = typed(cells[at] ?? '');
        });
        return item;
    });
}
