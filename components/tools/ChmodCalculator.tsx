'use client';

import { useState } from 'react';
import { ACTIONS, describeMode, parseMode, toLetters, toOctal, toSymbols, WHO } from '@/lib/chmod';
import { Choice, CopyButton, TextField, Tick } from '@/components/bench/controls';

const USUAL: [number, string][] = [[0o644, 'Web page or text file'], [0o755, 'Folder or program'], [0o600, 'SSH key or .env file'], [0o700, 'Private folder'], [0o775, 'Folder shared with a group'], [0o1777, 'Shared folder like /tmp']];
const SPECIAL: [number, string, string][] = [[0o4000, 'Setuid', 'The program runs as the owner of the file'], [0o2000, 'Setgid', 'New files in the folder get the folder\'s group'], [0o1000, 'Sticky', 'Only the owner of a file can delete it from the folder']];

function warning(mode: number, folder: boolean) {
    const everyone = mode & 7;
    if (everyone & 2 && !(folder && mode & 0o1000)) return `Everyone on the computer can ${folder ? 'add and delete files here' : 'change this file'}. That is hardly ever what you want.`;
    if (mode & 0o4000 && !folder) return 'With setuid, every user runs this program with its owner\'s rights. Only use it if you know why.';
    if (folder && mode & 0o444 && !(mode & 0o100)) return 'Without "Run", the owner can\'t open the folder.';
    if (folder && !(everyone & 1) && everyone & 4) return 'Others can list the names in this folder, but can\'t open anything in it without "Run".';
    return '';
}

export default function ChmodCalculator() {
    const [mode, setMode] = useState(0o755);
    const [text, setText] = useState('755');
    const [kind, setKind] = useState<'file' | 'folder'>('file');
    const folder = kind === 'folder';
    const octal = toOctal(mode);
    const valid = parseMode(text) !== null;

    const change = (next: number) => { setMode(next); setText(toOctal(next)); };
    const type = (value: string) => {
        setText(value);
        const next = parseMode(value);
        if (next !== null) setMode(next);
    };
    const note = warning(mode, folder);
    const commands: [string, string][] = folder
        ? [['This folder', `chmod ${octal} folder`], ['Every folder below it', `find folder -type d -exec chmod ${octal} {} +`]]
        : [['One file', `chmod ${octal} file`], ['Every file in a folder', `find folder -type f -exec chmod ${octal} {} +`]];

    return (
        <div>
            <div className="wup-bench">
                <div className="p-5">
                    <Choice label="For a" options={[['file', 'File'], ['folder', 'Folder']]} value={kind} onChange={setKind} onSheet />
                    <table className="mt-5 w-full text-left">
                        <thead><tr><td />{ACTIONS.map(([name]) => <th key={name} scope="col" className="pb-1 text-center text-sm font-bold">{name}</th>)}</tr></thead>
                        <tbody>
                            {WHO.map((who, row) => (
                                <tr key={who} className="border-t border-line">
                                    <th scope="row" className="py-1 pr-2 text-[0.9375rem] font-bold">{who}</th>
                                    {ACTIONS.map(([name, bit]) => {
                                        const value = bit << (6 - row * 3);
                                        return (
                                            <td key={name} className="p-0 text-center">
                                                <label className="inline-flex h-12 w-full cursor-pointer items-center justify-center">
                                                    <input type="checkbox" checked={Boolean(mode & value)} onChange={() => change(mode ^ value)} className="h-6 w-6 accent-mat" aria-label={`${who}: ${name}`} />
                                                </label>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <details className="mt-3 border-t border-line pt-1" open={mode > 0o777 || undefined}>
                        <summary className="cursor-pointer py-2.5 text-[0.9375rem] font-bold">Special bits</summary>
                        {SPECIAL.map(([bit, name, text]) => <Tick key={bit} onSheet checked={Boolean(mode & bit)} onChange={() => change(mode ^ bit)}><strong>{name}</strong>: {text}</Tick>)}
                    </details>
                </div>
                <div className="bg-rule-soft p-5">
                    <TextField label="Number, or letters from ls -l" onSheet mono paste value={text} onChange={type} aria-invalid={!valid} className="[&_input]:h-16 [&_input]:text-3xl [&_input]:font-bold" />
                    {!valid && <p className="mt-2 text-[0.9375rem] text-[#7a1f16]" role="alert">Use three or four digits from 0 to 7, such as 644, or nine letters, such as rw-r--r--.</p>}
                    <p className="mt-4 font-mono text-lg">{folder ? 'd' : '-'}{toLetters(mode)}<span className="ml-4 text-sm text-[#5b5335]">{toSymbols(mode)}</span></p>
                    <ul className="mt-3 space-y-1 text-[0.9375rem] leading-6" aria-live="polite">
                        {describeMode(mode, folder).map(({ who, text }) => <li key={who}><strong>{who}</strong> {text}.</li>)}
                    </ul>
                    {note && <p className="mt-4 rounded-md bg-white px-4 py-3 text-[0.9375rem] leading-6">{note}</p>}
                </div>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <div className="wup-sheet p-5">
                    <h2 className="font-display text-[1.0625rem] font-bold">Commands</h2>
                    {commands.map(([label, command]) => (
                        <div key={label} className="mt-2 border-t border-line pt-2">
                            <div className="flex items-center justify-between"><span className="text-sm text-muted">{label}</span><CopyButton text={command} /></div>
                            <code className="break-words font-mono text-[0.9375rem]">{command}</code>
                        </div>
                    ))}
                </div>
                <div className="wup-sheet p-5">
                    <h2 className="font-display text-[1.0625rem] font-bold">Usual choices</h2>
                    <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
                        {USUAL.map(([value, label]) => (
                            <li key={value} className="border-t border-line">
                                <button type="button" onClick={() => change(value)} className="flex min-h-12 w-full items-center gap-3 py-1.5 text-left text-[0.9375rem] hover:underline"><span className="w-12 font-mono font-bold">{toOctal(value)}</span>{label}</button>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
