// Reads the structure of JSON, TypeScript or GraphQL into one common form, which lib/shape-code.ts turns into code.

export type Shape =
    | { kind: 'string' | 'email' | 'url' | 'uuid' | 'datetime' | 'day' | 'number' | 'integer' | 'boolean' | 'date' | 'bigint' | 'null' }
    /** Anything goes. `why` explains what could not be read. */
    | { kind: 'unknown'; why?: string }
    | { kind: 'literal'; values: (string | number | boolean)[] }
    | { kind: 'array'; of: Shape }
    | { kind: 'tuple'; of: Shape[] }
    | { kind: 'record'; of: Shape }
    | { kind: 'union'; of: Shape[] }
    | { kind: 'both'; of: Shape[] }
    | { kind: 'object'; fields: Field[] }
    | { kind: 'ref'; name: string };

export interface Field {
    name: string;
    shape: Shape;
    optional: boolean;
    nullable: boolean;
}

export interface NamedShape {
    name: string;
    shape: Shape;
    /** Names of types this one adds to. */
    extends?: string[];
}

export type SourceKind = 'json' | 'typescript' | 'graphql';

export function guessSource(text: string): SourceKind {
    const start = text.trim();
    if (/^[[{"]/.test(start)) return 'json';
    if (/^(?:type|input|enum|interface|scalar|union|extend|schema|directive|""")[^=]*\{?/.test(start) && /:\s*\[?\w+!?\]?!?\s*(?:@|$|\n|\})/m.test(start) && !/;|\?:|:\s*(?:string|number|boolean)\b|=\s*[{|]/.test(start)) return 'graphql';
    return 'typescript';
}

export const pascal = (text: string) => {
    const name = text.replace(/([a-z\d])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean).map((part) => part[0].toUpperCase() + part.slice(1)).join('');
    return /^\d/.test(name) ? `N${name}` : name || 'Item';
};
export const camel = (text: string) => { const name = pascal(text); return name[0].toLowerCase() + name.slice(1); };

const singular = (text: string) => (/(?:news|status|address|series|species|bus|gas|ss)$/i.test(text) ? text
    : /ies$/i.test(text) ? text.replace(/ies$/i, 'y')
    : /(?:sses|shes|ches|xes|zes)$/i.test(text) ? text.replace(/es$/i, '')
    : /[^s]s$/i.test(text) ? text.slice(0, -1) : text);

/* ---------- JSON ---------- */

const PATTERNS: [Shape['kind'], RegExp][] = [
    ['datetime', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/],
    ['day', /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/],
    ['uuid', /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i],
    ['email', /^[\w.+-]+@[a-z\d-]+(?:\.[a-z\d-]+)*\.[a-z]{2,}$/i],
    ['url', /^https?:\/\/[^\s/]+\.[^\s]+$/i],
];

/** Looks at every example of one value, so that list items with missing keys or other types are covered too. */
export function inferJson(values: unknown[]): Shape {
    const real = values.filter((value) => value !== null && value !== undefined);
    if (!real.length) return values.length ? { kind: 'null' } : { kind: 'unknown' };

    const groups = new Map<string, unknown[]>();
    for (const value of real) {
        const type = Array.isArray(value) ? 'array' : typeof value;
        groups.set(type, [...(groups.get(type) ?? []), value]);
    }
    const shapes = Array.from(groups).map(([type, items]): Shape => {
        if (type === 'string') return { kind: PATTERNS.find(([, pattern]) => items.every((item) => pattern.test(item as string)))?.[0] ?? 'string' } as Shape;
        if (type === 'number') return { kind: items.every(Number.isInteger) ? 'integer' : 'number' };
        if (type === 'boolean') return { kind: 'boolean' };
        if (type === 'array') return { kind: 'array', of: nullableShape((items as unknown[][]).flat(1)) };
        const names = Array.from(new Set(items.flatMap((item) => Object.keys(item as object))));
        return {
            kind: 'object',
            fields: names.map((name) => {
                const own = items.filter((item) => Object.prototype.hasOwnProperty.call(item, name)).map((item) => (item as Record<string, unknown>)[name]);
                const nullable = own.some((value) => value === null) && own.some((value) => value !== null);
                return { name, shape: inferJson(own), optional: own.length < items.length, nullable };
            }),
        };
    });
    return shapes.length === 1 ? shapes[0] : { kind: 'union', of: shapes };
}

const nullableShape = (values: unknown[]): Shape => {
    const shape = inferJson(values);
    return values.includes(null) && shape.kind !== 'null' ? { kind: 'union', of: [shape, { kind: 'null' }] } : shape;
};

const same = (a: Shape, b: Shape) => JSON.stringify(a) === JSON.stringify(b);

/** Gives every object inside a name of its own, so the code doesn't become one deep block. */
export function nameObjects(root: Shape, rootName: string): NamedShape[] {
    const found: NamedShape[] = [];
    const visit = (shape: Shape, name: string): Shape => {
        if (shape.kind === 'array') return { kind: 'array', of: visit(shape.of, singular(name)) };
        if (shape.kind === 'union') return { kind: 'union', of: shape.of.map((item) => visit(item, name)) };
        if (shape.kind !== 'object') return shape;
        const fields = shape.fields.map((field) => ({ ...field, shape: visit(field.shape, field.name) }));
        const own: Shape = { kind: 'object', fields };
        const base = pascal(name);
        let free = base;
        for (let i = 2; ; i++) {
            const taken = found.find((item) => item.name === free);
            if (!taken) break;
            if (same(taken.shape, own)) return { kind: 'ref', name: free };
            free = `${base}${i}`;
        }
        found.push({ name: free, shape: own });
        return { kind: 'ref', name: free };
    };
    const top = visit(root, rootName);
    // A list or a single value at the top gets a name as well.
    if (top.kind !== 'ref') found.push({ name: pascal(found.some((item) => item.name === pascal(rootName)) ? `${rootName}List` : rootName), shape: top });
    return found;
}

/* ---------- TypeScript ---------- */

type Node = { type: string; [key: string]: unknown };

const SIMPLE: Record<string, Shape> = {
    TSStringKeyword: { kind: 'string' }, TSNumberKeyword: { kind: 'number' }, TSBooleanKeyword: { kind: 'boolean' }, TSBigIntKeyword: { kind: 'bigint' },
    TSNullKeyword: { kind: 'null' }, TSAnyKeyword: { kind: 'unknown' }, TSUnknownKeyword: { kind: 'unknown' }, TSObjectKeyword: { kind: 'record', of: { kind: 'unknown' } },
};

function literalOf(node: Node): string | number | boolean | undefined {
    if (node.type === 'UnaryExpression' && node.operator === '-') { const value = literalOf(node.argument as Node); return typeof value === 'number' ? -value : undefined; }
    if (node.type === 'TemplateLiteral' && (node.expressions as Node[] | undefined)?.length === 0) return (node.quasis as { value: { cooked: string } }[])[0].value.cooked;
    return ['string', 'number', 'boolean'].includes(typeof node.value) ? (node.value as string) : undefined;
}

const nameOf = (node: Node): string => (node.type === 'TSQualifiedName' ? `${nameOf(node.left as Node)}.${nameOf(node.right as Node)}` : String(node.name ?? literalOf(node) ?? ''));

function readType(node: Node | undefined, generics: Set<string>): Shape {
    if (!node) return { kind: 'unknown' };
    if (SIMPLE[node.type]) return SIMPLE[node.type];
    const read = (inner: unknown) => readType(inner as Node, generics);
    switch (node.type) {
        case 'TSParenthesizedType': case 'TSOptionalType': case 'TSRestType': case 'TSNamedTupleMember':
            return read(node.typeAnnotation ?? node.elementType);
        case 'TSTypeOperator':
            return node.operator === 'keyof' ? { kind: 'string' } : read(node.typeAnnotation);
        case 'TSArrayType': return { kind: 'array', of: read(node.elementType) };
        case 'TSTupleType': return { kind: 'tuple', of: (node.elementTypes as Node[]).map(read) };
        case 'TSLiteralType': {
            const value = literalOf(node.literal as Node);
            return value === undefined ? { kind: 'string' } : { kind: 'literal', values: [value] };
        }
        case 'TSUnionType': return union((node.types as Node[]).filter((item) => item.type !== 'TSUndefinedKeyword').map(read));
        case 'TSIntersectionType': return { kind: 'both', of: (node.types as Node[]).map(read) };
        case 'TSTypeLiteral': return readMembers(node.members as Node[], generics);
        case 'TSFunctionType': case 'TSConstructorType': return { kind: 'unknown', why: 'a function' };
        case 'TSTypeReference': case 'TSExpressionWithTypeArguments': case 'TSInterfaceHeritage': case 'TSClassImplements': {
            const name = nameOf((node.typeName ?? node.expression) as Node);
            const args = ((node.typeArguments ?? node.typeParameters) as { params?: Node[] } | undefined)?.params ?? [];
            if (['Array', 'ReadonlyArray', 'Set', 'ReadonlySet'].includes(name)) return name.includes('Set') ? { kind: 'unknown', why: 'a Set' } : { kind: 'array', of: read(args[0]) };
            if (name === 'Record') return { kind: 'record', of: read(args[1]) };
            if (name === 'Date') return { kind: 'date' };
            if (['Readonly', 'Required', 'NonNullable', 'Promise', 'Awaited'].includes(name)) return read(args[0]);
            if (['String', 'Number', 'Boolean'].includes(name)) return { kind: name.toLowerCase() as 'string' };
            if (generics.has(name)) return { kind: 'unknown', why: `the type parameter ${name}` };
            if (['Partial', 'Pick', 'Omit', 'Map', 'Exclude', 'Extract', 'ReturnType', 'Parameters'].includes(name)) return { kind: 'unknown', why: `${name}<...>` };
            return { kind: 'ref', name };
        }
        default: return { kind: 'unknown', why: 'a type this page can\'t read' };
    }
}

/** 'a' | 'b' becomes one list of values. */
function union(shapes: Shape[]): Shape {
    const flat = shapes.flatMap((shape) => (shape.kind === 'union' ? shape.of : [shape]));
    const values = flat.flatMap((shape) => (shape.kind === 'literal' ? shape.values : []));
    const others = flat.filter((shape, i) => shape.kind !== 'literal' && flat.findIndex((other) => same(other, shape)) === i);
    const all: Shape[] = values.length ? [{ kind: 'literal', values: Array.from(new Set(values)) }, ...others] : others;
    return all.length === 1 ? all[0] : all.length ? { kind: 'union', of: all } : { kind: 'unknown' };
}

/** string | null as a field becomes a nullable string. */
function field(name: string, shape: Shape, optional: boolean): Field {
    if (shape.kind !== 'union' || !shape.of.some((item) => item.kind === 'null')) return { name, shape, optional, nullable: false };
    return { name, shape: union(shape.of.filter((item) => item.kind !== 'null')), optional, nullable: true };
}

function readMembers(members: Node[], generics: Set<string>): Shape {
    const fields: Field[] = [];
    let extra: Shape | null = null;
    for (const member of members) {
        if (member.type === 'TSIndexSignature') { extra = readType((member.typeAnnotation as Node | undefined)?.typeAnnotation as Node, generics); continue; }
        const key = member.key as Node | undefined;
        if (!key) continue;
        const annotation = (member.typeAnnotation as Node | undefined)?.typeAnnotation as Node | undefined;
        const undefinedToo = annotation?.type === 'TSUnionType' && (annotation.types as Node[]).some((item) => item.type === 'TSUndefinedKeyword');
        const shape: Shape = member.type === 'TSMethodSignature' ? { kind: 'unknown', why: 'a function' } : readType(annotation, generics);
        fields.push(field(nameOf(key), shape, Boolean(member.optional) || undefinedToo));
    }
    if (extra && !fields.length) return { kind: 'record', of: extra };
    return { kind: 'object', fields };
}

/** `body` is the list of statements from Babel's parser. */
export function readTypeScript(body: Node[]): NamedShape[] {
    const found: NamedShape[] = [];
    for (const statement of body) {
        const node = (statement.type.startsWith('Export') && statement.declaration ? statement.declaration : statement) as Node;
        const generics = new Set(((node.typeParameters as { params?: Node[] } | undefined)?.params ?? []).map((item) => (typeof item.name === 'string' ? item.name : nameOf(item.name as Node))));
        const name = node.id ? nameOf(node.id as Node) : '';
        if (node.type === 'TSInterfaceDeclaration') {
            const bases = ((node.extends as Node[] | undefined) ?? []).map((item) => readType(item.type.startsWith('TS') ? item : { ...item, type: 'TSInterfaceHeritage' }, generics)).flatMap((shape) => (shape.kind === 'ref' ? [shape.name] : []));
            found.push({ name, shape: readMembers((node.body as { body: Node[] }).body, generics), ...(bases.length ? { extends: bases } : {}) });
        } else if (node.type === 'TSTypeAliasDeclaration') {
            found.push({ name, shape: readType(node.typeAnnotation as Node, generics) });
        } else if (node.type === 'TSEnumDeclaration') {
            let next = 0;
            const members = ((node.members ?? (node.body as { members?: Node[] } | undefined)?.members) as Node[]) ?? [];
            const values = members.map((member) => {
                const value = member.initializer ? literalOf(member.initializer as Node) : next;
                if (typeof value === 'number') next = value + 1;
                return value ?? nameOf(member.id as Node);
            });
            found.push({ name, shape: { kind: 'literal', values } });
        }
    }
    return found;
}

/* ---------- GraphQL ---------- */

const SCALARS: Record<string, Shape> = {
    String: { kind: 'string' }, ID: { kind: 'string' }, Int: { kind: 'integer' }, Float: { kind: 'number' }, Boolean: { kind: 'boolean' },
    DateTime: { kind: 'datetime' }, Date: { kind: 'day' }, JSON: { kind: 'unknown' }, JSONObject: { kind: 'record', of: { kind: 'unknown' } }, UUID: { kind: 'uuid' }, URL: { kind: 'url' }, EmailAddress: { kind: 'email' },
};

export function readGraphql(definitions: Node[]): NamedShape[] {
    const text = (node: unknown) => (node as { name: { value: string } }).name.value;
    const scalars = new Set(definitions.filter((node) => node.kind === 'ScalarTypeDefinition').map(text));
    const read = (node: Node): { shape: Shape; nullable: boolean } => {
        if (node.kind === 'NonNullType') return { ...read(node.type as unknown as Node), nullable: false };
        if (node.kind === 'ListType') {
            const inner = read(node.type as unknown as Node);
            return { shape: { kind: 'array', of: inner.nullable ? { kind: 'union', of: [inner.shape, { kind: 'null' }] } : inner.shape }, nullable: true };
        }
        const name = text(node);
        return { shape: SCALARS[name] ?? (scalars.has(name) ? { kind: 'unknown', why: `the scalar ${name}` } : { kind: 'ref', name }), nullable: true };
    };
    return definitions.flatMap((node): NamedShape[] => {
        const kind = String(node.kind);
        if (/^(?:Object|InputObject|Interface)Type(?:Definition|Extension)$/.test(kind)) {
            const isInput = kind.startsWith('Input');
            const fields = ((node.fields as Node[]) ?? []).map((item) => { const { shape, nullable } = read(item.type as unknown as Node); return { name: text(item), shape, nullable, optional: isInput && (nullable || Boolean(item.defaultValue)) }; });
            return [{ name: text(node), shape: { kind: 'object', fields } }];
        }
        if (kind === 'EnumTypeDefinition') return [{ name: text(node), shape: { kind: 'literal', values: ((node.values as Node[]) ?? []).map(text) } }];
        if (kind === 'UnionTypeDefinition') return [{ name: text(node), shape: { kind: 'union', of: ((node.types as Node[]) ?? []).map((item) => ({ kind: 'ref', name: text(item) }) as Shape) } }];
        return [];
    });
}

/* ---------- All together ---------- */

/** Reads the text and returns every type in it. Throws a sentence when it can't be read. */
export async function readShapes(text: string, kind: SourceKind, rootName = 'Root'): Promise<NamedShape[]> {
    if (kind === 'json') return nameObjects(inferJson([JSON.parse(text)]), rootName);
    try {
        if (kind === 'typescript') {
            const plugin = (await import('prettier/plugins/babel')) as unknown as { parsers?: Parsers; default?: { parsers: Parsers } };
            const tree = (plugin.parsers ?? plugin.default!.parsers)['babel-ts'].parse(text, {}) as { program: { body: Node[] } };
            const found = readTypeScript(tree.program.body);
            if (!found.length) throw new Error('There is no interface, type or enum in this code.');
            return found;
        }
        const plugin = (await import('prettier/plugins/graphql')) as unknown as { parsers?: Parsers; default?: { parsers: Parsers } };
        const tree = (plugin.parsers ?? plugin.default!.parsers).graphql.parse(text, {}) as { definitions: Node[] };
        const found = readGraphql(tree.definitions);
        if (!found.length) throw new Error('There is no type, input or enum in this schema.');
        return found;
    } catch (error) {
        const { message, loc } = error as { message: string; loc?: { start?: { line: number; column: number } } };
        const clean = message.split('\n')[0].replace(/\s*\(\d+:\d+\)/, '').replace(/^Syntax Error:\s*/, '').replace(/\.$/, '');
        throw new Error(loc?.start ? `Line ${loc.start.line}, column ${loc.start.column}: ${clean}.` : `${clean}.`);
    }
}
type Parsers = Record<string, { parse: (text: string, options: object) => unknown }>;
