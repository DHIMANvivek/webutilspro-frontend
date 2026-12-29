// Reads CREATE TABLE statements from PostgreSQL, MySQL, SQLite and SQL Server.

export interface Link { columns: string[]; table: string; targets: string[]; onDelete?: string; onUpdate?: string }
export interface Column { name: string; type: string; nullable: boolean; auto: boolean; fallback?: string; generated?: string; values?: string[] }
export interface Table { name: string; columns: Column[]; primary: string[]; uniques: string[][]; indexes: { columns: string[]; unique: boolean }[]; links: Link[] }
export interface Schema { tables: Table[]; enums: Map<string, string[]>; skipped: string[]; /** Written for MySQL, which indexes foreign keys by itself. */ mysql: boolean }

export class SchemaError extends Error {}

interface Token { kind: 'word' | 'name' | 'text' | 'number' | 'sign'; value: string; from: number; to: number }

function split(sql: string): Token[] {
    const tokens: Token[] = [];
    const pattern = /\s+|--[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|"((?:[^"]|"")*)"|`((?:[^`]|``)*)`|\[([^\]\d][^\]]*)\]|(\$[A-Za-z_]*\$)[\s\S]*?\4|[EN]?'((?:[^'\\]|''|\\[\s\S])*)'|(\d+(?:\.\d+)?)|([A-Za-z_\u0080-\uffff][\w$\u0080-\uffff]*)|([\s\S])/gy;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(sql))) {
        const [whole, double, tick, bracket, dollar, text, number, word, sign] = match;
        const add = (kind: Token['kind'], value: string) => tokens.push({ kind, value, from: match!.index, to: match!.index + whole.length });
        if (double !== undefined) add('name', double.replace(/""/g, '"'));
        else if (tick !== undefined) add('name', tick.replace(/``/g, '`'));
        else if (bracket !== undefined) add('name', bracket);
        else if (dollar !== undefined) add('text', '');
        else if (text !== undefined) add('text', text.replace(/''/g, "'"));
        else if (number !== undefined) add('number', number);
        else if (word !== undefined) add('word', word);
        else if (sign !== undefined) add('sign', sign);
    }
    return tokens;
}

/** Cuts a list at a sign that is not inside brackets. */
function cut(tokens: Token[], sign: string): Token[][] {
    const parts: Token[][] = [[]];
    let depth = 0;
    for (const token of tokens) {
        if (token.kind === 'sign') {
            if (token.value === '(') depth += 1;
            if (token.value === ')') depth -= 1;
            if (token.value === sign && depth === 0) { parts.push([]); continue; }
        }
        parts[parts.length - 1].push(token);
    }
    return parts.filter((part) => part.length);
}

class Reader {
    at = 0;
    constructor(readonly tokens: Token[], readonly sql: string) {}
    get end() { return this.at >= this.tokens.length; }
    peek(offset = 0) { return this.tokens[this.at + offset]; }
    is(...words: string[]) { return words.every((word, index) => { const token = this.peek(index); return token && (token.kind === 'word' || token.kind === 'sign') && token.value.toUpperCase() === word; }); }
    take(...words: string[]) { if (!this.is(...words)) return false; this.at += words.length; return true; }
    /** A name, without the schema in front of it. */
    name(): string {
        let value = '';
        for (;;) {
            const token = this.peek();
            if (!token || (token.kind !== 'word' && token.kind !== 'name')) return value;
            value = token.value;
            this.at += 1;
            if (!this.take('.')) return value;
        }
    }
    /** What stands between the next pair of brackets. */
    group(): Token[] {
        if (!this.take('(')) return [];
        const start = this.at;
        for (let depth = 1; !this.end; this.at++) {
            if (this.is('(')) depth += 1;
            else if (this.is(')') && --depth === 0) return this.tokens.slice(start, this.at++);
        }
        throw new SchemaError('A bracket ( is opened but never closed.');
    }
    /** Column names. An index can also hold an expression such as lower(email), which stays as it is written. */
    columns(): string[] { return cut(this.group(), ',').map((part) => (part[0].value === '(' || (part[1]?.value === '(' && part[2]?.kind !== 'number') ? this.sql.slice(part[0].from, part[part.length - 1].to) : part[0].value)); }
    source(from: number) { const last = this.tokens[this.at - 1]; return from < this.at && last ? this.sql.slice(this.tokens[from].from, last.to) : ''; }
}

const TYPE_WORDS = /^(?:varying|precision|unsigned|signed|zerofill|with|without|time|zone|local|binary)$/i;
const ACTIONS = ['CASCADE', 'RESTRICT', 'SET NULL', 'SET DEFAULT', 'NO ACTION'];

function references(read: Reader, columns: string[]): Link {
    const link: Link = { columns, table: read.name(), targets: read.is('(') ? read.columns() : [] };
    for (;;) {
        const event = read.is('ON', 'DELETE') ? 'onDelete' : read.is('ON', 'UPDATE') ? 'onUpdate' : null;
        if (event) {
            read.at += 2;
            const action = ACTIONS.find((words) => read.take(...words.split(' ')));
            if (action) link[event] = action;
        } else if (read.take('MATCH')) read.at += 1;
        else if (!read.take('NOT', 'DEFERRABLE') && !read.take('DEFERRABLE') && !read.take('INITIALLY', 'DEFERRED') && !read.take('INITIALLY', 'IMMEDIATE') && !read.take('NOT', 'VALID')) return link;
    }
}

/** Reads a rule for the whole table. Gives false when this is a column instead. */
function tableRule(read: Reader, table: Table): boolean {
    const start = read.at;
    if (read.take('CONSTRAINT') && !read.is('PRIMARY') && !read.is('UNIQUE') && !read.is('FOREIGN') && !read.is('CHECK')) read.name();
    if (read.take('PRIMARY', 'KEY')) {
        while (!read.end && !read.is('(')) read.at += 1;
        table.primary = read.columns();
        table.columns.forEach((column) => { if (table.primary.includes(column.name)) column.nullable = false; });
    } else if (read.take('FOREIGN', 'KEY')) {
        if (!read.is('(')) read.name();
        const columns = read.columns();
        if (read.take('REFERENCES')) table.links.push(references(read, columns));
    } else if (read.is('UNIQUE') && !(read.peek(1)?.kind === 'word' && !/^(?:KEY|INDEX|NULLS)$/i.test(read.peek(1).value) && read.peek(2)?.value !== '(')) {
        while (!read.end && !read.is('(')) read.at += 1;
        table.uniques.push(read.columns());
    } else if ((read.is('KEY') || read.is('INDEX')) && (read.peek(1)?.value === '(' || read.peek(2)?.value === '(' || /^USING$/i.test(read.peek(2)?.value ?? ''))) {
        while (!read.end && !read.is('(')) read.at += 1;
        table.indexes.push({ columns: read.columns(), unique: false });
    } else if (read.is('FULLTEXT') || read.is('SPATIAL') || read.is('EXCLUDE') || read.is('LIKE') || read.is('PERIOD') || (read.is('CHECK') && read.peek(1)?.value === '(')) return true;
    else { read.at = start; return false; }
    return true;
}

function readColumn(read: Reader, table: Table, enums: Map<string, string[]>) {
    const column: Column = { name: read.name(), type: '', nullable: true, auto: false };
    if (!column.name) return;
    const typeAt = read.at;
    if (!read.end && !read.is('PRIMARY') && !read.is('NOT') && !read.is('REFERENCES') && !read.is('UNIQUE') && !read.is('DEFAULT')) {
        const type = read.name();
        if (read.is('(')) {
            const group = read.group();
            if (/^(?:enum|set)$/i.test(type)) column.values = group.filter(({ kind }) => kind === 'text').map(({ value }) => value);
        }
        while (!read.end && (TYPE_WORDS.test(read.peek().value) || read.is('[') || read.is(']') || (read.peek().kind === 'number' && read.peek(-1)?.value === '['))) { if (read.is('(')) read.group(); else read.at += 1; if (read.is('(')) read.group(); }
        column.type = read.source(typeAt).replace(/^(?:"?\w+"?\.)+/, '').replace(/\s+/g, ' ');
        if (enums.has(type)) column.values = enums.get(type);
    }
    if (/serial$/i.test(column.type)) { column.auto = true; column.nullable = false; }
    while (!read.end) {
        if (read.take('CONSTRAINT')) read.name();
        else if (read.take('NOT', 'NULL')) column.nullable = false;
        else if (read.take('NULL')) column.nullable = true;
        else if (read.take('PRIMARY', 'KEY')) { table.primary = [column.name]; column.nullable = false; read.take('ASC'); }
        else if (read.take('UNIQUE')) { table.uniques.push([column.name]); read.take('KEY'); }
        else if (read.take('REFERENCES')) table.links.push(references(read, [column.name]));
        else if (read.take('AUTO_INCREMENT') || read.take('AUTOINCREMENT')) column.auto = true;
        else if (read.take('IDENTITY')) { column.auto = true; read.group(); }
        else if (read.take('CHECK')) read.group();
        else if (read.take('COLLATE') || read.take('CHARSET')) { read.take('='); read.name(); }
        else if (read.take('CHARACTER', 'SET')) read.name();
        else if (read.take('COMMENT')) read.at += 1;
        else if (read.take('ON', 'UPDATE')) { read.at += 1; read.group(); }
        else if (read.take('GENERATED') || read.is('AS')) {
            read.take('ALWAYS'); read.take('BY', 'DEFAULT'); read.take('AS');
            if (read.take('IDENTITY')) { column.auto = true; column.nullable = false; read.group(); }
            else { const from = read.at; read.group(); column.generated = read.source(from); read.take('STORED'); read.take('VIRTUAL'); }
        } else if (read.take('DEFAULT')) {
            const from = read.at;
            if (read.is('(')) read.group();
            else { if (read.is('-') || read.is('+')) read.at += 1; const word = read.peek(); read.at += 1; while (read.take('.')) read.at += 1; if (word?.kind === 'word' && read.is('(')) read.group(); }
            while (read.is(':', ':')) { read.at += 2; read.name(); if (/^(?:varying|precision)$/i.test(read.peek()?.value ?? '')) read.at += 1; if (read.is('(')) read.group(); while (read.is('[') || read.is(']')) read.at += 1; }
            const value = read.source(from);
            if (/^nextval/i.test(value)) column.auto = true;
            else if (!/^null$/i.test(value)) column.fallback = value;
        } else read.at += 1;
    }
    table.columns.push(column);
}

export function readSchema(sql: string): Schema {
    const schema: Schema = { tables: [], enums: new Map(), skipped: [], mysql: /`|\bENGINE\s*=|\bAUTO_INCREMENT\b/i.test(sql) };
    const statements = cut(split(sql), ';').map((tokens) => new Reader(tokens, sql));
    const find = (name: string) => schema.tables.find((table) => table.name === name) ?? schema.tables.find((table) => table.name.toLowerCase() === name.toLowerCase());

    for (const read of statements) {
        if (!read.take('CREATE', 'TYPE')) continue;
        const name = read.name();
        if (read.take('AS', 'ENUM')) schema.enums.set(name, read.group().filter(({ kind }) => kind === 'text').map(({ value }) => value));
    }
    for (const read of statements) {
        read.at = 0;
        const first = () => read.tokens.slice(0, 3).map(({ value }) => value).join(' ');
        if (read.take('CREATE')) {
            read.take('OR', 'REPLACE');
            for (const word of ['GLOBAL', 'LOCAL', 'TEMP', 'TEMPORARY', 'UNLOGGED']) read.take(word);
            const unique = read.take('UNIQUE');
            if (read.take('TABLE')) {
                read.take('IF', 'NOT', 'EXISTS');
                const table: Table = { name: read.name(), columns: [], primary: [], uniques: [], indexes: [], links: [] };
                if (!table.name) throw new SchemaError('There is a CREATE TABLE without a name.');
                if (!read.is('(')) { schema.skipped.push(first()); continue; }
                for (const item of cut(read.group(), ',')) { const part = new Reader(item, sql); if (!tableRule(part, table)) readColumn(part, table, schema.enums); }
                if (find(table.name)) throw new SchemaError(`The table ${table.name} is created twice.`);
                schema.tables.push(table);
            } else if (read.take('INDEX')) {
                read.take('CONCURRENTLY'); read.take('IF', 'NOT', 'EXISTS');
                if (!read.is('ON')) read.name();
                read.take('ON'); read.take('ONLY');
                const table = find(read.name());
                if (read.take('USING')) read.name();
                if (table) table.indexes.push({ columns: read.columns(), unique });
            } else if (!read.is('TYPE') && !read.is('EXTENSION')) schema.skipped.push(first());
        } else if (read.take('ALTER', 'TABLE')) {
            read.take('IF', 'EXISTS'); read.take('ONLY');
            const table = find(read.name());
            if (!table) continue;
            for (const item of cut(read.tokens.slice(read.at), ',')) {
                const part = new Reader(item, sql);
                if (part.take('ADD')) { if (part.take('COLUMN')) { part.take('IF', 'NOT', 'EXISTS'); readColumn(part, table, schema.enums); } else if (!tableRule(part, table)) readColumn(part, table, schema.enums); }
                else if (part.take('ALTER')) { part.take('COLUMN'); const column = table.columns.find(({ name }) => name === part.peek()?.value); part.at += 1; if (column && (part.is('SET', 'DEFAULT') && /nextval/i.test(part.peek(2)?.value ?? '') || part.is('ADD', 'GENERATED'))) column.auto = true; }
                else if (part.take('MODIFY')) { part.take('COLUMN'); const column = table.columns.find(({ name }) => name === part.peek()?.value); if (column && item.some(({ value }) => /^auto_increment$/i.test(value))) column.auto = true; }
            }
        } else if (!/^(?:SET|INSERT|COMMENT|BEGIN|COMMIT|START|LOCK|UNLOCK|USE|DROP|GRANT|REVOKE|PRAGMA|SELECT|GO|\\)/i.test(read.tokens[0].value)) schema.skipped.push(first());
    }
    if (!schema.tables.length) throw new SchemaError(sql.trim() ? 'There is no CREATE TABLE statement in this text.' : '');
    // A link without a target column points to the primary key.
    for (const table of schema.tables) for (const link of table.links) {
        const target = find(link.table);
        if (target) { link.table = target.name; if (!link.targets.length) link.targets = target.primary; }
    }
    return schema;
}
