// Places tables for a diagram: tables that others point to stand on the left.
import type { Schema, Table } from './schema-sql';

export const ROW = 24;
export const HEAD = 34;
const LETTER = 7.6;
export interface Box { x: number; y: number; width: number; height: number }

export const sizeOf = (table: Table): Omit<Box, 'x' | 'y'> => {
    const names = Math.max(...table.columns.map(({ name }) => name.length), 4);
    const types = Math.max(...table.columns.map(({ type }) => Math.min(type.length, 22)), 3);
    return { width: Math.round(Math.max((names + types) * LETTER + 66, table.name.length * 9.2 + 32, 170)), height: HEAD + table.columns.length * ROW + 8 };
};

export function arrange(schema: Schema): Map<string, Box> {
    const byName = new Map(schema.tables.map((table) => [table.name, table]));
    const parents = (table: Table) => Array.from(new Set(table.links.map(({ table: name }) => name))).filter((name) => name !== table.name && byName.has(name)).map((name) => byName.get(name)!);
    const children = (table: Table) => schema.tables.filter((other) => other !== table && other.links.some(({ table: name }) => name === table.name));
    const levels = new Map<Table, number>();
    const levelOf = (table: Table, path: Table[] = []): number => {
        if (levels.has(table)) return levels.get(table)!;
        if (path.includes(table)) return -1; // Two tables that point to each other.
        const level = Math.max(-1, ...parents(table).map((parent) => levelOf(parent, [...path, table]))) + 1;
        levels.set(table, level);
        return level;
    };
    const linked = schema.tables.filter((table) => parents(table).length || children(table).length);
    const alone = schema.tables.filter((table) => !linked.includes(table));
    linked.forEach((table) => levelOf(table));

    // Six tables under each other are easier to read than twenty.
    const columns: Table[][] = [];
    for (let level = 0; level <= Math.max(-1, ...linked.map((table) => levels.get(table)!)); level++) {
        const here = linked.filter((table) => levels.get(table) === level);
        for (let i = 0; i < here.length; i += 6) columns.push(here.slice(i, i + 6));
    }
    const boxes = new Map<string, Box>();
    let x = 24;
    for (const column of columns) {
        const wish = (table: Table) => { const near = parents(table).map(({ name }) => boxes.get(name)).filter((box): box is Box => Boolean(box)); return near.length ? near.reduce((sum, box) => sum + box.y + box.height / 2, 0) / near.length : 0; };
        const sorted = columns[0] === column ? column : [...column].sort((a, b) => wish(a) - wish(b));
        const width = Math.max(...column.map((table) => sizeOf(table).width));
        let y = 24;
        for (const table of sorted) {
            const size = sizeOf(table);
            y = Math.max(y, Math.round(wish(table) - size.height / 2));
            boxes.set(table.name, { x, y, ...size });
            y += size.height + 28;
        }
        x += width + 96;
    }
    // Tables without any link go in rows below.
    let left = 24;
    let top = Math.max(0, ...Array.from(boxes.values(), (box) => box.y + box.height)) + (boxes.size ? 48 : 24);
    let tallest = 0;
    const limit = Math.max(x - 96, 900);
    for (const table of alone) {
        const size = sizeOf(table);
        if (left > 24 && left + size.width > limit) { left = 24; top += tallest + 28; tallest = 0; }
        boxes.set(table.name, { x: left, y: top, ...size });
        left += size.width + 32;
        tallest = Math.max(tallest, size.height);
    }
    return boxes;
}

/** The line between two columns, and the crow's foot where many rows can be. */
export function wire(from: Box, fromRow: number, to: Box, toRow: number, one: boolean) {
    const y1 = from.y + HEAD + 4 + fromRow * ROW + ROW / 2;
    const y2 = to.y + HEAD + 4 + toRow * ROW + ROW / 2;
    const self = from === to;
    const leftToRight = !self && from.x > to.x + to.width + 20;
    const rightToLeft = !self && to.x > from.x + from.width + 20;
    const side1 = leftToRight ? -1 : rightToLeft ? 1 : 1;
    const side2 = leftToRight ? 1 : rightToLeft ? -1 : 1;
    const x1 = side1 < 0 ? from.x : from.x + from.width;
    const x2 = side2 < 0 ? to.x : to.x + to.width;
    const bend = Math.max(36, Math.min(90, Math.abs(x1 - x2) / 2));
    const foot = one ? `M${x1 + side1 * 9} ${y1 - 6}V${y1 + 6}` : `M${x1} ${y1 - 7}L${x1 + side1 * 13} ${y1}L${x1} ${y1 + 7}`;
    return { path: `M${x1} ${y1}H${x1 + side1 * 13}C${x1 + side1 * bend} ${y1} ${x2 + side2 * bend} ${y2} ${x2 + side2 * 13} ${y2}H${x2}`, ends: `${foot}M${x2 + side2 * 9} ${y2 - 6}V${y2 + 6}` };
}
