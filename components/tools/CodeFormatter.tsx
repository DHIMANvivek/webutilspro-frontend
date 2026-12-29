'use client';

import { useMemo, useState } from 'react';
import { Choice, SelectField, Tick } from '@/components/bench/controls';
import TextBench, { type BenchMode } from '@/components/bench/TextBench';

type Indent = '2' | '4' | 'tab';

const EXAMPLES = {
    js: "const cart=[{sku:'A-1',price:4.5,qty:2},{sku:'B-7',price:12,qty:1}]\nfunction total(items){return items.reduce((sum,{price,qty})=>{if(!qty)return sum;return sum+price*qty},0)}\nconsole.log(`Total: ${total(cart).toFixed(2)}`)",
    ts: "type Item={sku:string,price:number,qty?:number}\nexport const total=(items:Item[]):number=>items.reduce((sum,{price,qty=1})=>sum+price*qty,0)",
    html: '<!doctype html><html><head><title>Menu</title></head><body><main><h1>Menu</h1><ul class="dishes"><li><a href="/soup">Soup</a> <b>€4</b></li><li><a href="/pie">Pie</a> <b>€6</b></li></ul></main></body></html>',
    css: '.menu{display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(12rem,1fr))}.menu>li:hover,.menu>li:focus-within{background:#fff1b8;color:#11201C}@media (max-width:40rem){.menu{grid-template-columns:1fr}}',
    json: '{"name":"menu","version":"1.2.0","dishes":[{"name":"Soup","price":4},{"name":"Pie","price":6}]}',
    sql: "select c.name, count(o.id) as orders, sum(o.total) as spent from customers c left join orders o on o.customer_id=c.id and o.status='paid' where c.created_at>='2026-01-01' group by c.name having count(o.id)>3 order by spent desc limit 10",
    md: '# Menu\n* Soup\n* Pie\n\n|Dish|Price|\n|-|-|\n|Soup|4|\n|Pie|6|\n',
    yaml: 'menu:\n    - {name: Soup,   price: 4}\n    - name:   Pie\n      price:    6',
};

type Language = keyof typeof EXAMPLES;

const LANGUAGES: { id: Language; label: string; parser: string; plugins: () => Promise<unknown>[]; accept: string }[] = [
    { id: 'js', label: 'JavaScript', parser: 'babel', plugins: () => [import('prettier/plugins/babel'), import('prettier/plugins/estree')], accept: '.js,.jsx,.mjs,.cjs' },
    { id: 'ts', label: 'TypeScript', parser: 'typescript', plugins: () => [import('prettier/plugins/typescript'), import('prettier/plugins/estree')], accept: '.ts,.tsx,.mts' },
    { id: 'html', label: 'HTML', parser: 'html', plugins: () => [import('prettier/plugins/html'), import('prettier/plugins/postcss'), import('prettier/plugins/babel'), import('prettier/plugins/estree')], accept: '.html,.htm,.vue' },
    { id: 'css', label: 'CSS', parser: 'scss', plugins: () => [import('prettier/plugins/postcss')], accept: '.css,.scss' },
    { id: 'json', label: 'JSON', parser: 'json', plugins: () => [import('prettier/plugins/babel'), import('prettier/plugins/estree')], accept: '.json' },
    { id: 'sql', label: 'SQL', parser: '', plugins: () => [], accept: '.sql' },
    { id: 'md', label: 'Markdown', parser: 'markdown', plugins: () => [import('prettier/plugins/markdown')], accept: '.md' },
    { id: 'yaml', label: 'YAML', parser: 'yaml', plugins: () => [import('prettier/plugins/yaml')], accept: '.yml,.yaml' },
];

const SQL_KINDS = [['sql', 'Standard SQL'], ['postgresql', 'PostgreSQL'], ['mysql', 'MySQL'], ['sqlite', 'SQLite'], ['transactsql', 'SQL Server'], ['bigquery', 'BigQuery']] as const;

/** Prettier adds a picture of the code to its messages. The first line says it all. */
const readable = (error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    const place = message.match(/\((\d+):(\d+)\)/);
    const first = message.split('\n')[0].replace(/\s*\(\d+:\d+\)/, '').replace(/^SyntaxError:\s*/, '').replace(/\.$/, '');
    return place ? `Line ${place[1]}, column ${place[2]}: ${first}.` : `${first}.`;
};

export default function CodeFormatter() {
    const [indent, setIndent] = useState<Indent>('2');
    const [width, setWidth] = useState('80');
    const [singleQuote, setSingleQuote] = useState(false);
    const [semi, setSemi] = useState(true);
    const [sqlKind, setSqlKind] = useState<string>('sql');

    const modes = useMemo<BenchMode[]>(() => LANGUAGES.map(({ id, label, parser, plugins, accept }) => ({
        id, label, accept, input: `Your ${label}`, output: 'Formatted', example: EXAMPLES[id], fileName: `formatted.${id}`, placeholder: `Paste ${label} here`,
        run: async (text) => {
            const tabs = { tabWidth: indent === '4' ? 4 : 2, useTabs: indent === 'tab' };
            try {
                if (id === 'sql') {
                    const { format } = await import('sql-formatter');
                    return format(text, { ...tabs, language: sqlKind as 'sql', keywordCase: 'upper', linesBetweenQueries: 1 });
                }
                const [{ format }, ...loaded] = await Promise.all([import('prettier/standalone'), ...plugins()]);
                return await format(text, { parser, plugins: loaded as never[], ...tabs, printWidth: Number(width), singleQuote, semi });
            } catch (error) {
                throw new Error(readable(error));
            }
        },
    })), [indent, width, singleQuote, semi, sqlKind]);

    return (
        <TextBench
            modes={modes}
            wrap={false}
            options={
                <div className="flex w-full flex-wrap items-end gap-x-6 gap-y-3">
                    <Choice label="Indent with" showLabel={false} options={[['2', '2 spaces'], ['4', '4 spaces'], ['tab', 'Tabs']]} value={indent} onChange={setIndent} />
                    <SelectField label="Longest line" value={width} onChange={setWidth} options={[['80', '80 characters'], ['100', '100 characters'], ['120', '120 characters']]} className="flex items-center gap-3 [&>span]:mb-0 [&>span]:whitespace-nowrap" />
                    <SelectField label="SQL for" value={sqlKind} onChange={setSqlKind} options={SQL_KINDS} className="flex items-center gap-3 [&>span]:mb-0 [&>span]:whitespace-nowrap" />
                    <Tick checked={singleQuote} onChange={setSingleQuote}>Single quotes</Tick>
                    <Tick checked={semi} onChange={setSemi}>Semicolons</Tick>
                </div>
            }
        />
    );
}
