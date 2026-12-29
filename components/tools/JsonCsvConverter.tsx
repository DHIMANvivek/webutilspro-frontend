'use client';

import { useMemo, useState } from 'react';
import { csvToJson, guessSeparator, jsonToCsv, parseCsv, SEPARATORS } from '@/lib/csv';
import { parseJson } from '@/lib/json-repair';
import { SelectField } from '@/components/bench/controls';
import TextBench, { type BenchMode } from '@/components/bench/TextBench';

const PEOPLE = JSON.stringify([
    { id: 1, name: 'Ana Silva', address: { city: 'Lisbon', zip: '01100' }, tags: ['new', 'vip'] },
    { id: 2, name: 'Ravi "Rav" Mehta', address: { city: 'Pune, MH', zip: '411001' }, tags: [] },
    { id: 3, name: 'Zoë Brandt', address: { city: 'Köln', zip: '50667' }, active: true },
], null, 2);

const SHOWN_ROWS = 20;

export default function JsonCsvConverter() {
    const [separator, setSeparator] = useState(',');
    const modes = useMemo<BenchMode[]>(() => [
        {
            id: 'csv', label: 'JSON to CSV', input: 'JSON', output: 'CSV', example: PEOPLE, fileName: 'data.csv', accept: '.json,.txt', reverse: 'json', placeholder: '[{"id": 1, "name": "Ana"}]',
            run: (text) => jsonToCsv(parseJson(text), separator),
        },
        {
            id: 'json', label: 'CSV to JSON', input: 'CSV', output: 'JSON', example: 'id,name,address.city,zip,active\n1,"Silva, Ana",Lisbon,01100,true\n2,Ravi,Pune,411001,false', fileName: 'data.json', accept: '.csv,.tsv,.txt', reverse: 'csv', placeholder: 'id,name\n1,Ana',
            run: (text) => JSON.stringify(csvToJson(text), null, 2),
        },
    ], [separator]);

    return (
        <TextBench
            modes={modes}
            wrap={false}
            options={<SelectField label="Between columns" value={separator} onChange={setSeparator} options={SEPARATORS} className="flex items-center gap-3 [&>span]:mb-0 [&>span]:whitespace-nowrap" />}
            guess={(text) => (/^\s*[[{]/.test(text) ? 'csv' : 'json')}
            below={({ mode, input, output }) => output && <Table csv={mode === 'csv' ? output : input} />}
        />
    );
}

function Table({ csv }: { csv: string }) {
    let rows: string[][];
    try {
        rows = parseCsv(csv, guessSeparator(csv));
    } catch {
        return null;
    }
    const [header, ...body] = rows;
    return (
        <div className="wup-sheet mt-4 p-5">
            <h2 className="font-display text-[1.0625rem] font-bold">
                {body.length.toLocaleString('en')} {body.length === 1 ? 'row' : 'rows'}, {header.length} {header.length === 1 ? 'column' : 'columns'}
                {body.length > SHOWN_ROWS && <span className="font-sans font-normal text-muted">, the first {SHOWN_ROWS} shown</span>}
            </h2>
            <div className="mt-2 overflow-x-auto" tabIndex={0}>
                <table className="wup-table text-sm">
                    <thead><tr>{header.map((name, index) => <th key={index} scope="col" className="whitespace-nowrap">{name}</th>)}</tr></thead>
                    <tbody>
                        {body.slice(0, SHOWN_ROWS).map((cells, index) => (
                            <tr key={index}>{header.map((_, at) => <td key={at} className="max-w-xs truncate">{cells[at]}</td>)}</tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
