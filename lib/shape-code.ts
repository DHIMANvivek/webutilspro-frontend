import { camel, pascal, type Field, type NamedShape, type Shape } from './shape';

const isPlainKey = (name: string) => /^[A-Za-z_$][\w$]*$/.test(name);
const key = (name: string) => (isPlainKey(name) ? name : JSON.stringify(name));
const quote = (value: string | number | boolean) => (typeof value === 'string' ? `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'` : String(value));
const indent = (text: string) => text.replace(/\n/g, '\n    ');

/** Puts types after the ones they use. Types that need each other stay in their order. */
function sorted(types: NamedShape[]): NamedShape[] {
    const byName = new Map(types.map((type) => [type.name, type]));
    const done = new Set<string>(), busy = new Set<string>(), order: NamedShape[] = [];
    const visit = (type: NamedShape) => {
        if (done.has(type.name) || busy.has(type.name)) return;
        busy.add(type.name);
        for (const name of [...(type.extends ?? []), ...refs(type.shape)]) { const next = byName.get(name); if (next) visit(next); }
        done.add(type.name);
        order.push(type);
    };
    types.forEach(visit);
    return order;
}

function refs(shape: Shape): string[] {
    if (shape.kind === 'ref') return [shape.name];
    if (shape.kind === 'object') return shape.fields.flatMap((field) => refs(field.shape));
    if (shape.kind === 'array' || shape.kind === 'record') return refs(shape.of);
    return shape.kind === 'union' || shape.kind === 'both' || shape.kind === 'tuple' ? shape.of.flatMap(refs) : [];
}

/** Types that contain themselves, directly or through others. */
function loops(types: NamedShape[]): Set<string> {
    const next = new Map(types.map((type) => [type.name, [...(type.extends ?? []), ...refs(type.shape)]]));
    const reaches = (from: string, to: string, seen = new Set<string>()): boolean => (next.get(from) ?? []).some((name) => name === to || (!seen.has(name) && (seen.add(name), reaches(name, to, seen))));
    return new Set(types.filter((type) => reaches(type.name, type.name)).map((type) => type.name));
}

/* ---------- TypeScript ---------- */

function tsType(shape: Shape): string {
    switch (shape.kind) {
        case 'integer': case 'number': return 'number';
        case 'boolean': case 'bigint': case 'null': return shape.kind;
        case 'date': return 'Date';
        case 'unknown': return 'unknown';
        case 'literal': return shape.values.map(quote).join(' | ');
        case 'array': { const inner = tsType(shape.of); return /[ |&]/.test(inner) && !inner.startsWith('{') ? `(${inner})[]` : `${inner}[]`; }
        case 'tuple': return `[${shape.of.map(tsType).join(', ')}]`;
        case 'record': return `Record<string, ${tsType(shape.of)}>`;
        case 'union': return shape.of.map(tsType).join(' | ');
        case 'both': return shape.of.map((item) => (item.kind === 'union' || item.kind === 'literal' ? `(${tsType(item)})` : tsType(item))).join(' & ');
        case 'ref': return shape.name;
        case 'object': return tsBody(shape.fields);
        default: return 'string';
    }
}

const tsBody = (fields: Field[]) => (fields.length ? `{\n${fields.map(({ name, shape, optional, nullable }) => `    ${key(name)}${optional ? '?' : ''}: ${indent(tsType(shape))}${nullable ? ' | null' : ''};`).join('\n')}\n}` : 'Record<string, never>');

const tsDeclaration = ({ name, shape, extends: bases }: NamedShape) => (shape.kind === 'object' && (shape.fields.length || bases)
    ? `export interface ${name} ${bases ? `extends ${bases.join(', ')} ` : ''}${shape.fields.length ? tsBody(shape.fields) : '{}'}`
    : `export type ${name} = ${tsType(shape)};`);

export const toTypeScript = (types: NamedShape[]) => types.map(tsDeclaration).join('\n\n');

/* ---------- Zod ---------- */

export function toZod(types: NamedShape[], version: 3 | 4 = 4): string {
    const known = new Set(types.map((type) => type.name));
    const circular = loops(types);
    const schemaName = (name: string) => `${camel(name.replace(/\./g, ' '))}Schema`;
    const missing = new Set<string>();
    const done = new Set<string>();
    const v4 = version === 4;

    const zod = (shape: Shape): string => {
        switch (shape.kind) {
            case 'email': case 'url': case 'uuid': return v4 ? `z.${shape.kind}()` : `z.string().${shape.kind}()`;
            case 'datetime': return v4 ? 'z.iso.datetime({ offset: true })' : 'z.string().datetime({ offset: true })';
            case 'day': return v4 ? 'z.iso.date()' : 'z.string().date()';
            case 'integer': return v4 ? 'z.int()' : 'z.number().int()';
            case 'unknown': return `z.unknown()${shape.why ? ` /* ${shape.why} */` : ''}`;
            case 'literal': return shape.values.length > 1 && shape.values.every((value) => typeof value === 'string') ? `z.enum([${shape.values.map(quote).join(', ')}])`
                : shape.values.length > 1 ? `z.union([${shape.values.map((value) => `z.literal(${quote(value)})`).join(', ')}])` : `z.literal(${quote(shape.values[0])})`;
            case 'array': return `z.array(${zod(shape.of)})`;
            case 'tuple': return `z.tuple([${shape.of.map(zod).join(', ')}])`;
            case 'record': return `z.record(z.string(), ${zod(shape.of)})`;
            case 'union': {
                const others = shape.of.filter((item) => item.kind !== 'null');
                const inner = others.length > 1 ? `z.union([${others.map(zod).join(', ')}])` : zod(others[0]);
                return others.length < shape.of.length ? `${inner}.nullable()` : inner;
            }
            case 'both': return shape.of.slice(1).reduce((text, item) => `z.intersection(${text}, ${zod(item)})`, zod(shape.of[0]));
            case 'object': return body(shape.fields);
            case 'ref':
                if (!known.has(shape.name)) { missing.add(shape.name); return `z.unknown() /* ${shape.name} */`; }
                return done.has(shape.name) ? schemaName(shape.name) : `z.lazy(() => ${schemaName(shape.name)})`;
            default: return `z.${shape.kind}()`;
        }
    };
    const fieldsOf = (fields: Field[]) => (fields.length ? `{\n${fields.map(({ name, shape, optional, nullable }) => `    ${key(name)}: ${indent(zod(shape))}${nullable && optional ? '.nullish()' : nullable ? '.nullable()' : optional ? '.optional()' : ''},`).join('\n')}\n}` : '{}');
    const body = (fields: Field[]) => `z.object(${fieldsOf(fields)})`;

    const blocks = sorted(types).map((type) => {
        const { name, shape } = type;
        const bases = (type.extends ?? []).filter((base) => known.has(base));
        (type.extends ?? []).filter((base) => !known.has(base)).forEach((base) => missing.add(base));
        const code = bases.length && shape.kind === 'object'
            ? `${schemaName(bases[0])}${bases.slice(1).map((base) => `.extend(${schemaName(base)}.shape)`).join('')}.extend(${fieldsOf(shape.fields)})`
            : zod(shape);
        done.add(name);
        // TypeScript can't work out a type that contains itself, so it is written down. Zod 3 treats unknown fields as optional.
        const written = v4 || shape.kind !== 'object' ? shape : { ...shape, fields: shape.fields.map((field) => ({ ...field, optional: field.optional || field.shape.kind === 'unknown' })) };
        return circular.has(name)
            ? `${tsDeclaration({ ...type, shape: written, extends: bases.length ? bases : undefined })}\nexport const ${schemaName(name)}: z.ZodType<${name}> = ${code};`
            : `export const ${schemaName(name)} = ${code};\nexport type ${name} = z.infer<typeof ${schemaName(name)}>;`;
    });
    const note = missing.size ? `// Not in your code, so nothing is checked there: ${Array.from(missing).join(', ')}\n` : '';
    return `import { z } from 'zod';\n${note}\n${blocks.join('\n\n')}`;
}

/* ---------- Mongoose ---------- */

export function toMongoose(types: NamedShape[]): string {
    const root = types[types.length - 1];
    const known = new Map(types.map((type) => [type.name, type]));
    const model = root.shape.kind === 'array' && root.shape.of.kind === 'ref' ? known.get(root.shape.of.name)! : root;
    if (model.shape.kind !== 'object') return '// A database model needs an object. Paste { ... } or a list of objects.';

    const used = sorted([model, ...types.filter((type) => type !== model && type.shape.kind === 'object' && needs(model, known).has(type.name))]);
    const nameOf = (name: string) => `${camel(name)}Schema`;
    const type = (shape: Shape): string => {
        switch (shape.kind) {
            case 'integer': case 'number': return 'Number';
            case 'boolean': return 'Boolean';
            case 'datetime': case 'day': case 'date': return 'Date';
            case 'array': return `[${shape.of.kind === 'union' ? 'Schema.Types.Mixed' : type(shape.of)}]`;
            case 'ref': return nameOf(shape.name);
            case 'union': case 'unknown': case 'null': case 'record': case 'object': case 'both': case 'tuple': return 'Schema.Types.Mixed';
            case 'bigint': return 'BigInt';
            default: return 'String';
        }
    };
    const block = (item: NamedShape, isRoot: boolean) => {
        const fields = (item.shape as { fields: Field[] }).fields
            // MongoDB makes _id by itself.
            .filter((field) => field.name !== '_id' && field.name !== '__v' && !(isRoot && ['createdAt', 'updatedAt'].includes(field.name)))
            .map(({ name, shape, optional, nullable }) => {
                const extra = shape.kind === 'email' ? ', trim: true, lowercase: true' : shape.kind === 'literal' ? `, enum: [${shape.values.map(quote).join(', ')}]` : '';
                // Mongoose refuses an empty text or list for a required field, and null always.
                return `    ${key(name)}: { type: ${type(shape)}${optional || nullable || shape.kind === 'null' || shape.kind === 'unknown' ? '' : ', required: true'}${extra} },`;
            });
        const options = isRoot ? ', { timestamps: true }' : ', { _id: false }';
        return `const ${nameOf(item.name)} = new Schema({\n${fields.join('\n')}\n}${options});`;
    };
    const name = model.name === 'Root' ? 'Item' : model.name;
    return `import { Schema, model } from 'mongoose';\n\n${used.map((item) => block(item, item === model)).join('\n\n')}\n\nexport const ${name} = model('${name}', ${nameOf(model.name)});`;
}

function needs(type: NamedShape, known: Map<string, NamedShape>, seen = new Set<string>()): Set<string> {
    for (const name of refs(type.shape)) if (!seen.has(name) && known.has(name)) { seen.add(name); needs(known.get(name)!, known, seen); }
    return seen;
}

/* ---------- Prisma ---------- */

export function toPrisma(types: NamedShape[]): string {
    const root = types[types.length - 1];
    const model = root.shape.kind === 'array' && root.shape.of.kind === 'ref' ? types.find((type) => type.name === (root.shape as { of: { name: string } }).of.name)! : root;
    if (model.shape.kind !== 'object') return '// A database model needs an object. Paste { ... } or a list of objects.';
    const simple = (shape: Shape): string | null => ({ integer: 'Int', number: 'Float', boolean: 'Boolean', datetime: 'DateTime', date: 'DateTime', bigint: 'BigInt', string: 'String', email: 'String', url: 'String', uuid: 'String', day: 'String', literal: 'String' } as Record<string, string>)[shape.kind] ?? null;
    const rows: [string, string, string][] = [];
    const hasId = model.shape.fields.some((field) => field.name === 'id');
    if (!hasId) rows.push(['id', 'String', '@id @default(cuid())']);
    for (const { name, shape, optional, nullable } of model.shape.fields) {
        // Prisma allows letters, digits and _ in names. The real name is kept with @map.
        const clean = /^[A-Za-z]\w*$/.test(name) ? name : camel(name);
        const list = shape.kind === 'array' ? simple(shape.of) : null;
        const type = list ? `${list}[]` : `${simple(shape) ?? 'Json'}${optional || nullable || shape.kind === 'null' ? '?' : ''}`;
        const marks = [name === 'id' && '@id', name === 'id' && shape.kind === 'uuid' && '@default(uuid())', name === 'email' && '@unique', clean !== name && `@map("${name}")`].filter(Boolean).join(' ');
        rows.push([clean, name === 'id' ? type.replace('?', '') : type, marks]);
    }
    const wide = (column: 0 | 1) => Math.max(...rows.map((row) => row[column].length));
    const name = model.name === 'Root' ? 'Item' : model.name;
    return `model ${name} {\n${rows.map(([field, type, marks]) => `  ${field.padEnd(wide(0))} ${marks ? `${type.padEnd(wide(1))} ${marks}` : type}`).join('\n')}\n}`;
}

/* ---------- React ---------- */

export function toHook(types: NamedShape[]): string {
    const root = types[types.length - 1];
    const isList = root.shape.kind === 'array';
    const single = root.shape.kind === 'array' && root.shape.of.kind === 'ref' ? root.shape.of.name : root.name;
    const path = `${camel(single === 'Root' ? 'item' : single)}s`;
    const hook = isList ? `use${pascal(path)}` : `use${single === 'Root' ? 'Item' : single}`;
    return `import { useQuery } from '@tanstack/react-query';

${toTypeScript(types)}

export function ${hook}(${isList ? '' : 'id: string'}) {
    return useQuery({
        queryKey: ['${path}'${isList ? '' : ', id'}],
        queryFn: async ({ signal }): Promise<${root.name}> => {
            const response = await fetch(${isList ? `'/api/${path}'` : `\`/api/${path}/\${encodeURIComponent(id)}\``}, { signal });
            if (!response.ok) throw new Error(\`The server answered with \${response.status}\`);
            return response.json();
        },
    });
}`;
}

/* ---------- Test data ---------- */

const FAKES: [RegExp, string][] = [
    [/first.?name/i, 'faker.person.firstName()'], [/last.?name|surname/i, 'faker.person.lastName()'], [/user.?name|login|handle/i, 'faker.internet.username()'],
    [/company|organi[sz]ation|employer/i, 'faker.company.name()'], [/product|title/i, 'faker.commerce.productName()'], [/^name$|full.?name|author|customer/i, 'faker.person.fullName()'],
    [/phone|mobile|tel$/i, 'faker.phone.number()'], [/avatar|image|photo|picture/i, 'faker.image.url()'], [/city|town/i, 'faker.location.city()'], [/country/i, 'faker.location.country()'],
    [/zip|post.?code/i, 'faker.location.zipCode()'], [/street|address/i, 'faker.location.streetAddress()'], [/bio|description|text|comment|message|summary|note/i, 'faker.lorem.sentence()'],
    [/currency/i, 'faker.finance.currencyCode()'], [/colou?r/i, 'faker.color.human()'], [/slug/i, 'faker.lorem.slug()'], [/(?:^|_)id$|Id$/, 'faker.string.uuid()'],
];

export function toFaker(types: NamedShape[]): string {
    const known = new Set(types.map((type) => type.name));
    const fake = (shape: Shape, name: string): string => {
        switch (shape.kind) {
            case 'email': return 'faker.internet.email()';
            case 'url': return /avatar|image|photo|picture|logo/i.test(name) ? 'faker.image.url()' : 'faker.internet.url()';
            case 'uuid': return 'faker.string.uuid()';
            case 'datetime': return 'faker.date.recent().toISOString()';
            case 'day': return 'faker.date.recent().toISOString().slice(0, 10)';
            case 'date': return 'faker.date.recent()';
            case 'boolean': return 'faker.datatype.boolean()';
            case 'bigint': return 'faker.number.bigInt()';
            case 'integer': return `faker.number.int({ min: 1, max: ${/age/i.test(name) ? 90 : /year/i.test(name) ? 2030 : 1000} })`;
            case 'number': return /lat/i.test(name) ? 'faker.location.latitude()' : /lon|lng/i.test(name) ? 'faker.location.longitude()' : 'faker.number.float({ min: 1, max: 1000, fractionDigits: 2 })';
            case 'literal': return shape.values.length > 1 ? `faker.helpers.arrayElement([${shape.values.map(quote).join(', ')}] as const)` : quote(shape.values[0]);
            case 'array': return `faker.helpers.multiple(() => ${fake(shape.of, name)}, { count: 3 })`;
            case 'tuple': return `[${shape.of.map((item) => fake(item, name)).join(', ')}]`;
            case 'record': return `{ [faker.word.noun()]: ${fake(shape.of, name)} }`;
            case 'union': return fake(shape.of[0], name);
            case 'both': return `{ ${shape.of.map((item) => `...${fake(item, name)}`).join(', ')} }`;
            case 'object': return body(shape.fields);
            case 'ref': return known.has(shape.name) ? `make${pascal(shape.name)}()` : 'null';
            case 'null': case 'unknown': return 'null';
            default: return FAKES.find(([pattern]) => pattern.test(name))?.[1] ?? 'faker.word.sample()';
        }
    };
    const body = (fields: Field[]) => (fields.length ? `{\n${fields.map((field) => `    ${key(field.name)}: ${indent(fake(field.shape, field.name))},`).join('\n')}\n}` : '{}');
    const blocks = sorted(types).map(({ name, shape }) => `export const make${pascal(name)} = () => (${fake(shape, name)});`);
    return `import { faker } from '@faker-js/faker';\n\n${blocks.join('\n\n')}`;
}
