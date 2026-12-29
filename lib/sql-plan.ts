// Reads query plans from PostgreSQL (text or JSON) and MySQL 8 (EXPLAIN ANALYZE, FORMAT=TREE) and says what is slow about them.

export interface PlanNode {
    id: number;
    /** "Seq Scan", "Hash Join" … */
    kind: string;
    table?: string;
    alias?: string;
    index?: string;
    /** "CTE big", "SubPlan 1" */
    label?: string;
    details: [string, string][];
    cost?: number;
    planRows?: number;
    /** Measured: per loop, as the database prints them. */
    rows?: number;
    time?: number;
    loops?: number;
    never: boolean;
    /** Milliseconds for all loops together, with and without the steps below. */
    total: number;
    own: number;
    /** How many processes ran this step at the same time. */
    workers: number;
    children: PlanNode[];
}

export interface Plan {
    database: 'PostgreSQL' | 'MySQL';
    roots: PlanNode[];
    measured: boolean;
    planning?: number;
    /** Milliseconds, or the cost when nothing was measured. */
    total: number;
    jit?: number;
    triggers: { name: string; time: number; calls: number }[];
}

export interface Finding { node?: PlanNode; title: string; text: string; sql?: string; /** Share of the total time, 0 to 1. */ weight: number }

export class PlanError extends Error {}

const NUMBER = '(\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)';
const COST = new RegExp(`\\(cost=${NUMBER}(?:\\.\\.${NUMBER})? rows=${NUMBER}(?: width=\\d+)?\\)`, 'i');
const ACTUAL = new RegExp(`\\(actual (?:time=${NUMBER}\\.\\.${NUMBER} )?rows=${NUMBER} loops=${NUMBER}\\)`, 'i');

let ids = 0;
const blank = (kind: string): PlanNode => ({ id: ++ids, kind, details: [], never: false, total: 0, own: 0, workers: 1, children: [] });
export const detail = (node: PlanNode, name: string) => node.details.find(([key]) => key === name)?.[1];
/** Workers share a parallel step. Any other step below Gather is done in full by each of them. */
const rounds = (node: PlanNode) => (node.loops ?? 1) / (/^Parallel/.test(node.kind) ? 1 : node.workers);
const removed = (node: PlanNode) => Number(detail(node, 'Rows Removed by Filter') ?? 0) * rounds(node);
export const allRows = (node: PlanNode) => (node.rows ?? 0) * (node.loops ?? 1);

function* walk(nodes: PlanNode[], above: PlanNode[] = []): Generator<[PlanNode, PlanNode[]]> {
    for (const node of nodes) { yield [node, above]; yield* walk(node.children, [...above, node]); }
}
export const heaviest = (plan: Plan) => everyNode(plan).map(([node]) => node).sort((a, b) => b.own - a.own);
export const everyNode = (plan: Plan) => Array.from(walk(plan.roots));

/* ---------- PostgreSQL and MySQL text ---------- */

function readName(text: string, mysql: boolean): Pick<PlanNode, 'kind' | 'table' | 'alias' | 'index'> & { details: [string, string][] } {
    if (mysql) {
        const lookup = text.match(/^(.*?(?:scan|lookup|search|join)) on (\S+)(?: using (\S+))?(?:\s+(.*))?$/i);
        if (lookup) return { kind: lookup[1], table: lookup[2], alias: lookup[2], index: lookup[3], details: lookup[4] ? [['Condition', lookup[4]]] : [] };
        const colon = text.match(/^([A-Z][\w -]*?):\s+(.*)$/);
        if (colon) return { kind: colon[1], details: [[colon[1] === 'Filter' ? 'Filter' : colon[1] === 'Sort' ? 'Sort Key' : 'Detail', colon[2]]] };
        const joined = text.match(/^(.*?join)\s+(\(.*\))$/i);
        return joined ? { kind: joined[1], details: [['Condition', joined[2]]] } : { kind: text, details: [] };
    }
    const index = text.match(/^(.*?) using (\S+) on (\S+)(?: (\S+))?$/);
    if (index) return { kind: index[1], index: index[2], table: index[3], alias: index[4] ?? index[3], details: [] };
    const on = text.match(/^(.*?) on (\S+)(?: (\S+))?$/);
    if (on && /^Bitmap Index Scan$/.test(on[1])) return { kind: on[1], index: on[2], details: [] };
    return on ? { kind: on[1], table: on[2], alias: on[3] ?? on[2], details: [] } : { kind: text, details: [] };
}

function readText(source: string): Omit<Plan, 'total' | 'measured'> {
    let lines = source.replace(/\t/g, '    ').split(/\r?\n/);
    // mysql draws a box around the plan, psql adds a title and a row count, and pgAdmin puts every line in quotes.
    if (lines.some((line) => /^\s*\+-{3,}\+\s*$/.test(line))) lines = lines.filter((line) => !/^\s*\+-{3,}\+\s*$/.test(line) && !/^\s*\|\s*EXPLAIN\s*\|\s*$/.test(line)).map((line) => line.replace(/^\| /, '').replace(/^\s*\|\s*$/, ''));
    lines = lines.filter((line) => line.trim() && !/^\s*(?:"?QUERY PLAN"?|-{3,}|\(\d+ rows?\)|EXPLAIN)\s*$/.test(line));
    if (lines.length && lines.every((line) => /^\s*".*"\s*$/.test(line))) lines = lines.map((line) => line.trim().slice(1, -1).replace(/""/g, '"'));
    const margin = Math.min(...lines.map((line) => line.search(/\S/)));
    lines = lines.map((line) => line.slice(margin).trimEnd());

    const mysql = /^-> /.test(lines[0] ?? '');
    const plan: Omit<Plan, 'total' | 'measured'> = { database: mysql ? 'MySQL' : 'PostgreSQL', roots: [], triggers: [] };
    const stack: { at: number; node: PlanNode }[] = [];
    let label: string | undefined;
    let summary = '';

    for (const line of lines) {
        const at = line.search(/\S/);
        const text = line.trim();
        const arrow = /^->\s/.test(text);
        const looksLikeNode = COST.test(text) || ACTUAL.test(text) || /\(never executed\)$/.test(text);
        if (arrow && !mysql && at === 0) throw new PlanError('The spaces at the start of the lines are missing, and they show which step belongs to which. Copy the plan again as plain text, or use FORMAT JSON.');
        if (arrow || looksLikeNode || (!plan.roots.length && /^[A-Z][\w -]+$/.test(text))) {
            const content = arrow ? text.slice(2).trim() : text;
            const cost = content.match(COST);
            const actual = content.match(ACTUAL);
            const name = content.replace(COST, '').replace(ACTUAL, '').replace(/\(never executed\)/, '').trim();
            const node: PlanNode = { ...blank(name), ...readName(name, mysql), label, never: /\(never executed\)/.test(content) };
            label = undefined;
            if (cost) { node.cost = Number(cost[2] ?? cost[1]); node.planRows = Number(cost[3]); }
            if (actual) { if (actual[2]) node.time = Number(actual[2]); node.rows = Number(actual[3]); node.loops = Number(actual[4]); }
            const depth = arrow ? at : at - 1;
            while (stack.length && stack[stack.length - 1].at >= depth) stack.pop();
            const parent = stack[stack.length - 1]?.node;
            (parent ? parent.children : plan.roots).push(node);
            stack.push({ at: depth, node });
            continue;
        }
        if (!plan.roots.length) continue;
        const trigger = text.match(/^Trigger (.*?): time=([\d.]+) calls=(\d+)/);
        if (trigger) { plan.triggers.push({ name: trigger[1], time: Number(trigger[2]), calls: Number(trigger[3]) }); continue; }
        if (at === 0) {
            const planning = text.match(/^Planning [Tt]ime: ([\d.]+) ms/);
            if (planning) plan.planning = Number(planning[1]);
            summary = text;
            continue;
        }
        if (/^JIT/.test(summary)) { const total = text.match(/^Timing:.*Total ([\d.]+) ms/); if (total) plan.jit = Number(total[1]); continue; }
        if (/^Planning/.test(summary)) continue;
        if (/^(?:SubPlan|InitPlan|CTE)\b/.test(text) && !/: /.test(text)) { label = text.replace(/ \(returns.*\)$/, ''); continue; }
        while (stack.length > 1 && stack[stack.length - 1].at >= at) stack.pop();
        const node = stack[stack.length - 1]?.node;
        const pair = text.match(/^([^:]+?):\s+(.*)$/);
        if (node && pair) node.details.push([pair[1], pair[2]]);
    }
    if (!plan.roots.length) throw new PlanError('There is no query plan in this text.');
    if (!mysql && plan.roots.length > 1) throw new PlanError('There is more than one plan in this text. Paste one at a time.');
    return plan;
}

/* ---------- PostgreSQL JSON ---------- */

type Json = Record<string, unknown>;
const HANDLED = new Set(['Node Type', 'Plans', 'Relation Name', 'Alias', 'Schema', 'Index Name', 'Startup Cost', 'Total Cost', 'Plan Rows', 'Plan Width', 'Actual Startup Time', 'Actual Total Time', 'Actual Rows', 'Actual Loops', 'Parent Relationship', 'Subplan Name', 'Parallel Aware', 'Async Capable', 'Join Type', 'Strategy', 'Partial Mode', 'Scan Direction', 'Inner Unique', 'CTE Name', 'Function Name', 'Output', 'Workers', 'Single Copy', 'Disabled', 'Operation', 'Sort Method', 'Sort Space Used', 'Sort Space Type', 'Command']);

function readJsonNode(json: Json): PlanNode {
    const text = (key: string) => (json[key] === undefined ? undefined : String(json[key]));
    const number = (key: string) => (json[key] === undefined ? undefined : Number(json[key]));
    let kind = text('Node Type') ?? 'Step';
    if (kind === 'Aggregate') kind = { Sorted: 'GroupAggregate', Hashed: 'HashAggregate', Mixed: 'MixedAggregate' }[text('Strategy') ?? ''] ?? 'Aggregate';
    if (json['Partial Mode'] === 'Partial' || json['Partial Mode'] === 'Finalize') kind = `${json['Partial Mode']} ${kind}`;
    if (kind === 'ModifyTable') kind = text('Operation') ?? kind;
    const join = text('Join Type');
    if (join && join !== 'Inner') kind = kind === 'Nested Loop' ? `Nested Loop ${join} Join` : kind.replace(/ Join$/, ` ${join} Join`);
    if (json['Scan Direction'] === 'Backward') kind += ' Backward';
    if (json['Parallel Aware'] === true) kind = `Parallel ${kind}`;
    const node: PlanNode = {
        ...blank(kind), table: text('Relation Name') ?? text('CTE Name') ?? text('Function Name'), alias: text('Alias'), index: text('Index Name'), label: text('Subplan Name'),
        cost: number('Total Cost'), planRows: number('Plan Rows'), rows: number('Actual Rows'), time: number('Actual Total Time'), loops: number('Actual Loops'), never: json['Actual Loops'] === 0,
        children: Array.isArray(json.Plans) ? json.Plans.map((child) => readJsonNode(child as Json)) : [],
    };
    if (json['Sort Method']) node.details.push(['Sort Method', `${json['Sort Method']}  ${json['Sort Space Type']}: ${json['Sort Space Used']}kB`]);
    for (const [key, value] of Object.entries(json)) if (!HANDLED.has(key) && value !== 0 && typeof value !== 'boolean' && !/Blocks$|I\/O|^WAL/.test(key)) node.details.push([key, Array.isArray(value) ? value.join(', ') : String(value)]);
    const lossy = number('Lossy Heap Blocks');
    if (lossy) node.details.push(['Heap Blocks', `exact=${json['Exact Heap Blocks'] ?? 0} lossy=${lossy}`]);
    return node;
}

function readJson(value: unknown): Omit<Plan, 'total' | 'measured'> {
    const first = (Array.isArray(value) ? value[0] : value) as Json | undefined;
    const top = (first && typeof first === 'object' && 'QUERY PLAN' in first ? ([first['QUERY PLAN']].flat()[0] as Json) : first) ?? {};
    if (typeof top === 'object' && 'query_block' in top) throw new PlanError('This is MySQL’s JSON format, which has no measured times. Run EXPLAIN ANALYZE SELECT … instead and paste its text.');
    const root = (top.Plan ?? (top['Node Type'] ? top : undefined)) as Json | undefined;
    if (!root) throw new PlanError('This JSON is not a query plan. It should come from EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON).');
    const jit = (top.JIT as { Timing?: { Total?: number } } | undefined)?.Timing?.Total;
    return {
        database: 'PostgreSQL', roots: [readJsonNode(root)], planning: top['Planning Time'] === undefined ? undefined : Number(top['Planning Time']), jit,
        triggers: Array.isArray(top.Triggers) ? top.Triggers.map((trigger: Json) => ({ name: trigger['Constraint Name'] ? `for constraint ${trigger['Constraint Name']}` : String(trigger['Trigger Name']), time: Number(trigger.Time ?? 0), calls: Number(trigger.Calls ?? 0) })) : [],
    };
}

/* ---------- both ---------- */

/** Works out what each step took by itself. The database only prints times that include all steps below. */
function addTimes(plan: Omit<Plan, 'total' | 'measured'>): Plan {
    const nodes = Array.from(walk(plan.roots));
    const measured = nodes.some(([node]) => node.time !== undefined);
    for (const [node, above] of nodes) {
        // Under Gather, several workers run at once. "loops" counts all of them, so their times are averaged.
        const gather = above.filter(({ kind }) => /^Gather/.test(kind)).at(-1);
        const workers = gather ? Number(detail(gather, 'Workers Launched') ?? 0) + 1 : 1;
        node.workers = gather ? Math.min(workers, node.loops || 1) : 1;
        node.total = measured ? ((node.time ?? 0) * (node.loops ?? 0)) / node.workers : node.cost ?? 0;
    }
    // MySQL prints no time for some steps, such as the title of a subquery.
    for (const [node] of [...nodes].reverse()) if ((measured ? node.time : node.cost) === undefined && !node.never) node.total = node.children.reduce((sum, child) => sum + child.total, 0);
    const ctes = new Map(nodes.filter(([node]) => /^CTE /.test(node.label ?? '')).map(([node]) => [node.label!.slice(4), node]));
    for (const [node] of nodes) {
        // The time for a CTE is spent where it is read, not in the step it is printed under.
        const below = node.children.filter(({ label }) => !/^CTE /.test(label ?? ''));
        let inner = below.reduce((sum, child) => sum + child.total, 0);
        const cte = /CTE Scan$/.test(node.kind) && node.table ? ctes.get(node.table) : undefined;
        if (cte) { inner += cte.total; ctes.delete(node.table!); }
        node.own = Math.max(0, node.total - inner);
    }
    return { ...plan, measured, total: plan.roots.reduce((sum, { total }) => sum + total, 0) + plan.triggers.reduce((sum, { time }) => sum + time, 0) };
}

export function readPlan(source: string): Plan {
    // psql marks the lines of a long JSON value with a + at the end.
    const text = source.replace(/^\s*QUERY PLAN\s*\r?\n\s*-+\s*\r?\n/, '').replace(/\r?\n\(\d+ rows?\)\s*$/, '').trim();
    if (/^"?[[{]/.test(text)) {
        let value: unknown;
        for (const attempt of [text, text.replace(/\s*\+$/gm, ''), text.replace(/^"|"$/g, '').replace(/""/g, '"')]) {
            try { value = JSON.parse(attempt); break; } catch { /* next */ }
        }
        if (value === undefined) throw new PlanError('This looks like JSON, but it is not complete. Copy the plan again, from the first [ to the last ].');
        return addTimes(readJson(value));
    }
    if (/^\s*(?:EXPLAIN\s+)?(?:SELECT|WITH|INSERT|UPDATE|DELETE)\b[\s\S]*\b(?:FROM|INTO|SET)\b/i.test(text) && !COST.test(text)) throw new PlanError('This is the query itself. Put EXPLAIN (ANALYZE, BUFFERS) in front of it, run it in your database and paste what comes back.');
    if (/\|\s*select_type\s*\||^id\s+select_type/m.test(text)) throw new PlanError('This is MySQL’s short table. Run EXPLAIN ANALYZE SELECT … instead: it measures every step.');
    return addTimes(readText(source));
}

/* ---------- advice ---------- */

const plainName = (name: string) => (/^[a-z_][a-z0-9_$]*$/.test(name) ? name : `"${name.replace(/"/g, '')}"`);

/** Splits `((a = 1) AND (b > 2))` into its parts. Gives nothing when there is an OR. */
function conditions(filter: string): string[] {
    let text = filter.trim();
    const whole = (value: string) => { let depth = 0; for (let i = 0; i < value.length; i++) { if (value[i] === '(') depth++; if (value[i] === ')' && --depth === 0) return i === value.length - 1; } return false; };
    while (text.startsWith('(') && whole(text)) text = text.slice(1, -1).trim();
    const parts: string[] = [];
    let depth = 0, from = 0, quoted = false;
    for (let i = 0; i < text.length; i++) {
        if (text[i] === "'") quoted = !quoted;
        if (quoted) continue;
        if (text[i] === '(') depth++;
        if (text[i] === ')') depth--;
        if (depth) continue;
        if (/^ OR /i.test(text.slice(i, i + 4))) return [];
        if (/^ AND /i.test(text.slice(i, i + 5))) { parts.push(text.slice(from, i)); from = i + 5; i += 4; }
    }
    return [...parts, text.slice(from)].flatMap((part) => (parts.length ? conditions(part) : [part.trim()]));
}

/** The index that lets the database find rows for a filter directly. */
export function indexFor(node: Pick<PlanNode, 'table' | 'alias'>, filter: string, mysql: boolean, after = ''): string | undefined {
    if (!node.table) return undefined;
    const exact: string[] = [];
    const ranges: string[] = [];
    const only: string[] = [];
    let search: string | undefined;
    const column = (text: string) => {
        const bare = text.trim().replace(/^\((.*)\)$/, '$1').replace(/::[\w ]+(?:\(\d+(?:,\d+)?\))?(?:\[\])?$/, '').replace(/^\((.*)\)$/, '$1').replace(/`/g, '');
        const match = bare.match(/^(?:"?([\w$]+)"?\.)?"?([A-Za-z_][\w$]*)"?$/);
        if (match) return !match[1] || match[1] === node.alias || match[1] === node.table ? plainName(match[2]) : undefined;
        return !mysql && /^(?:lower|upper|date_trunc|date)\(.*\)$/i.test(bare) && !/\$|SubPlan/.test(bare) ? bare : undefined;
    };
    for (const part of conditions(filter)) {
        const empty = part.match(/^(.+?) IS NULL$/i);
        if (empty) { const name = column(empty[1]); if (name) only.push(`${name} IS NULL`); continue; }
        const compare = part.match(/^(.+?)\s(=|<=|>=|<|>|~~)\s(.+)$/) ?? part.match(/^(.+?)\s(like)\s(.+)$/i);
        if (!compare || /<>|!=/.test(part)) continue;
        const [, left, sign, right] = compare;
        const name = column(left) ?? (sign === '=' ? column(right) : undefined);
        if (!name) continue;
        if (sign === '=') exact.push(name);
        else if (sign === '~~' || /like/i.test(sign)) { const word = right.match(/^'([^']*)'/)?.[1]; if (word && !/^[%_]/.test(word)) ranges.push(mysql ? name : `${name} text_pattern_ops`); else if (!mysql) search = name; }
        else ranges.push(name);
    }
    const table = node.table.replace(/^.*\./, '');
    // MySQL only shows the short name that the query gave to a table.
    const target = /^[a-z_][\w$]*$/i.test(table) ? (mysql ? table : plainName(table)) : undefined;
    if (!target) return undefined;
    // Columns compared with = go first. Of the ranges, an index can only use one.
    const columns = [...Array.from(new Set(exact)), ...ranges.slice(0, 1)];
    if (!columns.length) return search ? `CREATE EXTENSION IF NOT EXISTS pg_trgm;\nCREATE INDEX ON ${target} USING gin (${search} gin_trgm_ops);` : only.length && !mysql ? `CREATE INDEX ON ${target} (id) WHERE ${only.join(' AND ')};` : undefined;
    const list = columns.join(', ') + after;
    return mysql ? `CREATE INDEX ${target}_${columns[0]} ON ${target} (${list});` : `CREATE INDEX ON ${target} (${list})${only.length ? ` WHERE ${only.join(' AND ')}` : ''};`;
}

export const count = (value: number) => (value >= 1e9 ? `${+(value / 1e9).toFixed(1)} billion` : value >= 1e6 ? `${+(value / 1e6).toFixed(1)} million` : Math.round(value).toLocaleString('en-US'));
const memory = (kilobytes: number) => `${Math.min(1024, Math.max(16, 2 ** Math.ceil(Math.log2((kilobytes * 3) / 1024))))}MB`;
const isScan = (node: PlanNode) => /(?:Seq Scan|Table scan)$/i.test(node.kind) && Boolean(node.table) && !/^</.test(node.table!);

export function findProblems(plan: Plan): Finding[] {
    const found: Finding[] = [];
    const mysql = plan.database === 'MySQL';
    const share = (time: number) => (plan.total ? Math.min(1, time / plan.total) : 0);
    const nodes = everyNode(plan);

    for (const [node, above] of nodes) {
        if (node.never) continue;
        const loops = rounds(node);
        const parent = above.at(-1);
        // In MySQL a filter is a step of its own, on top of the scan.
        const filterNode = detail(node, 'Filter') ? node : mysql && parent?.kind === 'Filter' ? parent : undefined;
        const filter = filterNode && detail(filterNode, 'Filter');
        const kept = ((filterNode ?? node).rows ?? 0) * rounds(filterNode ?? node);
        const dropped = mysql ? (filterNode ? Math.max(0, allRows(node) - kept) : 0) : removed(node);
        const read = kept + dropped;
        const weight = share(Math.max(node.own, filterNode && filterNode !== node ? node.own + filterNode.own : 0));
        const notIn = filter && /\bNOT \(?(?:ANY|hashed SubPlan|SubPlan|\(?SubPlan)/i.test(filter) && node.children.some(({ label }) => /^SubPlan/.test(label ?? ''));

        if (notIn && !/hashed/.test(filter)) {
            found.push({ node, title: 'NOT IN goes through the whole list for every row', text: `For each of ${count(read)} rows, the database walks through the result of the inner query. NOT EXISTS asks the same question in a way that lets it use one hash join. It also behaves better: NOT IN finds nothing at all as soon as the inner query returns a single NULL.`, sql: 'WHERE NOT EXISTS (\n    SELECT 1 FROM inner_table i\n    WHERE i.some_id = outer_table.id\n)', weight: share(node.total) });
        } else if (isScan(node) && loops > 20 && plan.measured) {
            if (above.some((step) => found.some((finding) => finding.node === step && /NOT IN/.test(finding.title)))) continue;
            found.push({ node, title: `${node.table} is read from start to end ${count(loops)} times`, text: `${filter ? 'Once for every row of the step above. With an index, each of these reads becomes a short lookup.' : 'It runs once for every row of the step above. A join condition the database can use would avoid that.'}`, sql: filter ? indexFor(node, filter, mysql) : undefined, weight });
        } else if (isScan(node) && filter && dropped >= 1000 && kept / read < 0.05) {
            found.push({ node, title: `All ${count(read)} rows of ${node.table} are read to find ${count(kept)}`, text: `${count(dropped)} rows are read and thrown away. An index on the filtered column${conditions(filter).length > 1 ? 's' : ''} leads straight to the ones you want.${/~~ '%|like '%/i.test(filter) ? ' For text in the middle of a value it has to be a trigram index, which pays off for long, rare words in big tables. Measure it.' : ''}`, sql: indexFor(node, filter, mysql), weight });
        } else if (/^(?:Index|Parallel Index|Bitmap Heap|Parallel Bitmap Heap)/.test(node.kind) && !mysql && filter && dropped >= 1000 && kept / read < 0.2) {
            const ordered = /^(?:Parallel )?Index/.test(node.kind) && !detail(node, 'Index Cond');
            const used = node.index ?? nodes.find(([other, up]) => up.includes(node) && other.index)?.[0].index;
            const condition = detail(node, 'Index Cond') ?? detail(node, 'Recheck Cond');
            found.push({ node, title: `The index ${used ?? ''} brings back ${count(dropped)} rows that don’t fit`.replace('  ', ' '), text: ordered ? `The database walks through ${used} in order and checks every row until it has enough. An index that starts with the filtered column finds them directly.` : `They are thrown away after reading them. An index with all the columns of this condition skips them.`, sql: condition ? indexFor(node, `(${filter} AND ${condition})`, false) : indexFor(node, filter, false, used ? ` /* then the columns of ${used} */` : ''), weight });
        }

        // A join that keeps very few rows of a table it had to read completely.
        const join = above.findLast(({ kind }) => /join/i.test(kind));
        const on = join && (detail(join, 'Hash Cond') ?? detail(join, 'Merge Cond') ?? (mysql && /hash/i.test(join.kind) ? detail(join, 'Condition') : undefined));
        if (join && on && isScan(node) && !filter && allRows(node) >= 10_000 && allRows(join) < allRows(node) * 0.01) {
            const sql = indexFor(node, on, mysql);
            if (sql) found.push({ node, title: `All ${count(allRows(node))} rows of ${node.table} are read, and the join keeps ${count(allRows(join))}`, text: 'With an index on the column it is joined by, the database can look up just those rows. PostgreSQL does not create one for a foreign key by itself.'.replace(/ PostgreSQL.*$/, mysql ? '' : '$&'), sql, weight });
        }

        const spill = detail(node, 'Sort Method')?.match(/Disk:\s*(\d+)kB/);
        if (spill) found.push({ node, title: 'The sort did not fit in memory', text: `It wrote ${count(Number(spill[1]) / 1024)} MB to disk. More work_mem keeps it in memory, which helps a lot on slow disks and little on fast ones, so compare the times. Every sort of every query may use that much: set it for this query, not for the whole server.`, sql: `SET work_mem = '${memory(Number(spill[1]))}';`, weight: share(node.own) });
        const batches = Number((detail(node, 'Batches') ?? detail(node, 'Hash Batches') ?? detail(node, 'HashAgg Batches') ?? detail(node, 'Buckets')?.match(/Batches: (\d+)/)?.[1] ?? detail(node, 'Planned Partitions')?.match(/Batches: (\d+)/)?.[1] ?? '1').match(/\d+/)?.[0]);
        if (batches > 1 && !mysql) {
            const used = node.details.map(([key, value]) => `${key}: ${value}`).join('  ').match(/(?:Peak )?Memory Usage: (\d+)/);
            found.push({ node, title: /Aggregate/.test(node.kind) ? 'The grouping did not fit in memory' : 'The hash table did not fit in memory', text: `It was cut into ${batches} parts that went through the disk one by one.`, sql: `SET work_mem = '${memory(((Number(used?.[1]) || 4096) * batches) / 3)}';`, weight: share(node.own) });
        }

        const lossy = detail(node, 'Heap Blocks')?.match(/lossy=(\d+)/);
        if (lossy) found.push({ node, title: 'The list of found rows was too long for memory', text: `For ${count(Number(lossy[1]))} blocks the database only remembered the block, and had to check every row in it again.`, sql: "SET work_mem = '64MB';", weight: share(node.own) / 2 });
        const fetches = Number(detail(node, 'Heap Fetches') ?? 0);
        if (fetches > 1000 && fetches > allRows(node) * 0.1) found.push({ node, title: `The index alone was not enough for ${count(fetches)} rows`, text: `${node.table} changed since its last VACUUM, so the database had to look into the table as well.`, sql: `VACUUM ${plainName(node.table ?? 'your_table')};`, weight: share(node.own) / 2 });
        const pairs = Number(detail(node, 'Rows Removed by Join Filter') ?? 0) * loops;
        if (pairs > 10_000) found.push({ node, title: `${count(pairs)} pairs of rows were compared and dropped`, text: 'The two sides are joined by trying every combination. A condition with = between two columns lets the database use a hash join.', weight: share(node.own) });
        if (/^Limit/.test(node.kind) && plan.measured && node.children[0]) {
            const skipped = allRows(node.children[0]) - allRows(node);
            if (skipped > 1000 && skipped > allRows(node) * 10) found.push({ node, title: `OFFSET makes the database produce ${count(skipped)} rows and drop them`, text: 'Every further page gets slower. Remember the last row of the page before and continue from there.', sql: 'WHERE (created_at, id) < (last_created_at, last_id)\nORDER BY created_at DESC, id DESC\nLIMIT 20', weight: share(node.children[0].total) });
        }
    }

    // A wrong guess spreads upwards. Only the step where it starts is worth looking at.
    for (const [node, above] of nodes) {
        if (!plan.measured || node.rows === undefined || node.planRows === undefined || node.never || !node.table) continue;
        const actual = Math.max(node.rows, 1);
        const guess = Math.max(node.planRows, 1);
        const factor = Math.max(actual / guess, guess / actual);
        const early = actual < guess && above.some(({ kind }) => /Limit|Semi|Anti|Merge|Nested/i.test(kind));
        if (found.some((finding) => finding.node === node)) continue;
        if (factor < 10 || Math.max(actual, guess) * (node.loops ?? 1) < 1000 || early || /CTE Scan|Function Scan/.test(node.kind)) continue;
        found.push({ node, title: `The planner expected ${count(guess)} ${count(guess) === '1' ? 'row' : 'rows'} from ${node.table} and got ${count(actual)}`, text: `It chose this plan with a number that is ${count(factor)} times off. Fresh statistics often fix that.`, sql: mysql ? `ANALYZE TABLE ${node.table};` : `ANALYZE ${plainName(node.table)};`, weight: share(node.total) / 4 });
    }

    for (const { name, time, calls } of plan.triggers) if (share(time) > 0.2) found.push({ title: `The trigger ${name} takes ${Math.round(share(time) * 100)}% of the time`, text: `It ran ${count(calls)} times.${/constraint/.test(name) ? ' For a foreign key, an index on the column that points to this table usually helps.' : ''}`, weight: share(time) });
    if (plan.jit && plan.jit > 20 && share(plan.jit) > 0.1) found.push({ title: `${Math.round(plan.jit)} ms went into compiling the query (JIT)`, text: 'That pays off for long reports, not for a query this short.', sql: 'SET jit = off;', weight: share(plan.jit) });
    if (plan.planning && plan.measured && plan.planning > 5 && plan.planning > plan.total) found.push({ title: 'Planning took longer than running', text: `${plan.planning} ms went into choosing the plan. A prepared statement lets the database reuse it.`, weight: 0.5 });
    return found.sort((a, b) => b.weight - a.weight);
}

/** What a step does, in a few words. */
export function explain(node: PlanNode): string {
    const kind = node.kind.replace(/^(?:Parallel|Partial|Finalize) /, '');
    const known: [RegExp, string][] = [
        [/^Seq Scan|^Table scan/i, 'Reads the whole table, row by row.'], [/^Index Only Scan|^Covering index/i, 'Finds everything it needs in the index, without the table.'],
        [/^Bitmap Heap/, 'Reads the table blocks that the index pointed to.'], [/^Bitmap Index/, 'Collects from the index where the rows are.'], [/^Bitmap(?:And|Or)/, 'Combines the results of several indexes.'],
        [/^Index (?:Scan|range|lookup|scan)|^Single-row index|^Multi-range/i, 'Finds rows through an index, then reads them from the table.'],
        [/^Nested loop/i, 'For each row of the first step, runs the second step.'], [/hash join|^Hash .*Join/i, 'Puts one side into a hash table and looks up each row of the other side.'], [/^Merge .*Join|^Merge Join/, 'Walks through two sorted lists side by side.'], [/^Merge Append/, 'Joins sorted lists into one.'],
        [/^Hash$/, 'Builds the hash table for the join above.'], [/^Incremental Sort/, 'Sorts rows that are partly in order already.'], [/^Sort/, 'Puts the rows in order.'], [/HashAggregate|Aggregate using temporary/i, 'Groups rows with a hash table.'], [/GroupAggregate|^Group aggregate/i, 'Groups rows that are already in order.'], [/Aggregate/i, 'Calculates count, sum and the like.'],
        [/^Gather/, 'Collects the rows from the parallel workers.'], [/^Limit/, 'Stops as soon as it has enough rows.'], [/^Materialize/, 'Keeps the rows, so that they can be read again.'], [/^Memoize/, 'Remembers results, so that the same lookup isn’t repeated.'], [/^CTE Scan/, 'Reads the result of the WITH query.'],
        [/^Filter/, 'Keeps only the rows that fit.'], [/^(?:Update|Insert|Delete)/, 'Writes the changes.'], [/^Unique/, 'Drops repeated rows.'], [/^WindowAgg|^Window/, 'Calculates window functions.'], [/^Append/, 'Puts several results one after another.'], [/^Subquery Scan/, 'Passes on the rows of a subquery.'], [/^Function Scan/, 'Reads rows from a function.'], [/^Select #/, 'A subquery.'],
    ];
    return known.find(([pattern]) => pattern.test(kind))?.[1] ?? '';
}
