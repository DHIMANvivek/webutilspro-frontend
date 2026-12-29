'use client';

import { useMemo, useState } from 'react';
import { count, detail, explain, everyNode, findProblems, heaviest, PlanError, readPlan, type Finding, type Plan, type PlanNode } from '@/lib/sql-plan';
import { PLAN_EXAMPLES } from '@/lib/plan-examples';
import { CopyButton, SelectField } from '@/components/bench/controls';
import { InputPane, ResultPane } from '@/components/bench/panes';

const ms = (value: number) => (value >= 10_000 ? `${(value / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 })} s` : value >= 100 ? `${Math.round(value).toLocaleString('en-US')} ms` : `${+value.toFixed(value < 1 ? 3 : 1)} ms`);
const title = (node: PlanNode) => `${node.kind}${node.table ? ` on ${node.table}` : ''}${node.index ? ` using ${node.index}` : ''}`;
const read = (text: string): { plan?: Plan; problem?: string } => {
    if (!text.trim()) return {};
    try { return { plan: readPlan(text) }; } catch (error) { return { problem: error instanceof PlanError ? error.message : 'This plan could not be read.' }; }
};

export default function QueryPlanReader() {
    const [text, setText] = useState(PLAN_EXAMPLES[0][2]);
    const { plan, problem } = useMemo(() => read(text), [text]);
    const findings = useMemo(() => (plan ? findProblems(plan).filter(({ weight }) => weight >= 0.03 || !plan.measured).slice(0, 5) : []), [plan]);

    return (
        <div>
            <div className="mb-4 max-w-md">
                <SelectField label="Example from a test database" value={PLAN_EXAMPLES.find(([, , example]) => example === text)?.[0] ?? ''} onChange={(id) => setText(PLAN_EXAMPLES.find(([name]) => name === id)?.[2] ?? '')} options={[['', 'Your own plan'], ...PLAN_EXAMPLES.map(([id, name]) => [id, name] as const)]} />
            </div>
            <div className="wup-bench">
                <InputPane label="Query plan" value={text} onChange={setText} accept=".txt,.json,.log" placeholder={'Put EXPLAIN (ANALYZE, BUFFERS) in front of your query, run it, and paste what comes back.\n\nMySQL: EXPLAIN ANALYZE SELECT …'} />
                <ResultPane label="What to fix first" problem={problem} empty="The slow parts of the plan appear here, with what to do about them.">
                    {plan && <Advice plan={plan} findings={findings} />}
                </ResultPane>
            </div>
            {plan && <Steps plan={plan} findings={findings} />}
        </div>
    );
}

function Advice({ plan, findings }: { plan: Plan; findings: Finding[] }) {
    const top = heaviest(plan)[0];
    return (
        <div className="px-5 pb-5">
            <p className="text-[0.9375rem] leading-6 text-[#5b5335]">
                {plan.measured
                    ? <>The query took <strong className="text-ink">{ms(plan.total)}</strong>. {plan.total > 0 && <>Most of it, {Math.round((top.own / plan.total) * 100)}%, went into <strong className="text-ink">{title(top)}</strong>.</>}</>
                    : <>This plan holds only guesses, because the query was not run. Use {plan.database === 'MySQL' ? 'EXPLAIN ANALYZE' : 'EXPLAIN (ANALYZE, BUFFERS)'} to measure it. That really runs the query, so put a change between BEGIN and ROLLBACK.</>}
            </p>
            {findings.length ? (
                <ol className="mt-4 space-y-5">
                    {findings.map(({ node, title: name, text, sql, weight }, index) => (
                        <li key={`${node?.id}-${index}`} className="border-t border-ink/15 pt-4">
                            <h3 className="font-bold leading-snug">{name}</h3>
                            {plan.measured && weight >= 0.01 && <p className="mt-0.5 text-sm text-[#5b5335]">{Math.round(weight * 100)}% of the time</p>}
                            <p className="mt-1.5 text-[0.9375rem] leading-6">{text}</p>
                            {plan.database === 'MySQL' && sql && node?.table && node.table.length < 4 && <p className="mt-1.5 text-[0.9375rem] leading-6">MySQL only shows the short name from your query, so put the real table name in place of {node.table}.</p>}
                            {sql && <div className="mt-2.5 rounded-md bg-surface py-1 pl-4 pr-1"><div className="flex items-start justify-between gap-2"><pre className="min-w-0 flex-1 overflow-x-auto py-2 font-mono text-sm leading-6" tabIndex={0}>{sql}</pre><CopyButton text={sql} /></div></div>}
                        </li>
                    ))}
                </ol>
            ) : <p className="mt-4 border-t border-ink/15 pt-4 text-[0.9375rem] leading-6">Nothing in this plan stands out as a mistake. {plan.measured ? 'If it is still too slow, start with the longest bars below.' : ''}</p>}
        </div>
    );
}

function Steps({ plan, findings }: { plan: Plan; findings: Finding[] }) {
    const [open, setOpen] = useState<number | null>(null);
    const nodes = everyNode(plan);
    const longest = Math.max(...nodes.map(([node]) => node.own), 0.0001);
    const flagged = new Set(findings.map(({ node }) => node?.id));

    return (
        <section className="wup-sheet mt-4" aria-label="All steps">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 px-5 pt-4">
                <h2 className="font-display text-[1.0625rem] font-bold">All steps</h2>
                <p className="text-sm text-muted">Read from the inside out: the steps furthest to the right run first.</p>
            </div>
            <div className="mt-2 overflow-x-auto">
                <table className="wup-table min-w-[44rem]">
                    <thead><tr><th className="!pl-5">Step</th><th className="w-64">{plan.measured ? 'Its own time' : 'Its own cost'}</th><th className="num">Rows{plan.measured && ', guessed'}</th>{plan.measured && <th className="num">Rows, real</th>}{plan.measured && <th className="num !pr-5">Runs</th>}</tr></thead>
                    <tbody>
                        {nodes.map(([node, above]) => (
                            <tr key={node.id} className={flagged.has(node.id) ? 'bg-rule-soft' : ''}>
                                <td className="!pl-5">
                                    <div style={{ paddingLeft: `${Math.min(above.length, 12) * 1.1}rem` }}>
                                        {node.label && <span className="mr-2 text-sm text-muted">{node.label}</span>}
                                        <button type="button" onClick={() => setOpen(open === node.id ? null : node.id)} aria-expanded={open === node.id} className="text-left font-bold underline decoration-line decoration-2 underline-offset-4 hover:decoration-accent">{title(node)}</button>
                                        {open === node.id && (
                                            <div className="mt-2 max-w-xl text-sm leading-6">
                                                <p>{explain(node)}</p>
                                                {node.details.length > 0 && <dl className="mt-1 font-mono">{node.details.filter(([name]) => name !== 'Buffers').map(([name, value], index) => <div key={index} className="break-words"><dt className="inline text-muted">{name}: </dt><dd className="inline">{value}</dd></div>)}</dl>}
                                                {detail(node, 'Buffers') && <p className="mt-1 font-mono text-muted">Buffers: {detail(node, 'Buffers')}</p>}
                                            </div>
                                        )}
                                    </div>
                                </td>
                                <td>
                                    {node.never ? <span className="text-muted">never ran</span> : (
                                        <div className="flex items-center gap-2.5">
                                            <span className="h-3 rounded-r-[4px] bg-accent" style={{ width: `${Math.max((node.own / longest) * 8, 0.12)}rem` }} aria-hidden="true" />
                                            <span className="whitespace-nowrap text-sm tabular-nums">{plan.measured ? ms(node.own) : count(node.own)}</span>
                                        </div>
                                    )}
                                </td>
                                <td className="num">{node.planRows === undefined ? '' : count(node.planRows)}</td>
                                {plan.measured && <td className="num">{node.rows === undefined ? '' : count(node.rows)}</td>}
                                {plan.measured && <td className="num !pr-5">{node.loops === undefined ? '' : count(node.loops)}</td>}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {plan.measured && <p className="px-5 py-3 text-sm leading-6 text-muted">Rows are per run, as the database prints them. A time already covers all runs of a step, without the steps inside it.</p>}
        </section>
    );
}
