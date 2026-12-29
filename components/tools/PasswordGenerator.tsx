'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, RefreshCw } from 'lucide-react';
import { countLeaks, FAST, makePassword, measurePassword, setsFor, SLOW, timeToGuess, type PasswordOptions } from '@/lib/password';
import { CopyButton, RangeField, Tick } from '@/components/bench/controls';

const KINDS: [keyof PasswordOptions, string][] = [['lower', 'Small letters'], ['upper', 'Capital letters'], ['digits', 'Numbers'], ['symbols', 'Symbols'], ['clear', 'No look-alikes (l, 1, I, O, 0)']];

export default function PasswordGenerator() {
    const [options, setOptions] = useState<PasswordOptions>({ length: 16, lower: true, upper: true, digits: true, symbols: true, clear: false });
    const [password, setPassword] = useState('');
    const make = useCallback(() => setPassword(makePassword(options)), [options]);
    useEffect(make, [make]);

    const guesses = options.length * Math.log10(setsFor(options).join('').length || 1);

    return (
        <div className="space-y-4">
            <div className="wup-bench">
                <div className="space-y-4 p-5">
                    <h2 className="font-display text-[1.0625rem] font-bold">Make a password</h2>
                    <RangeField label="Length" onSheet value={options.length} onChange={(length) => setOptions({ ...options, length })} min={8} max={64} />
                    <div className="grid gap-x-6 sm:grid-cols-2">
                        {KINDS.map(([name, label]) => <Tick key={name} onSheet checked={options[name] as boolean} onChange={(checked) => setOptions({ ...options, [name]: checked })}>{label}</Tick>)}
                    </div>
                </div>
                <div className="flex flex-col bg-rule-soft p-5" aria-live="polite">
                    <h2 className="font-display text-[1.0625rem] font-bold">Your password</h2>
                    <p className="my-4 min-h-[4rem] break-all font-mono text-2xl font-bold leading-9">{password || <span className="font-sans text-base font-normal text-[#5b5335]">Tick at least one kind of character.</span>}</p>
                    {password && (
                        <p className="text-[0.9375rem] leading-6 text-[#5b5335]">
                            On average, guessing it at 100 billion tries a second takes {timeToGuess(guesses, FAST)}.
                        </p>
                    )}
                    <div className="mt-auto flex flex-wrap gap-3 pt-5">
                        <CopyButton text={password} label="Copy password" className="btn-primary" />
                        <button type="button" onClick={make} className="btn-secondary"><RefreshCw className="h-4 w-4" aria-hidden="true" /> Another one</button>
                    </div>
                </div>
            </div>
            <StrengthCheck />
        </div>
    );
}

function StrengthCheck() {
    const [password, setPassword] = useState('');
    const [visible, setVisible] = useState(false);
    const [leaks, setLeaks] = useState<number | 'loading' | 'failed' | null>(null);
    const { guesses, reasons } = useMemo(() => measurePassword(password), [password]);
    const verdict = guesses < 6 ? 'Very weak' : guesses < 10 ? 'Weak' : guesses < 14 ? 'Fair' : guesses < 18 ? 'Strong' : 'Very strong';

    const type = (value: string) => { setPassword(value); setLeaks(null); };
    const check = async () => {
        setLeaks('loading');
        try { setLeaks(await countLeaks(password)); } catch { setLeaks('failed'); }
    };

    return (
        <div className="wup-sheet p-5">
            <label htmlFor="password-check" className="font-display text-[1.0625rem] font-bold">Check a password you have</label>
            <div className="relative mt-3 max-w-xl">
                <input
                    id="password-check" type={visible ? 'text' : 'password'} value={password} onChange={(event) => type(event.target.value)}
                    autoComplete="off" autoCapitalize="off" spellCheck={false} data-paste="" className="input-field h-12 pr-12 font-mono" placeholder="Type or paste it here"
                />
                <button type="button" onClick={() => setVisible(!visible)} className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center text-muted hover:text-ink" aria-label={visible ? 'Hide password' : 'Show password'}>
                    {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
            </div>
            {password && (
                <div className="mt-4 max-w-2xl" aria-live="polite">
                    <p className="font-display text-2xl font-extrabold">{verdict}</p>
                    <div className="mt-2 h-3 max-w-xl overflow-hidden rounded-sm bg-line" aria-hidden="true">
                        <div className={`h-full ${guesses < 10 ? 'bg-[#b42318]' : guesses < 14 ? 'bg-rule' : 'bg-accent'}`} style={{ width: `${Math.min(100, Math.max(4, (guesses / 20) * 100))}%` }} />
                    </div>
                    <table className="wup-table mt-4">
                        <tbody>
                            <tr><td>If the website stores passwords badly</td><td className="font-bold">{timeToGuess(guesses, FAST)}</td></tr>
                            <tr><td>If it stores them well (bcrypt, Argon2)</td><td className="font-bold">{timeToGuess(guesses, SLOW)}</td></tr>
                        </tbody>
                    </table>
                    {reasons.length > 0 && <ul className="mt-4 list-disc space-y-1 pl-5 text-[0.9375rem] leading-6">{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
                    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <button type="button" onClick={check} disabled={leaks === 'loading'} className="btn-secondary">{leaks === 'loading' ? 'Checking…' : 'Check known leaks'}</button>
                        <p className="text-[0.9375rem] leading-6">
                            {leaks === null && <span className="text-muted">Sends the first 5 of 40 hash characters to Have I Been Pwned, never the password.</span>}
                            {leaks === 'failed' && 'The leak list could not be reached. Try again in a moment.'}
                            {leaks === 0 && 'Not in any known leak.'}
                            {typeof leaks === 'number' && leaks > 0 && <strong className="text-[#7a1f16]">Found {leaks === 1 ? 'once' : `${leaks.toLocaleString('en')} times`} in leaked passwords. Don&apos;t use it anywhere.</strong>}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
