'use client';

import { useState } from 'react';
import { Bell, RotateCcw } from 'lucide-react';
import { classNames, EASINGS, Effect, EFFECTS, EXPORTS, keyframes, Settings, shorthand } from '@/lib/motion';
import { Choice, CopyButton, RangeField, SelectField, Tick } from '@/components/bench/controls';

const start = ({ duration, easing, loop, strength }: Effect): Settings => ({ duration, delay: 0, easing, loop, strength: strength?.value ?? 0 });
/** The shimmer and the moving text need these backgrounds in the preview too. */
const LOOK: Record<string, React.CSSProperties> = {
    shimmer: { background: 'linear-gradient(90deg,#e2e8f0 25%,#f8fafc 50%,#e2e8f0 75%) 0 0 / 200% 100%' },
    'gradient-text': { background: 'linear-gradient(90deg,#0f6a5a,#f59e0b,#0f6a5a) 0 0 / 200% 100%', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' },
};

export default function TailwindAnimations() {
    const [effect, setEffect] = useState(EFFECTS[1]);
    const [settings, setSettings] = useState(() => start(EFFECTS[1]));
    const [round, setRound] = useState(0);
    const [target, setTarget] = useState('v4');

    const pick = (next: Effect) => { setEffect(next); setSettings(start(next)); setRound((count) => count + 1); };
    const set = (values: Partial<Settings>) => { setSettings((all) => ({ ...all, ...values })); setRound((count) => count + 1); };
    const code = EXPORTS.find(([id]) => id === target)![2](effect, settings);
    const usage = target === 'css' ? `<div class="${effect.id}">…</div>` : `<div class="${classNames(effect)}">…</div>`;
    const animation = shorthand(effect, settings);
    const style = { ...LOOK[effect.id], animation };

    return (
        <div>
            {/* !important, because people who turned movement off came here to look at it. */}
            <style>{`${keyframes(effect, settings.strength)} .motion-sample { animation: ${animation} !important; animation-duration: ${settings.duration}s !important; animation-iteration-count: ${settings.loop ? 'infinite' : 1} !important; }`}</style>
            <div className="wup-bench md:!grid-cols-[16rem_1fr]">
                <div className="max-h-[17rem] overflow-y-auto p-3 md:max-h-none">
                    {(['Appearing', 'Getting attention', 'Always moving'] as const).map((use) => (
                        <fieldset key={use} className="mb-3">
                            <legend className="px-2 py-1 text-sm font-bold text-muted">{use}</legend>
                            {EFFECTS.filter((item) => item.use === use).map((item) => (
                                <button key={item.id} type="button" onClick={() => pick(item)} aria-pressed={item === effect} className={`block w-full rounded-md px-3 py-2 text-left text-[0.9375rem] font-medium ${item === effect ? 'bg-mat text-white' : 'hover:bg-accent-soft'}`}>{item.name}</button>
                            ))}
                        </fieldset>
                    ))}
                </div>
                <div className="flex min-w-0 flex-col">
                    <div className="relative flex min-h-[17rem] flex-1 items-center justify-center overflow-hidden bg-rule-soft p-8">
                        <div key={round} className={`motion-sample ${effect.classes?.includes('origin-top') ? 'origin-top' : ''}`} style={style}>
                            {effect.sample === 'button' ? <span className="block rounded-md bg-accent px-7 py-3.5 text-lg font-bold text-white">Order now</span>
                                : effect.sample === 'bell' ? <Bell className="h-16 w-16 text-ink" aria-hidden="true" />
                                : effect.sample === 'text' ? <p className="font-display text-4xl font-extrabold md:text-5xl">Fresh bread at seven</p>
                                : effect.sample === 'skeleton' ? <div className="h-28 w-64 rounded-md" />
                                : <div className="w-64 rounded-lg bg-white p-5 shadow-sheet"><p className="font-display text-xl font-bold">Order 1042</p><p className="mt-1 text-muted">Two loaves, ready at 7:30</p></div>}
                        </div>
                        <button type="button" onClick={() => setRound((count) => count + 1)} className="btn-small absolute right-2 top-2"><RotateCcw className="h-4 w-4" aria-hidden="true" /> Play again</button>
                    </div>
                    <div className="grid gap-x-6 gap-y-2 border-t border-line p-5 sm:grid-cols-2 lg:grid-cols-3">
                        <RangeField label="Time" onSheet value={settings.duration} onChange={(duration) => set({ duration })} min={0.1} max={10} step={0.05} unit=" s" />
                        <RangeField label="Wait before" onSheet value={settings.delay} onChange={(delay) => set({ delay })} min={0} max={3} step={0.05} unit=" s" />
                        {effect.strength && <RangeField label={effect.strength.label} onSheet value={settings.strength} onChange={(strength) => set({ strength })} min={effect.strength.min} max={effect.strength.max} unit={effect.strength.unit} />}
                        <SelectField label="Speed curve" onSheet value={settings.easing} onChange={(easing) => set({ easing })} options={EASINGS} />
                        <div className="flex items-end"><Tick onSheet checked={settings.loop} onChange={(loop) => set({ loop })}>Repeat forever</Tick></div>
                    </div>
                </div>
            </div>
            <div className="wup-sheet mt-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3"><Choice label="Code for" onSheet options={EXPORTS.map(([id, name]) => [id, name] as const)} value={target} onChange={setTarget} /><CopyButton text={code} /></div>
                <pre className="wup-code mt-3" tabIndex={0}>{code}</pre>
                <div className="mt-4 flex items-center justify-between gap-3"><h2 className="font-bold">Then use it like this</h2><CopyButton text={usage} /></div>
                <pre className="wup-code whitespace-pre-wrap break-words" tabIndex={0}>{usage}</pre>
            </div>
        </div>
    );
}
