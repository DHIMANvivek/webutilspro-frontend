'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { readUuid, uuidV4, uuidV7 } from '@/lib/random';
import { Choice, RangeField, SelectField, TextField, Tick } from '@/components/bench/controls';
import { ResultPane } from '@/components/bench/panes';

const SHAPES = [['line', 'One per line'], ['comma', 'With commas'], ['json', 'JSON list'], ['sql', 'SQL list']] as const;

const shape = (ids: string[], kind: string) => ({
    line: ids.join('\n'),
    comma: ids.join(', '),
    json: JSON.stringify(ids, null, 2),
    sql: `(${ids.map((id) => `'${id}'`).join(',\n ')})`,
}[kind]!);

export default function UuidGenerator() {
    const [version, setVersion] = useState<'4' | '7'>('4');
    const [count, setCount] = useState(5);
    const [upper, setUpper] = useState(false);
    const [dashes, setDashes] = useState(true);
    const [format, setFormat] = useState('line');
    const [ids, setIds] = useState<string[]>([]);
    const [check, setCheck] = useState('');

    const make = useCallback(() => setIds(Array.from({ length: count }, () => (version === '7' ? uuidV7() : uuidV4()))), [count, version]);
    // Made in the browser only. On the server every visitor would get the same ones.
    useEffect(make, [make]);

    const output = useMemo(() => shape(ids.map((id) => (dashes ? id : id.replace(/-/g, ''))).map((id) => (upper ? id.toUpperCase() : id)), format), [ids, dashes, upper, format]);
    const info = check.trim() ? readUuid(check) : null;

    return (
        <div>
            <div className="wup-bench">
                <div className="space-y-5 p-5">
                    <Choice label="Version" showLabel onSheet options={[['4', '4, random'], ['7', '7, sorts by time']]} value={version} onChange={setVersion} />
                    <RangeField label="How many" onSheet value={count} onChange={setCount} min={1} max={500} />
                    <SelectField label="Write them" onSheet value={format} onChange={setFormat} options={SHAPES} />
                    <div>
                        <Tick onSheet checked={dashes} onChange={setDashes}>With dashes</Tick>
                        <Tick onSheet checked={upper} onChange={setUpper}>Capital letters</Tick>
                    </div>
                    <button type="button" onClick={make} className="btn-primary"><RefreshCw className="h-4 w-4" aria-hidden="true" /> New IDs</button>
                </div>
                <ResultPane label={count === 1 ? 'Your ID' : `${count} IDs`} text={ids.length ? output : ''} fileName={format === 'json' ? 'uuids.json' : 'uuids.txt'} empty="" />
            </div>
            <div className="wup-sheet mt-4 p-5">
                <TextField label="Check an ID you have" onSheet mono value={check} onChange={setCheck} placeholder="Paste a UUID" />
                {check.trim() && (
                    <p className="mt-3 text-[0.9375rem] leading-6" aria-live="polite">
                        {info ? <>This is {info.version}.{info.made && <> It was made on <span className="wup-mark font-mono">{info.made.toISOString().replace('T', ' ').slice(0, 19)} UTC</span>.</>}</>
                            : 'This isn\'t a UUID. It needs 32 characters from 0-9 and a-f, usually with four dashes.'}
                    </p>
                )}
            </div>
        </div>
    );
}
