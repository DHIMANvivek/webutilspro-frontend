'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ALGORITHM_INFO, ALGORITHMS, SortStep } from '@/lib/algorithms/SortingAlgorithms';
import { useAudioSynth } from '@/hooks/useAudioSynth';
import { randomBelow, shuffle } from '@/lib/random';
import { Choice, RangeField, SelectField } from '@/components/bench/controls';

const NAMES = Object.keys(ALGORITHMS);
const COLOURS = { idle: '#a9c2b9', look: '#ffcc1a', move: '#b42318', done: '#0f6a5a' };
type Order = 'random' | 'nearly' | 'reversed' | 'few';

interface Runner { name: string; steps: Generator<SortStep>; now: SortStep; looks: number; moves: number; place: number }

function values(order: Order, size: number) {
    const even = Array.from({ length: size }, (_, index) => Math.round(((index + 1) / size) * 100));
    if (order === 'random') return shuffle(even);
    if (order === 'reversed') return even.reverse();
    if (order === 'few') return shuffle(even.map((value) => Math.ceil(value / 25) * 25));
    // A handful of neighbours change places.
    for (let round = 0; round < Math.max(2, size / 12); round += 1) {
        const index = randomBelow(size - 3);
        [even[index], even[index + 3]] = [even[index + 3], even[index]];
    }
    return even;
}

function draw(canvas: HTMLCanvasElement, { now, place }: Runner) {
    const ratio = window.devicePixelRatio || 1;
    const [width, height] = [canvas.clientWidth, canvas.clientHeight];
    if (canvas.width !== Math.round(width * ratio)) { canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio); }
    const context = canvas.getContext('2d')!;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const step = width / now.array.length;
    const gap = step > 5 ? 2 : step > 2.5 ? 1 : 0;
    const [look, move, done] = [new Set(now.activeIndices), new Set(now.swapIndices), new Set(now.sortedIndices)];
    if (now.pivotIndex !== undefined) look.add(now.pivotIndex);
    now.array.forEach((value, index) => {
        context.fillStyle = place || done.has(index) ? COLOURS.done : move.has(index) ? COLOURS.move : look.has(index) ? COLOURS.look : COLOURS.idle;
        const tall = (value / 100) * (height - 4);
        context.fillRect(index * step, height - tall, step - gap, tall);
    });
}

export default function AlgoRhythm() {
    const [mode, setMode] = useState<'one' | 'race'>('one');
    const [name, setName] = useState(NAMES[0]);
    const [order, setOrder] = useState<Order>('random');
    const [size, setSize] = useState(40);
    const [speed, setSpeed] = useState(50);
    const [muted, setMuted] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [, redraw] = useState(0);
    const runners = useRef<Runner[]>([]);
    const boards = useRef(new Map<string, HTMLCanvasElement>());
    const { initAudio, playTone } = useAudioSynth({ volume: 0.1 });

    const paint = useCallback(() => {
        runners.current.forEach((runner) => { const canvas = boards.current.get(runner.name); if (canvas) draw(canvas, runner); });
        redraw((count) => count + 1);
    }, []);

    const reset = useCallback(() => {
        const array = values(order, size);
        const still: SortStep = { array, activeIndices: [], swapIndices: [], sortedIndices: [] };
        runners.current = (mode === 'race' ? NAMES : [name]).map((title) => ({ name: title, steps: ALGORITHMS[title]([...array]), now: still, looks: 0, moves: 0, place: 0 }));
        setPlaying(false);
        redraw((count) => count + 1);
    }, [mode, name, order, size]);

    useEffect(reset, [reset]);
    useEffect(() => { paint(); window.addEventListener('resize', paint); return () => window.removeEventListener('resize', paint); }, [paint, mode, name, order, size]);

    useEffect(() => {
        if (!playing) return;
        const perSecond = 2 * 10 ** ((speed / 100) * 3.2);
        let frame = 0;
        let last = performance.now();
        let owed = 1;
        let lastTone = 0;
        const run = (time: number) => {
            owed = Math.min(owed + ((time - last) / 1000) * perSecond, 400);
            last = time;
            for (; owed >= 1; owed -= 1) {
                for (const runner of runners.current) {
                    if (runner.place) continue;
                    const { value, done } = runner.steps.next();
                    if (done || !value) { runner.place = 1 + runners.current.filter(({ place, looks, moves }) => place && looks + moves < runner.looks + runner.moves).length; continue; }
                    runner.now = value;
                    if (value.swapIndices.length) runner.moves += 1;
                    else if (value.activeIndices.length) runner.looks += 1;
                }
            }
            const lead = runners.current.find(({ place }) => !place);
            if (!muted && lead && time - lastTone > 30) {
                const heard = [...lead.now.swapIndices, ...lead.now.activeIndices].map((index) => lead.now.array[index]);
                if (heard.length) { playTone(Math.max(...heard), 100); lastTone = time; }
            }
            paint();
            if (lead) frame = requestAnimationFrame(run);
            else setPlaying(false);
        };
        frame = requestAnimationFrame(run);
        return () => cancelAnimationFrame(frame);
    }, [playing, speed, muted, paint, playTone]);

    const finished = runners.current.length > 0 && runners.current.every(({ place }) => place);
    const toggle = () => { if (finished) reset(); initAudio(); setPlaying((on) => finished || !on); };
    const info = ALGORITHM_INFO[name as keyof typeof ALGORITHM_INFO];

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-end gap-x-6 gap-y-3">
                <Choice label="How many" options={[['one', 'One algorithm'], ['race', 'Race all seven']]} value={mode} onChange={setMode} />
                {mode === 'one' && <SelectField label="Algorithm" value={name} onChange={setName} options={NAMES.map((title) => [title, title] as const)} className="w-48" />}
                <SelectField label="The bars start" value={order} onChange={(value) => setOrder(value as Order)} options={[['random', 'in random order'], ['nearly', 'nearly sorted'], ['reversed', 'the wrong way round'], ['few', 'with only 4 heights']]} className="w-52" />
                <RangeField label="Bars" value={size} onChange={setSize} min={10} max={120} className="w-40" />
                <RangeField label="Speed" value={speed} onChange={setSpeed} min={0} max={100} className="w-40" />
            </div>

            <div className="wup-sheet p-4 md:p-5">
                <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={toggle} className="btn-primary min-w-28">{playing ? <><Pause className="h-5 w-5" aria-hidden="true" /> Pause</> : <><Play className="h-5 w-5" aria-hidden="true" /> {finished ? 'Again' : 'Play'}</>}</button>
                    <button type="button" onClick={reset} className="btn-small"><RotateCcw className="h-4 w-4" aria-hidden="true" /> New bars</button>
                    <button type="button" onClick={() => setMuted(!muted)} aria-pressed={muted} className="btn-small">{muted ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />} {muted ? 'Sound is off' : 'Sound is on'}</button>
                    <ul className="ml-auto flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                        {([['look', 'compared'], ['move', 'moved'], ['done', 'in place']] as const).map(([key, text]) => <li key={key} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: COLOURS[key] }} aria-hidden="true" />{text}</li>)}
                    </ul>
                </div>

                <div className={`mt-4 grid gap-x-6 gap-y-5 ${mode === 'race' ? 'sm:grid-cols-2 lg:grid-cols-3' : ''}`}>
                    {(mode === 'race' ? NAMES : [name]).map((title) => {
                        const runner = runners.current.find((item) => item.name === title);
                        return (
                            <section key={title}>
                                <div className="flex items-baseline justify-between gap-3">
                                    <h2 className="font-display text-lg font-bold">{title}{mode === 'race' && runner?.place ? <span className="ml-2 rounded-sm bg-rule px-1.5 text-base">{runner.place}{['th', 'st', 'nd', 'rd'][runner.place] ?? 'th'}</span> : null}</h2>
                                    <p className="font-mono text-sm tabular-nums text-muted">{(runner?.looks ?? 0).toLocaleString('en')} compared, {(runner?.moves ?? 0).toLocaleString('en')} moved</p>
                                </div>
                                <canvas ref={(canvas) => { if (canvas) boards.current.set(title, canvas); else boards.current.delete(title); }} role="img" aria-label={`Bars being sorted by ${title}`} className={`mt-2 block w-full border-b-2 border-ink ${mode === 'race' ? 'h-32' : 'h-64 md:h-[24rem]'}`} />
                            </section>
                        );
                    })}
                </div>
                <p className="mt-4 max-w-3xl leading-7 text-muted">{mode === 'race' ? 'All seven get the same bars and take one step at a time. The one that needs the fewest steps wins.' : `${info.description} The work grows as ${info.complexity}.`}</p>
            </div>
        </div>
    );
}
