// Adds small notes to JavaScript so that a run can be replayed line by line afterwards.
// Works on the text by position, so every line keeps its number.

interface Node { type: string; start: number; end: number; loc: { start: { line: number } }; [key: string]: unknown }
interface Tree { program: Node & { body: Node[]; directives: (Node & { value: { value: string } })[] } }

export class CodeError extends Error {
    constructor(message: string, readonly line: number, readonly column: number) { super(message); }
}

const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null && typeof (value as Node).type === 'string';
const children = (node: Node): Node[] => Object.entries(node).flatMap(([key, value]) => (key === 'loc' || key.endsWith('omments') || key === 'extra' ? [] : Array.isArray(value) ? value.filter(isNode) : isNode(value) ? [value] : []));

/** Names that a pattern such as `{ a, b: [c] }` creates. */
function namesIn(pattern: unknown): string[] {
    if (!isNode(pattern)) return [];
    switch (pattern.type) {
        case 'Identifier': return [pattern.name as string];
        case 'ObjectPattern': return (pattern.properties as Node[]).flatMap((property) => namesIn(property.type === 'RestElement' ? property.argument : property.value));
        case 'ArrayPattern': return (pattern.elements as unknown[]).flatMap(namesIn);
        case 'AssignmentPattern': return namesIn(pattern.left);
        case 'RestElement': return namesIn(pattern.argument);
        default: return [];
    }
}

const isFunction = (node: Node) => /^(?:Function(?:Declaration|Expression)|ArrowFunctionExpression|ObjectMethod|Class(?:Private)?Method)$/.test(node.type);
const declared = (node: Node | null) => (node?.type === 'VariableDeclaration' ? (node.declarations as Node[]).flatMap(({ id }) => namesIn(id)) : []);

/** `var` reaches the whole function, however deep it is written. */
function varsIn(node: Node): string[] {
    if (isFunction(node)) return [];
    return [...(node.type === 'VariableDeclaration' && node.kind === 'var' ? declared(node) : []), ...children(node).flatMap(varsIn)];
}

async function parse(code: string): Promise<Tree> {
    const plugin = (await import('prettier/plugins/babel')) as unknown as { parsers?: Record<string, { parse: (text: string, options: object) => unknown }>; default?: { parsers: Record<string, { parse: (text: string, options: object) => unknown }> } };
    try {
        return await (plugin.parsers ?? plugin.default!.parsers).babel.parse(code, {}) as Tree;
    } catch (error) {
        const { message, loc } = error as { message: string; loc?: { start?: { line: number; column: number }; line?: number; column?: number } };
        const place = loc?.start ?? loc;
        throw new CodeError(message.replace(/\s*\(\d+:\d+\)[\s\S]*$/, ''), place?.line ?? 1, place?.column ?? 1);
    }
}

/**
 * `__t(line, names)` runs before each statement, `__v(line, names, value)` notes what a function returns,
 * and `__r(value)` notes the value of the last expression, as a browser console does.
 */
export async function prepare(code: string): Promise<string> {
    const { program } = await parse(code);
    if (/^(?:Import|Export)/.test(program.body[0]?.type ?? '') || program.body.some(({ type }) => /^(?:Import|Export)/.test(type))) {
        const line = program.body.find(({ type }) => /^(?:Import|Export)/.test(type))!.loc.start.line;
        throw new CodeError('import and export only work in files that belong together. Use "await import(\'https://…\')" for a module from the web, and remove export.', line, 1);
    }
    const edits: { at: number; text: string; order: number }[] = [];
    const insert = (at: number, text: string) => edits.push({ at, text, order: edits.length });
    const scopeOf = (names: string[]) => `()=>[${[...new Set(names)].slice(0, 40).map((name) => `[${JSON.stringify(name)},()=>${name}]`).join(',')}]`;
    const note = (node: Node, names: string[]) => `;__t(${node.loc.start.line},${scopeOf(names)});`;

    const list = (body: Node[], outer: string[]) => {
        const names = [...body.filter(({ type, kind }) => type === 'VariableDeclaration' && kind !== 'var').flatMap(declared), ...outer];
        for (const statement of body) {
            if (statement.type !== 'FunctionDeclaration' && statement.type !== 'EmptyStatement') insert(statement.start, note(statement, names));
            visit(statement, names);
        }
        return names;
    };
    /** The part after `if (…)` or `while (…)`. Without braces it gets some, so that the note belongs to it. */
    const branch = (node: unknown, names: string[]) => {
        if (!isNode(node)) return;
        if (node.type === 'BlockStatement' || node.type === 'IfStatement' || node.type === 'EmptyStatement') return visit(node, names);
        insert(node.start, `{${note(node, names)}`);
        visit(node, names);
        insert(node.end, '}');
    };
    const visit = (node: Node, names: string[]): void => {
        if (isFunction(node)) {
            const params = (node.params as Node[]).flatMap(namesIn);
            const body = node.body as Node;
            const inner = [...params, ...varsIn(body), ...names];
            (node.params as Node[]).forEach((param) => visit(param, names));
            if (body.type === 'BlockStatement') list(body.body as Node[], inner);
            else {
                insert(body.start, `__v(${body.loc.start.line},${scopeOf(inner)},(`);
                visit(body, inner);
                insert(body.end, '))');
            }
            return;
        }
        switch (node.type) {
            case 'BlockStatement': case 'StaticBlock': list(node.body as Node[], names); return;
            case 'SwitchStatement': {
                visit(node.discriminant as Node, names);
                const cases = node.cases as (Node & { test: Node | null; consequent: Node[] })[];
                const inner = [...cases.flatMap(({ consequent }) => consequent.filter(({ kind }) => kind !== 'var').flatMap(declared)), ...names];
                cases.forEach(({ consequent }) => list(consequent, inner));
                return;
            }
            case 'IfStatement': visit(node.test as Node, names); branch(node.consequent, names); branch(node.alternate, names); return;
            case 'ForStatement': case 'ForInStatement': case 'ForOfStatement': {
                const inner = [...declared((node.init ?? node.left) as Node | null), ...names];
                [node.init, node.left, node.test, node.update, node.right].filter(isNode).forEach((part) => visit(part, inner));
                branch(node.body, inner);
                return;
            }
            case 'WhileStatement': case 'DoWhileStatement': visit(node.test as Node, names); branch(node.body, names); return;
            case 'TryStatement': {
                visit(node.block as Node, names);
                const handler = node.handler as (Node & { param: unknown; body: Node }) | null;
                if (handler) visit(handler.body, [...namesIn(handler.param), ...names]);
                if (node.finalizer) visit(node.finalizer as Node, names);
                return;
            }
            case 'ReturnStatement': {
                const value = node.argument as Node | null;
                if (!value) return;
                insert(value.start, `__v(${node.loc.start.line},${scopeOf(names)},(`);
                visit(value, names);
                insert(value.end, '))');
                return;
            }
            default: children(node).forEach((child) => visit(child, names));
        }
    };

    const { body, directives } = program;
    if (!body.length) return directives.length ? `__r(${JSON.stringify(directives.at(-1)!.value.value)})` : '';
    const top = [...new Set(body.flatMap(varsIn))];
    const last = body.at(-1)!;
    if (last.type === 'ExpressionStatement') {
        const value = last.expression as Node;
        list(body.slice(0, -1), [...top, ...body.filter(({ kind }) => kind !== 'var').flatMap(declared)]);
        const names = [...body.filter(({ kind }) => kind !== 'var').flatMap(declared), ...top];
        insert(last.start, note(last, names));
        insert(value.start, '__r((');
        visit(value, names);
        insert(value.end, '))');
        insert(last.end, `;__t(0,${scopeOf(names)});`);
    } else {
        const names = list(body, top);
        if (last.type !== 'ReturnStatement') insert(last.end, `;__t(0,${scopeOf(names)});`);
    }

    // At the same place, what was added first stays first. Closing brackets of inner parts come before those of outer ones.
    let text = '';
    let from = 0;
    for (const { at, text: extra } of edits.sort((a, b) => a.at - b.at || a.order - b.order)) { text += code.slice(from, at) + extra; from = at; }
    return text + code.slice(from);
}
