// Writes any JavaScript value the way a browser console does.

const plain = (key: string) => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key));
const LINE = 76;

export function inspect(value: unknown, depth = 4, seen: unknown[] = []): string {
    if (typeof value === 'string') return seen.length ? JSON.stringify(value) : value;
    if (typeof value === 'bigint') return `${value}n`;
    if (typeof value === 'symbol') return value.toString();
    if (typeof value === 'function') return /^class\b/.test(Function.prototype.toString.call(value)) ? `class ${value.name || '(no name)'}` : `ƒ ${value.name || '(no name)'}`;
    if (typeof value !== 'object' || value === null) return Object.is(value, -0) ? '-0' : String(value);
    if (seen.includes(value)) return '[the same object again]';
    if (value instanceof Error) return `${value.name}: ${value.message}`;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString();
    if (value instanceof RegExp) return value.toString();
    if (value instanceof Promise) return 'Promise (use await to get its value)';
    if (value instanceof WeakMap || value instanceof WeakSet) return value.constructor.name;

    const inside = [...seen, value];
    const show = (item: unknown) => inspect(item, depth - 1, inside);
    const wrap = (open: string, parts: string[], close: string) => {
        if (!parts.length) return open + close;
        const gap = open.endsWith('[') ? '' : ' ';
        const line = `${open}${gap}${parts.join(', ')}${gap}${close}`;
        return line.length <= LINE && !line.includes('\n') ? line : `${open}\n${parts.map((part) => `  ${part.replace(/\n/g, '\n  ')}`).join(',\n')}\n${close}`;
    };
    const many = (count: number, limit: number) => (count > limit ? [`… ${count - limit} more`] : []);

    const name = (Object.getPrototypeOf(value) as { constructor?: { name?: string } } | null)?.constructor?.name ?? '';
    if (Array.isArray(value) || ArrayBuffer.isView(value) && !(value instanceof DataView)) {
        const items = value as ArrayLike<unknown>;
        if (depth <= 0) return `${Array.isArray(value) ? 'Array' : name}(${items.length})`;
        const parts = Array.from({ length: Math.min(items.length, 100) }, (_, index) => (index in items ? show(items[index]) : 'empty'));
        return wrap(Array.isArray(value) ? '[' : `${name} [`, [...parts, ...many(items.length, 100)], ']');
    }
    if (value instanceof Map) return depth <= 0 ? `Map(${value.size})` : wrap(`Map(${value.size}) {`, [...[...value].slice(0, 100).map(([key, item]) => `${show(key)} => ${show(item)}`), ...many(value.size, 100)], '}');
    if (value instanceof Set) return depth <= 0 ? `Set(${value.size})` : wrap(`Set(${value.size}) {`, [...[...value].slice(0, 100).map(show), ...many(value.size, 100)], '}');

    const label = name && name !== 'Object' ? `${name} ` : '';
    const keys = Object.keys(value);
    if (depth <= 0) return `${label}{…}`;
    const parts = keys.slice(0, 100).map((key) => {
        let item: string;
        try { item = show((value as Record<string, unknown>)[key]); } catch (error) { item = `(could not be read: ${error instanceof Error ? error.message : error})`; }
        return `${plain(key)}: ${item}`;
    });
    return wrap(`${label}{`, [...parts, ...many(keys.length, 100)], '}');
}
