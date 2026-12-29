'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { readSchema, SchemaError, type Schema } from '@/lib/schema-sql';
import { kindOf, reviewSchema, TARGETS, writeSchema, type Target } from '@/lib/schema-out';
import { arrange, HEAD, ROW, wire, type Box } from '@/lib/schema-layout';
import { saveFile } from '@/lib/browser';
import { Choice, CopyButton, SaveButton } from '@/components/bench/controls';
import { InputPane, Problem } from '@/components/bench/panes';

const EXAMPLE = `CREATE TABLE customers (
    id bigserial PRIMARY KEY,
    email varchar(120) NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE products (
    id serial PRIMARY KEY,
    name text NOT NULL,
    price real NOT NULL
);

CREATE TABLE orders (
    id bigserial PRIMARY KEY,
    customer_id bigint NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    status varchar(20) NOT NULL DEFAULT 'pending',
    placed_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
    order_id bigint NOT NULL REFERENCES orders (id),
    product_id int NOT NULL REFERENCES products (id),
    quantity int NOT NULL DEFAULT 1,
    PRIMARY KEY (order_id, product_id)
);`;
const FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const read = (sql: string): { schema?: Schema; problem?: string } => {
    try { return { schema: readSchema(sql) }; } catch (error) { return { problem: error instanceof SchemaError ? error.message : 'This SQL could not be read.' }; }
};

export default function DatabaseArchitect() {
    const [sql, setSql] = useState(EXAMPLE);
    const [target, setTarget] = useState<Target>('postgres');
    const [moved, setMoved] = useState<Record<string, { x: number; y: number }>>({});
    const field = useRef<HTMLTextAreaElement>(null);
    const last = useRef<Schema>();
    const { schema: fresh, problem } = useMemo(() => read(sql), [sql]);
    // While a line is half typed, the last diagram that worked stays on screen.
    if (fresh) last.current = fresh;
    const schema = fresh ?? (sql.trim() ? last.current : undefined);
    const code = useMemo(() => (schema ? writeSchema(schema, target) : ''), [schema, target]);
    const remarks = useMemo(() => (schema ? reviewSchema(schema) : []), [schema]);

    const addTable = () => {
        let name = 'new_table';
        for (let i = 2; schema?.tables.some((table) => table.name === name); i++) name = `new_table_${i}`;
        const text = `${sql.trimEnd()}${sql.trim() ? '\n\n' : ''}CREATE TABLE ${name} (\n    id bigserial PRIMARY KEY,\n    name text NOT NULL\n);`;
        setSql(text);
        requestAnimationFrame(() => { const start = text.lastIndexOf(name); field.current?.focus(); field.current?.setSelectionRange(start, start + name.length); if (field.current) field.current.scrollTop = field.current.scrollHeight; });
    };

    return (
        <div>
            <div className="wup-bench lg:!grid-cols-[2fr_3fr]">
                <InputPane label="Your tables, as SQL" value={sql} onChange={setSql} example={EXAMPLE} accept=".sql,.txt,.ddl" inputRef={field} placeholder="CREATE TABLE …">
                    <div className="border-t border-line px-3 py-1.5"><button type="button" onClick={addTable} className="btn-small"><Plus className="h-4 w-4" aria-hidden="true" /> Add a table</button></div>
                </InputPane>
                {schema ? <Diagram schema={schema} moved={moved} onMove={setMoved} problem={fresh ? undefined : problem} /> : (
                    <div className="wup-pane">{problem ? <div className="pt-5"><Problem>{problem}</Problem></div> : <p className="p-5 text-[0.9375rem] leading-6 text-muted">The diagram appears here. Paste CREATE TABLE statements, for example from pg_dump --schema-only or mysqldump --no-data.</p>}</div>
                )}
            </div>

            {schema && (
                <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_3fr]">
                    <section className="wup-sheet p-5">
                        <h2 className="font-display text-[1.0625rem] font-bold">{remarks.length ? `${remarks.length} ${remarks.length === 1 ? 'thing' : 'things'} to look at` : 'No mistakes found'}</h2>
                        {remarks.length ? (
                            <ul className="mt-3 max-h-[34rem] space-y-4 overflow-y-auto">
                                {remarks.map(({ title, text, sql: fix }) => (
                                    <li key={title} className="border-l-4 border-rule pl-3.5">
                                        <h3 className="break-words font-bold leading-snug">{title}</h3>
                                        <p className="mt-1 text-[0.9375rem] leading-6 text-muted">{text}</p>
                                        {fix && <div className="mt-1.5 flex items-start gap-1 rounded-md bg-canvas pl-3"><code className="min-w-0 flex-1 break-words py-3 text-sm leading-5">{fix}</code><CopyButton text={fix} label="" className="btn-small" /></div>}
                                    </li>
                                ))}
                            </ul>
                        ) : <p className="mt-2 text-[0.9375rem] leading-6 text-muted">Every table has a key, every link has an index, and the types on both sides fit.</p>}
                        {schema.skipped.length > 0 && <p className="mt-4 text-sm leading-6 text-muted">Left out, because it doesn&apos;t describe a table: {Array.from(new Set(schema.skipped)).slice(0, 6).join(', ')}{schema.skipped.length > 6 ? ' and more' : ''}.</p>}
                    </section>
                    <section className="wup-sheet p-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="font-display text-[1.0625rem] font-bold">The same tables for</h2>
                            <div className="flex"><CopyButton text={code} /><SaveButton text={code} fileName={TARGETS.find(({ id }) => id === target)!.fileName} /></div>
                        </div>
                        <div className="mt-2"><Choice label="Output" onSheet value={target} onChange={setTarget} options={TARGETS.map(({ id, label }) => [id, label] as const)} /></div>
                        <pre className="mt-3 max-h-[30rem] overflow-auto rounded-md bg-rule-soft p-4 font-mono text-sm leading-6" tabIndex={0}>{code}</pre>
                    </section>
                </div>
            )}
        </div>
    );
}

interface DiagramProps { schema: Schema; moved: Record<string, { x: number; y: number }>; onMove: (moved: Record<string, { x: number; y: number }>) => void; problem?: string }

function Diagram({ schema, moved, onMove, problem }: DiagramProps) {
    const [zoom, setZoom] = useState<number | null>(null);
    const drawing = useRef<SVGSVGElement>(null);
    const drag = useRef<{ name: string; dx: number; dy: number }>();
    const boxes = useMemo(() => {
        const placed = arrange(schema);
        for (const [name, box] of Array.from(placed)) if (moved[name]) placed.set(name, { ...box, ...moved[name] });
        return placed;
    }, [schema, moved]);
    const width = Math.max(...Array.from(boxes.values(), (box) => box.x + box.width)) + 64;
    const height = Math.max(...Array.from(boxes.values(), (box) => box.y + box.height)) + 24;
    const links = schema.tables.flatMap((table) => table.links.filter(({ table: name }) => boxes.has(name)).map((link) => ({ table, link })));

    const point = useCallback((event: React.PointerEvent) => {
        const area = drawing.current!.getBoundingClientRect();
        return { x: ((event.clientX - area.left) / area.width) * width, y: ((event.clientY - area.top) / area.height) * height };
    }, [width, height]);
    const picture = () => `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(drawing.current!).replace(/ (?:class|style|role|aria-label)="[^"]*"/g, '')}`;
    const savePng = () => {
        const image = new Image();
        image.onload = () => {
            const scale = Math.min(2, 8000 / Math.max(width, height));
            const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(width * scale), height: Math.round(height * scale) });
            const paint = canvas.getContext('2d')!;
            paint.fillStyle = '#ffffff';
            paint.fillRect(0, 0, canvas.width, canvas.height);
            paint.drawImage(image, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((blob) => { if (blob) saveFile('schema.png', blob, 'image/png'); });
        };
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(picture())}`;
    };

    return (
        <div className="wup-pane">
            <div className="wup-pane-head">
                <h2 className="py-2.5 font-display text-[1.0625rem] font-bold">{schema.tables.length} {schema.tables.length === 1 ? 'table' : 'tables'}, {links.length} {links.length === 1 ? 'link' : 'links'}</h2>
                <div className="flex flex-wrap items-center">
                    <button type="button" onClick={() => setZoom(Math.max(0.3, (zoom ?? 1) - 0.15))} aria-label="Smaller" className="btn-small"><Minus className="h-4 w-4" aria-hidden="true" /></button>
                    <button type="button" onClick={() => setZoom(Math.min(2, (zoom ?? 0.85) + 0.15))} aria-label="Larger" className="btn-small"><Plus className="h-4 w-4" aria-hidden="true" /></button>
                    <button type="button" onClick={() => { setZoom(null); onMove({}); }} disabled={zoom === null && !Object.keys(moved).length} className="btn-small">Reset</button>
                    <button type="button" onClick={savePng} className="btn-small">PNG</button>
                    <button type="button" onClick={() => saveFile('schema.svg', picture(), 'image/svg+xml')} className="btn-small">SVG</button>
                </div>
            </div>
            {problem && <p className="mx-5 mb-2 rounded-md bg-[#fdeceb] px-3 py-1.5 text-sm text-[#7a1f16]" role="status">{problem} The diagram shows your last working version.</p>}
            <div className="min-h-[20rem] flex-1 overflow-auto bg-canvas md:max-h-[42rem]">
                <svg ref={drawing} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={`Diagram of ${schema.tables.map(({ name }) => name).join(', ')}`} fontFamily={FONT} fontSize="13" style={zoom === null ? { width: '100%', maxWidth: width, height: 'auto', minWidth: Math.min(width, 520) } : { width: width * zoom, height: height * zoom, maxWidth: 'none' }}>
                    {links.map(({ table, link }, index) => {
                        const parent = schema.tables.find(({ name }) => name === link.table)!;
                        const row = (columns: { name: string }[], name: string) => Math.max(0, columns.findIndex((column) => column.name === name));
                        const one = [table.primary, ...table.uniques].some((columns) => columns.length === link.columns.length && columns.every((name) => link.columns.includes(name)));
                        const { path, ends } = wire(boxes.get(table.name)!, row(table.columns, link.columns[0]), boxes.get(parent.name)!, row(parent.columns, link.targets[0]), one);
                        return <g key={index} fill="none" stroke="#0f6a5a" strokeWidth="1.75"><path d={path} /><path d={ends} /></g>;
                    })}
                    {schema.tables.map((table) => {
                        const box = boxes.get(table.name) as Box;
                        return (
                            <g key={table.name} transform={`translate(${box.x} ${box.y})`} className="cursor-move touch-none"
                                onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); const at = point(event); drag.current = { name: table.name, dx: at.x - box.x, dy: at.y - box.y }; }}
                                onPointerMove={(event) => { if (drag.current?.name !== table.name) return; const at = point(event); onMove({ ...moved, [table.name]: { x: Math.max(0, Math.round(at.x - drag.current.dx)), y: Math.max(0, Math.round(at.y - drag.current.dy)) } }); }}
                                onPointerUp={() => { drag.current = undefined; }} onPointerCancel={() => { drag.current = undefined; }}>
                                <rect width={box.width} height={box.height} rx="6" fill="#ffffff" stroke="#a9bab3" />
                                <path d={`M0 6a6 6 0 0 1 6 -6H${box.width - 6}a6 6 0 0 1 6 6V${HEAD}H0Z`} fill="#0f5147" />
                                <text x="14" y={HEAD / 2 + 5} fill="#ffffff" fontWeight="700" fontSize="14">{table.name}</text>
                                {table.columns.map((column, index) => {
                                    const y = HEAD + 4 + index * ROW;
                                    const key = table.primary.includes(column.name);
                                    const linked = table.links.some(({ columns }) => columns.includes(column.name));
                                    const type = kindOf(column).family === 'enum' ? 'enum' : column.type.length > 22 ? `${column.type.slice(0, 21)}…` : column.type;
                                    return (
                                        <g key={column.name}>
                                            {key && <rect x="1" y={y} width={box.width - 2} height={ROW} fill="#fff1b8" />}
                                            <text x="14" y={y + 16} fill="#11201c" fontWeight={key ? 700 : 400} textDecoration={linked ? 'underline' : undefined}>{column.name}{column.nullable ? '?' : ''}</text>
                                            <text x={box.width - 14} y={y + 16} fill="#4a5d57" textAnchor="end">{type}</text>
                                        </g>
                                    );
                                })}
                            </g>
                        );
                    })}
                </svg>
            </div>
            <p className="px-5 py-2.5 text-sm leading-6 text-muted">Yellow is the primary key, underlined columns link to another table, and ? means the value may be empty. Drag a table to move it.</p>
        </div>
    );
}
