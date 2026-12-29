'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { fill, RECIPES, SLOTS, slotsOf, type Recipe, type Slot } from '@/lib/git-undo';
import { Choice, CopyButton, TextField } from '@/components/bench/controls';

const GROUPS = Array.from(new Set(RECIPES.map((recipe) => recipe.group)));
const DEFAULTS = Object.fromEntries(Object.entries(SLOTS).map(([slot, { value }]) => [slot, value])) as Record<Slot, string>;
const RISKS: Record<Recipe['risk'], { label: string; look: string }> = {
    safe: { label: 'Nothing gets lost', look: 'bg-accent-soft text-accent-strong' },
    rewrites: { label: 'Changes history', look: 'bg-rule text-ink' },
    deletes: { label: 'Deletes work', look: 'bg-[#fdeceb] text-[#7a1f16]' },
};

/** Every word that was typed has to appear somewhere. */
const matches = (recipe: Recipe, query: string) => {
    const text = `${fill(recipe.problem, DEFAULTS)} ${recipe.words} ${recipe.group} ${recipe.steps.map(([command]) => command).join(' ')}`.toLowerCase();
    return query.toLowerCase().split(/\s+/).filter((word) => word.length > 1 && !['the', 'my', 'git', 'how', 'to', 'in', 'on', 'of', 'do'].includes(word)).every((word) => text.includes(word.replace(/(?:ed|ing|s)$/, '')));
};

export default function GitUndo() {
    const [query, setQuery] = useState('');
    const [id, setId] = useState(RECIPES[0].id);
    const [pushed, setPushed] = useState<'no' | 'yes'>('no');
    const [names, setNames] = useState<Record<Slot, string>>(DEFAULTS);

    const found = useMemo(() => RECIPES.filter((recipe) => matches(recipe, query)), [query]);
    const recipe = RECIPES.find((item) => item.id === id)!;
    const plan = pushed === 'yes' && recipe.pushed ? recipe.pushed : recipe;
    const slots = slotsOf(plan.steps, recipe.problem);
    const commands = plan.steps.map(([command]) => fill(command, names));
    const risk = RISKS[plan.risk];

    return (
        <div className="wup-bench md:!grid-cols-[21rem_1fr]">
            <div className="flex min-w-0 flex-col">
                <div className="relative p-4 pb-2">
                    <Search className="pointer-events-none absolute left-7 top-[1.85rem] h-5 w-5 text-muted" aria-hidden="true" />
                    <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="What went wrong?" aria-label="Search problems" className="input-field h-12 pl-11" />
                </div>
                <div className="max-h-[19rem] overflow-y-auto px-2 pb-3 md:max-h-[38rem]">
                    {GROUPS.map((group) => {
                        const items = found.filter((item) => item.group === group);
                        return items.length > 0 && (
                            <div key={group} className="mt-2">
                                <h2 className="px-3 py-1 text-sm font-bold text-muted">{group}</h2>
                                <ul>
                                    {items.map((item) => (
                                        <li key={item.id}>
                                            <button type="button" onClick={() => setId(item.id)} aria-current={item.id === id ? 'true' : undefined} className={`w-full rounded-md px-3 py-2 text-left text-[0.9375rem] leading-snug ${item.id === id ? 'bg-mat font-bold text-white' : 'hover:bg-accent-soft'}`}>
                                                {fill(item.problem, names)}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                    {!found.length && <p className="px-3 py-4 text-[0.9375rem] leading-6 text-muted">Nothing fits those words. Try fewer, such as &quot;branch&quot; or &quot;amend&quot;.</p>}
                </div>
            </div>

            <div className="min-w-0 p-5 md:p-6" aria-live="polite">
                <h2 className="font-display text-2xl font-extrabold leading-tight">{fill(recipe.problem, names)}</h2>
                {recipe.pushed && (
                    <div className="mt-4">
                        <Choice label="Have you pushed it already?" showLabel onSheet options={[['no', 'Not yet'], ['yes', 'Yes, it is on the server']]} value={pushed} onChange={setPushed} />
                    </div>
                )}
                {slots.length > 0 && (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        {slots.map((slot) => <TextField key={slot} label={SLOTS[slot].label} onSheet mono value={names[slot]} onChange={(value) => setNames({ ...names, [slot]: value })} />)}
                    </div>
                )}
                <div className="mt-5 rounded-md bg-rule-soft p-4 md:p-5">
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                        <span className={`rounded px-2.5 py-1 text-sm font-bold ${risk.look}`}>{risk.label}</span>
                        <CopyButton text={commands.join('\n')} label={commands.length > 1 ? 'Copy all' : 'Copy'} />
                    </div>
                    <ol className="space-y-4">
                        {plan.steps.map(([command, why]) => (
                            <li key={command}>
                                <code className="block overflow-x-auto whitespace-pre py-1 font-mono text-[1.0625rem] font-bold">{fill(command, names)}</code>
                                <span className="block text-[0.9375rem] leading-6 text-[#5b5335]">{fill(why, names)}</span>
                            </li>
                        ))}
                    </ol>
                </div>
                <p className="mt-4 text-[0.9375rem] leading-6">{fill(plan.note, names)}</p>
            </div>
        </div>
    );
}
