// Writes a database schema for other databases and tools, and checks it for common mistakes.
import type { Column, Link, Schema, Table } from './schema-sql';

type Family = 'int' | 'big' | 'small' | 'decimal' | 'float' | 'double' | 'varchar' | 'char' | 'text' | 'bool' | 'date' | 'time' | 'datetime' | 'zoned' | 'json' | 'uuid' | 'bytes' | 'enum' | 'other';
export interface Kind { family: Family; args: string; array: boolean; raw: string }

const FAMILIES: [RegExp, Family][] = [
    [/^(?:int|integer|int4|mediumint|serial|serial4)\b/, 'int'], [/^(?:bigint|int8|bigserial|serial8)\b/, 'big'], [/^(?:smallint|int2|tinyint|smallserial|serial2|year)\b/, 'small'],
    [/^(?:numeric|decimal|dec|money|smallmoney|number)\b/, 'decimal'], [/^(?:real|float4)\b/, 'float'], [/^(?:double|float|float8)\b/, 'double'],
    [/^(?:varchar|character varying|nvarchar|varchar2|char varying)\b/, 'varchar'], [/^(?:char|character|nchar|bpchar)\b/, 'char'], [/^(?:text|tinytext|mediumtext|longtext|citext|clob|ntext|string)\b/, 'text'],
    [/^(?:bool|boolean|bit)\b/, 'bool'], [/^(?:timestamptz|datetimeoffset|timestamp(?: ?\(\d\))? with time zone|timestamp(?: ?\(\d\))? with local)/, 'zoned'], [/^(?:timestamp|datetime|datetime2|smalldatetime)\b/, 'datetime'], [/^date\b/, 'date'], [/^time/, 'time'],
    [/^jsonb?\b/, 'json'], [/^(?:uuid|uniqueidentifier)\b/, 'uuid'], [/^(?:bytea|blob|tinyblob|mediumblob|longblob|binary|varbinary|image)\b/, 'bytes'],
];

export function kindOf(column: Column): Kind {
    const raw = column.type;
    const text = raw.toLowerCase().replace(/"/g, '');
    const args = text.match(/\(([^)]*)\)/)?.[1].replace(/\s+/g, '') ?? '';
    const array = /\[\d*\]$| array$/.test(text);
    if (column.values) return { family: 'enum', args, array, raw };
    if (/^n?varchar ?\(max\)/.test(text)) return { family: 'text', args: '', array, raw };
    if (/^tinyint ?\(1\)/.test(text)) return { family: 'bool', args: '', array, raw };
    return { family: FAMILIES.find(([pattern]) => pattern.test(text))?.[1] ?? 'other', args, array, raw };
}

export type Target = 'postgres' | 'mysql' | 'sqlite' | 'prisma' | 'drizzle' | 'mermaid';
export const TARGETS: { id: Target; label: string; fileName: string }[] = [
    { id: 'postgres', label: 'PostgreSQL', fileName: 'schema.sql' }, { id: 'mysql', label: 'MySQL', fileName: 'schema.sql' }, { id: 'sqlite', label: 'SQLite', fileName: 'schema.sql' },
    { id: 'prisma', label: 'Prisma', fileName: 'schema.prisma' }, { id: 'drizzle', label: 'Drizzle', fileName: 'schema.ts' }, { id: 'mermaid', label: 'Mermaid', fileName: 'schema.mmd' },
];

const RESERVED = /^(?:all|analy[sz]e|and|any|array|as|asc|between|both|by|case|cast|check|collate|column|constraint|create|cross|current_\w+|database|default|delete|desc|distinct|do|drop|else|end|except|exists|false|fetch|for|foreign|from|grant|group|having|in|index|inner|insert|intersect|into|is|join|key|keys|leading|left|like|limit|lock|not|null|offset|on|only|or|order|outer|primary|rank|references|right|rows?|select|session_user|set|some|table|then|to|trailing|true|union|unique|update|usage|user|using|values|when|where|window|with)$/i;
const quote = (name: string, mark: string) => (/^[a-z_][a-z0-9_]*$/.test(name) && !RESERVED.test(name) ? name : `${mark}${name}${mark}`);
const text = (value: string) => `'${value.replace(/'/g, "''")}'`;
const isName = (name: string) => !/[()]/.test(name);
const same = (a: string[], b: string[]) => a.length === b.length && a.every((name, index) => name === b[index]);
const words = (name: string) => name.replace(/([a-z\d])([A-Z])/g, '$1_$2').split(/[^A-Za-z\d]+/).filter(Boolean);
const pascal = (name: string) => words(name).map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase()).join('').replace(/^(?=\d)/, 'N') || 'Table';
const camel = (name: string) => { const value = pascal(name); return value[0].toLowerCase() + value.slice(1); };

/** Parents first, so that a link always finds its table. Tables that link in a circle keep their order. */
export function sorted(schema: Schema): Table[] {
    const done: Table[] = [];
    const visit = (table: Table, path: Table[]) => {
        if (done.includes(table) || path.includes(table)) return;
        for (const { table: name } of table.links) { const parent = schema.tables.find((other) => other.name === name); if (parent && parent !== table) visit(parent, [...path, table]); }
        done.push(table);
    };
    schema.tables.forEach((table) => visit(table, []));
    return done;
}

type Fallback = { kind: 'now' | 'uuid' | 'value' | 'unknown'; value: string };
function fallbackOf(column: Column): Fallback | undefined {
    if (column.fallback === undefined || column.auto) return undefined;
    let value = column.fallback.trim();
    while (/^\([\s\S]*\)$/.test(value)) value = value.slice(1, -1).trim();
    value = value.replace(/::[\w\s".[\]]+(?:\(\d+(?:,\s*\d+)?\))?(?:\[\])?$/, '').replace(/^N'/, "'");
    while (/^\([\s\S]*\)$/.test(value)) value = value.slice(1, -1).trim();
    if (/^(?:now\(\)|current_timestamp(?:\(\d*\))?|localtimestamp|getdate\(\)|sysdatetime\(\)|current_date|datetime\('now'\)|clock_timestamp\(\))$/i.test(value)) return { kind: 'now', value };
    if (/uuid|newid\(\)/i.test(value) && /\(\)$/.test(value)) return { kind: 'uuid', value };
    if (kindOf(column).family === 'bool') { if (/^(?:1|true|b?'1'|'t(?:rue)?')$/i.test(value)) return { kind: 'value', value: 'true' }; if (/^(?:0|false|b?'0'|'f(?:alse)?')$/i.test(value)) return { kind: 'value', value: 'false' }; }
    return /^(?:-?\d+(?:\.\d+)?|'(?:[^']|'')*'|true|false)$/i.test(value) ? { kind: 'value', value } : { kind: 'unknown', value };
}

function sqlType(column: Column, table: Table, target: 'postgres' | 'mysql' | 'sqlite'): string {
    const { family, args, array, raw } = kindOf(column);
    const indexed = [table.primary, ...table.uniques, ...table.indexes.map(({ columns }) => columns), ...table.links.map(({ columns }) => columns)].some((columns) => columns.some((name) => name === column.name || (!isName(name) && new RegExp(`\\b${column.name}\\b`).test(name))));
    if (target === 'postgres') {
        const base = { int: 'integer', big: 'bigint', small: 'smallint', decimal: `numeric${args ? `(${args})` : ''}`, float: 'real', double: 'double precision', varchar: args && args !== 'max' ? `varchar(${args})` : 'text', char: `char(${args || 1})`, text: 'text', bool: 'boolean', date: 'date', time: 'time', datetime: 'timestamp', zoned: 'timestamptz', json: 'jsonb', uuid: 'uuid', bytes: 'bytea', enum: 'text', other: raw }[family];
        return array ? `${base.replace(/\[\d*\]$/, '')}[]` : base;
    }
    if (array) return target === 'mysql' ? 'json' : 'TEXT';
    if (target === 'mysql') return { int: 'int', big: 'bigint', small: 'smallint', decimal: `decimal(${args || '10,2'})`, float: 'float', double: 'double', varchar: `varchar(${args && args !== 'max' ? args : 255})`, char: `char(${args || 1})`, text: indexed ? 'varchar(255)' : 'text', bool: 'boolean', date: 'date', time: 'time', datetime: 'datetime', zoned: 'timestamp', json: 'json', uuid: 'char(36)', bytes: 'blob', enum: `enum(${(column.values ?? []).map(text).join(', ')})`, other: 'text' }[family];
    return { int: 'INTEGER', big: 'INTEGER', small: 'INTEGER', decimal: `NUMERIC${args ? `(${args})` : ''}`, float: 'REAL', double: 'REAL', varchar: 'TEXT', char: 'TEXT', text: 'TEXT', bool: 'BOOLEAN', date: 'TEXT', time: 'TEXT', datetime: 'TEXT', zoned: 'TEXT', json: 'TEXT', uuid: 'TEXT', bytes: 'BLOB', enum: 'TEXT', other: 'TEXT' }[family];
}

function toSql(schema: Schema, target: 'postgres' | 'mysql' | 'sqlite'): string {
    const mark = target === 'mysql' ? '`' : '"';
    const q = (name: string) => quote(name, mark);
    const list = (names: string[]) => names.map((name) => (isName(name) ? q(name) : target === 'mysql' ? `(${name})` : name)).join(', ');
    const link = ({ columns, table, targets, onDelete, onUpdate }: Link) => `FOREIGN KEY (${list(columns)}) REFERENCES ${q(table)}${targets.length ? ` (${list(targets)})` : ''}${onDelete ? ` ON DELETE ${onDelete}` : ''}${onUpdate ? ` ON UPDATE ${onUpdate}` : ''}`;
    const tables = sorted(schema);
    const late: string[] = [];
    const out = tables.map((table, index) => {
        const lines: string[] = [];
        const single = table.primary.length === 1 ? table.primary[0] : undefined;
        let keyed = false;
        for (const column of table.columns) {
            const parts = [q(column.name)];
            const { family } = kindOf(column);
            const serial = column.auto && column.name === single;
            if (target === 'sqlite' && serial) { parts.push('INTEGER PRIMARY KEY AUTOINCREMENT'); keyed = true; lines.push(parts.join(' ')); continue; }
            parts.push(sqlType(column, table, target));
            if (column.auto && target === 'postgres') parts.push('GENERATED BY DEFAULT AS IDENTITY');
            if (column.auto && target === 'mysql') parts.push('AUTO_INCREMENT');
            if (serial) { parts.push('PRIMARY KEY'); keyed = true; }
            else if (!column.nullable) parts.push('NOT NULL');
            const fallback = fallbackOf(column);
            const wide = target === 'mysql' && /^(?:text|blob|json)$/.test(sqlType(column, table, target));
            if (fallback?.kind === 'now') parts.push(`DEFAULT ${family === 'date' ? (target === 'mysql' ? '(CURRENT_DATE)' : 'CURRENT_DATE') : 'CURRENT_TIMESTAMP'}`);
            if (fallback?.kind === 'uuid' && target !== 'sqlite') parts.push(target === 'mysql' ? 'DEFAULT (UUID())' : 'DEFAULT gen_random_uuid()');
            if (fallback?.kind === 'value') parts.push(`DEFAULT ${wide ? `(${fallback.value})` : fallback.value}`);
            if (column.values && target !== 'mysql') parts.push(`CHECK (${q(column.name)} IN (${column.values.map(text).join(', ')}))`);
            lines.push(parts.join(' '));
        }
        if (table.primary.length && !keyed) lines.push(`PRIMARY KEY (${list(table.primary)})`);
        table.uniques.filter((columns) => !same(columns, table.primary)).forEach((columns) => lines.push(`UNIQUE (${list(columns)})`));
        for (const item of table.links) {
            const at = tables.findIndex(({ name }) => name === item.table);
            if (at < 0) continue; // The other table is not part of this schema.
            if (at > index && target !== 'sqlite') late.push(`ALTER TABLE ${q(table.name)} ADD ${link(item)};`);
            else lines.push(link(item));
        }
        const indexes = table.indexes.map(({ columns, unique }) => `CREATE ${unique ? 'UNIQUE ' : ''}INDEX ${q(`${table.name}_${columns.map((name) => name.replace(/\W+/g, '_').replace(/^_|_$/g, '')).join('_')}_idx`.slice(0, 60))} ON ${q(table.name)} (${list(columns)});`);
        return [`CREATE TABLE ${q(table.name)} (\n    ${lines.join(',\n    ')}\n);`, ...indexes].join('\n');
    });
    return [...out, ...(late.length ? [late.join('\n')] : [])].join('\n\n');
}

const oneToOne = (table: Table, columns: string[]) => same(columns, table.primary) || table.uniques.some((unique) => same(unique, columns)) || table.indexes.some((index) => index.unique && same(index.columns, columns));

function toPrisma(schema: Schema): string {
    const model = (name: string) => pascal(name);
    const field = (name: string) => camel(name);
    const enums: string[] = [];
    const keyless = (table: Table) => !table.primary.length && !table.uniques.length && !table.indexes.some(({ unique }) => unique);
    const models = schema.tables.map((table) => {
        const taken = new Set(table.columns.map(({ name }) => field(name)));
        const free = (name: string) => { let result = name; for (let i = 2; taken.has(result); i++) result = `${name}${i}`; taken.add(result); return result; };
        const lines = table.columns.map((column) => {
            const { family, args, array, raw } = kindOf(column);
            let type = { int: 'Int', big: 'BigInt', small: 'Int', decimal: 'Decimal', float: 'Float', double: 'Float', varchar: 'String', char: 'String', text: 'String', bool: 'Boolean', date: 'DateTime', time: 'DateTime', datetime: 'DateTime', zoned: 'DateTime', json: 'Json', uuid: 'String', bytes: 'Bytes', enum: '', other: `Unsupported("${raw.replace(/"/g, '')}")` }[family];
            if (family === 'enum') {
                type = `${model(table.name)}${pascal(column.name)}`;
                enums.push(`enum ${type} {\n${column.values!.map((value) => { const name = value.replace(/\W+/g, '_').replace(/^(?=[\d_])/, 'v'); return `  ${name || 'empty'}${name === value ? '' : ` @map("${value}")`}`; }).join('\n')}\n}`);
            }
            const native = { varchar: args && args !== 'max' ? `VarChar(${args})` : '', char: `Char(${args || 1})`, decimal: args ? `Decimal(${args.split(',').concat('0').slice(0, 2).join(', ')})` : '', small: 'SmallInt', float: 'Real', uuid: 'Uuid', date: 'Date', time: 'Time', datetime: 'Timestamp', zoned: 'Timestamptz' }[family as string];
            const rules: string[] = [];
            if (same(table.primary, [column.name])) rules.push('@id');
            else if (oneToOne({ ...table, primary: [] }, [column.name])) rules.push('@unique');
            const fallback = fallbackOf(column);
            if (column.auto) rules.push('@default(autoincrement())');
            else if (fallback?.kind === 'now') rules.push('@default(now())');
            else if (fallback?.kind === 'uuid') rules.push('@default(uuid())');
            else if (fallback?.kind === 'value' && family !== 'other' && !array) {
                const plain = fallback.value.replace(/^'([\s\S]*)'$/, '$1').replace(/''/g, "'");
                if (family === 'enum') { if (column.values!.includes(plain)) rules.push(`@default(${plain.replace(/\W+/g, '_').replace(/^(?=[\d_])/, 'v')})`); }
                else if (type === 'String' || type === 'Json') rules.push(`@default(${JSON.stringify(plain)})`);
                else if (type !== 'DateTime' && type !== 'Bytes') rules.push(`@default(${plain})`);
            }
            if (field(column.name) !== column.name) rules.push(`@map("${column.name}")`);
            if (native) rules.push(`@db.${native}`);
            return [field(column.name), `${type}${array ? '[]' : column.nullable ? '?' : ''}`, ...rules].join(' ');
        });
        const known = (link: Link) => schema.tables.some(({ name }) => name === link.table) && link.targets.length > 0;
        for (const link of table.links.filter(known)) {
            const optional = link.columns.some((name) => table.columns.find((column) => column.name === name)?.nullable);
            const base = field(link.columns[0].replace(/_?id$/i, '') || link.table);
            const action = (name: 'onDelete' | 'onUpdate') => (link[name] ? `, ${name}: ${pascal(link[name]!.toLowerCase())}` : '');
            lines.push(`${free(base === field(link.columns[0]) ? `${base}Ref` : base)} ${model(link.table)}${optional ? '?' : ''} @relation("${table.name}_${link.columns.join('_')}", fields: [${link.columns.map(field).join(', ')}], references: [${link.targets.map(field).join(', ')}]${action('onDelete')}${action('onUpdate')})`);
        }
        for (const other of schema.tables) for (const link of other.links.filter((item) => item.table === table.name && known(item))) {
            const one = oneToOne(other, link.columns);
            lines.push(`${free(field(other.links.filter((item) => item.table === table.name).length > 1 || other === table ? `${other.name}_${link.columns[0].replace(/_?id$/i, '')}` : other.name))} ${model(other.name)}${one ? '?' : '[]'} @relation("${other.name}_${link.columns.join('_')}")${keyless(other) && !keyless(table) ? ' @ignore' : ''}`);
        }
        const blocks: string[] = [];
        if (table.primary.length > 1) blocks.push(`@@id([${table.primary.map(field).join(', ')}])`);
        table.uniques.filter((columns) => columns.length > 1 && !same(columns, table.primary)).forEach((columns) => blocks.push(`@@unique([${columns.map(field).join(', ')}])`));
        table.indexes.filter(({ columns }) => columns.every(isName)).forEach(({ columns, unique }) => { if (!unique || columns.length > 1) blocks.push(`@@${unique ? 'unique' : 'index'}([${columns.map(field).join(', ')}])`); });
        if (model(table.name) !== table.name) blocks.push(`@@map("${table.name}")`);
        if (keyless(table)) blocks.push('@@ignore');
        return `model ${model(table.name)} {\n${lines.map((line) => `  ${line}`).join('\n')}${blocks.length ? `\n\n${blocks.map((line) => `  ${line}`).join('\n')}` : ''}\n}`;
    });
    return ['generator client {\n  provider = "prisma-client-js"\n}', 'datasource db {\n  provider = "postgresql"\n  url      = env("DATABASE_URL")\n}', ...models, ...enums].join('\n\n');
}

function toDrizzle(schema: Schema): string {
    const used = new Set<string>(['pgTable']);
    const use = (name: string) => { used.add(name); return name; };
    const js = (value: string) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
    const names = new Map<string, string>();
    for (const { name } of schema.tables) { let id = camel(name); if (RESERVED_JS.test(id)) id += 'Table'; while (Array.from(names.values()).includes(id)) id += '2'; names.set(name, id); }
    const enums: string[] = [];
    const tables = sorted(schema).map((table) => {
        const at = (name: string) => `table.${camel(name)}`;
        const rows = table.columns.map((column) => {
            const { family, args, array } = kindOf(column);
            const [first, second] = args.split(',');
            const name = js(column.name);
            let code: string;
            if (family === 'enum') { const id = `${names.get(table.name)}${pascal(column.name)}`; enums.push(`export const ${id} = ${use('pgEnum')}(${js(`${table.name}_${column.name}`)}, [${column.values!.map(js).join(', ')}]);`); code = `${id}(${name})`; }
            else {
                const [builder, options] = ({ int: ['integer'], big: ['bigint', "{ mode: 'number' }"], small: ['smallint'], decimal: ['numeric', first ? `{ precision: ${first}${second ? `, scale: ${second}` : ''} }` : ''], float: ['real'], double: ['doublePrecision'], varchar: args && args !== 'max' ? ['varchar', `{ length: ${first} }`] : ['text'], char: ['char', `{ length: ${first || 1} }`], text: ['text'], bool: ['boolean'], date: ['date'], time: ['time'], datetime: ['timestamp'], zoned: ['timestamp', '{ withTimezone: true }'], json: ['jsonb'], uuid: ['uuid'], bytes: ['text'], enum: ['text'], other: ['text'] } as Record<Family, [string, string?]>)[family];
                code = `${use(builder)}(${name}${options ? `, ${options}` : ''})`;
            }
            if (array) code += '.array()';
            const single = same(table.primary, [column.name]);
            if (single) code += '.primaryKey()';
            if (column.auto && /^(?:int|big|small)$/.test(family)) code += '.generatedByDefaultAsIdentity()';
            if (!column.nullable && !single) code += '.notNull()';
            if (!single && table.uniques.some((columns) => same(columns, [column.name]))) code += '.unique()';
            const fallback = fallbackOf(column);
            if (fallback?.kind === 'now') code += '.defaultNow()';
            if (fallback?.kind === 'uuid') code += family === 'uuid' ? '.defaultRandom()' : '';
            if (fallback?.kind === 'value' && !array && family !== 'json' && family !== 'bytes') { const plain = fallback.value.replace(/^'([\s\S]*)'$/, '$1').replace(/''/g, "'"); code += /^(?:int|big|small|float|double)$/.test(family) ? `.default(${Number(plain)})` : family === 'bool' ? `.default(${plain === 'true'})` : family === 'datetime' || family === 'zoned' ? '' : `.default(${js(plain)})`; }
            const link = table.links.find(({ columns, table: name, targets }) => same(columns, [column.name]) && names.has(name) && targets.length === 1);
            if (link) {
                const options = [link.onDelete && `onDelete: ${js(link.onDelete.toLowerCase())}`, link.onUpdate && `onUpdate: ${js(link.onUpdate.toLowerCase())}`].filter(Boolean).join(', ');
                const circular = link.table === table.name || schema.tables.find(({ name: other }) => other === link.table)?.links.some(({ table: other }) => other === table.name);
                if (circular) use('type AnyPgColumn');
                code += `.references(()${circular ? ': AnyPgColumn' : ''} => ${names.get(link.table)}.${camel(link.targets[0])}${options ? `, { ${options} }` : ''})`;
            }
            return `    ${camel(column.name)}: ${code},`;
        });
        const extras: string[] = [];
        if (table.primary.length > 1) extras.push(`${use('primaryKey')}({ columns: [${table.primary.map(at).join(', ')}] })`);
        table.uniques.filter((columns) => columns.length > 1 && !same(columns, table.primary)).forEach((columns) => extras.push(`${use('unique')}().on(${columns.map(at).join(', ')})`));
        table.indexes.filter(({ columns }) => columns.every(isName)).forEach(({ columns, unique }) => extras.push(`${use(unique ? 'uniqueIndex' : 'index')}(${js(`${table.name}_${columns.join('_')}_idx`)}).on(${columns.map(at).join(', ')})`));
        table.links.filter(({ columns, table: name, targets }) => columns.length > 1 && names.has(name) && targets.length === columns.length).forEach((link) => extras.push(`${use('foreignKey')}({ columns: [${link.columns.map(at).join(', ')}], foreignColumns: [${link.targets.map((name) => `${names.get(link.table)}.${camel(name)}`).join(', ')}] })`));
        return `export const ${names.get(table.name)} = pgTable(${js(table.name)}, {\n${rows.join('\n')}\n}${extras.length ? `, (table) => [\n${extras.map((line) => `    ${line},`).join('\n')}\n]` : ''});`;
    });
    return [`import { ${Array.from(used).sort((a, b) => a.replace('type ', '').localeCompare(b.replace('type ', ''))).join(', ')} } from 'drizzle-orm/pg-core';`, ...(enums.length ? [enums.join('\n')] : []), ...tables].join('\n\n');
}
const RESERVED_JS = /^(?:boolean|break|case|catch|char|class|const|continue|date|default|delete|do|else|enum|export|extends|false|finally|for|foreignKey|function|if|import|in|index|integer|interface|json|jsonb|new|null|numeric|package|primaryKey|private|public|return|static|super|switch|text|this|throw|time|timestamp|true|try|typeof|unique|uuid|var|varchar|void|while|with|yield)$/;

function toMermaid(schema: Schema): string {
    const id = (name: string) => (/^[A-Za-z_][\w-]*$/.test(name) ? name : `"${name.replace(/"/g, '')}"`);
    const word = (value: string) => value.replace(/\s*\([^)]*\)/g, '').replace(/[^\w[\]]+/g, '_').replace(/^_+|_+$/g, '').replace(/^(?=\d)/, 't') || 'value';
    const lines = schema.tables.flatMap((table) => table.links.filter(({ table: name }) => schema.tables.some((other) => other.name === name)).map((link) => {
        const optional = link.columns.some((name) => table.columns.find((column) => column.name === name)?.nullable);
        return `    ${id(link.table)} ${optional ? '|o' : '||'}--${oneToOne(table, link.columns) ? 'o|' : 'o{'} ${id(table.name)} : "${link.columns.join(', ')}"`;
    }));
    const boxes = schema.tables.map((table) => `    ${id(table.name)} {\n${table.columns.map((column) => {
        const marks = [table.primary.includes(column.name) && 'PK', table.links.some(({ columns }) => columns.includes(column.name)) && 'FK', oneToOne({ ...table, primary: [] }, [column.name]) && 'UK'].filter(Boolean).join(', ');
        return `        ${word(column.values ? 'enum' : column.type)} ${column.name.replace(/[^\w-]/g, '_')}${marks ? ` ${marks}` : ''}`;
    }).join('\n')}\n    }`);
    return ['erDiagram', ...lines, ...boxes].join('\n');
}

export function writeSchema(schema: Schema, target: Target): string {
    if (target === 'prisma') return toPrisma(schema);
    if (target === 'drizzle') return toDrizzle(schema);
    if (target === 'mermaid') return toMermaid(schema);
    return toSql(schema, target);
}

export interface Remark { table: string; title: string; text: string; sql?: string }

/** Looks for mistakes that a database accepts without a word. */
export function reviewSchema(schema: Schema): Remark[] {
    const remarks: Remark[] = [];
    const q = (name: string) => quote(name, '"');
    for (const table of schema.tables) {
        const add = (title: string, why: string, sql?: string) => remarks.push({ table: table.name, title, text: why, sql });
        if (!table.primary.length) add(`${table.name} has no primary key`, 'Two identical rows can’t be told apart, and many tools refuse to update or replicate such a table.');
        const leading = (columns: string[]) => [table.primary, ...table.uniques, ...table.indexes.map((index) => index.columns)].some((index) => columns.every((name) => index.slice(0, columns.length).includes(name)));
        for (const link of table.links) {
            const parent = schema.tables.find(({ name }) => name === link.table);
            const label = `${table.name}.${link.columns.join(', ')}`;
            if (!parent) { add(`${label} points to ${link.table}, which is not in this text`, 'Paste that table too, and the link appears in the diagram.'); continue; }
            if (!schema.mysql && !leading(link.columns)) add(`${label} has no index`, `Every search for the ${table.name} of one row in ${link.table}, and every delete in ${link.table}, reads the whole table. PostgreSQL, SQLite and SQL Server don’t add this index by themselves.`, `CREATE INDEX ON ${q(table.name)} (${link.columns.map(q).join(', ')});`);
            link.columns.forEach((name, index) => {
                const from = table.columns.find((column) => column.name === name);
                const to = parent.columns.find((column) => column.name === link.targets[index]);
                if (!to && link.targets[index]) add(`${label} points to a column that doesn’t exist`, `${link.table} has no column ${link.targets[index]}.`);
                if (!from || !to) return;
                const [a, b] = [kindOf(from).family, kindOf(to).family];
                const near = [['varchar', 'text', 'char', 'enum'], ['datetime', 'zoned']].some((group) => group.includes(a) && group.includes(b));
                if (a !== b && !near && a !== 'other' && b !== 'other') add(`${label} is ${from.type}, but ${link.table}.${to.name} is ${to.type}`, a === 'int' && b === 'big' ? 'It works until the numbers pass 2,147,483,647. Then new rows can’t be linked any more.' : 'Give both the same type. MySQL refuses this link, and other databases have to convert every value.');
            });
        }
        for (const column of table.columns) {
            const { family, args } = kindOf(column);
            if ((family === 'float' || family === 'double') && /price|amount|total|cost|balance|salary|fee|tax|payment/i.test(column.name)) add(`${table.name}.${column.name} stores money as ${column.type}`, 'Such numbers can’t hold 0.10 exactly, so sums drift by a cent. Use numeric(12,2), or whole cents in a bigint.');
            if (/^password(?:_?hash)?$/i.test(column.name) && (family === 'varchar' || family === 'char') && Number(args) && Number(args) < 60) add(`${table.name}.${column.name} is too short for a password hash`, 'bcrypt needs 60 characters and Argon2 about 97. If the column holds passwords as they are typed, hash them first.');
            const guess = column.name.match(/^(.+?)_?id$/i)?.[1]?.replace(/_$/, '').toLowerCase();
            const target = guess && !table.links.some(({ columns }) => columns.includes(column.name)) && !table.primary.includes(column.name) ? schema.tables.find(({ name }) => [guess, `${guess}s`, `${guess}es`, guess.replace(/y$/, 'ies')].includes(name.toLowerCase())) : undefined;
            if (target?.primary.length === 1) add(`${table.name}.${column.name} looks like a link to ${target.name}, but isn’t one`, 'Without a foreign key, the database accepts numbers that lead nowhere.', `ALTER TABLE ${q(table.name)} ADD FOREIGN KEY (${q(column.name)}) REFERENCES ${q(target.name)} (${q(target.primary[0])});`);
        }
        table.indexes.forEach((index, at) => {
            const wider = [table.primary, ...table.uniques, ...table.indexes.filter((_, other) => other !== at).map(({ columns }) => columns)].find((columns) => columns.length > index.columns.length && index.columns.every((name, place) => columns[place] === name));
            if (wider && !index.unique) add(`${table.name} has an index on ${index.columns.join(', ')} that isn’t needed`, `The index on ${wider.join(', ')} starts with the same column${index.columns.length > 1 ? 's' : ''} and does its work too. Each index makes writing slower.`);
        });
    }
    return remarks;
}
