'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, TriangleAlert, X } from 'lucide-react';
import { auditClaims, decodeJwt, exampleJwt, signHmac, type Finding, type Jwt } from '@/lib/jwt';
import { keysFor, weakSecrets } from '@/lib/weak-secrets';
import { InputPane, Problem } from '@/components/bench/panes';

interface Search {
    tried: number;
    total: number;
    state: 'running' | 'found' | 'safe' | 'stopped';
    secret?: string;
    ms: number;
}

const ICONS = { good: Check, warn: TriangleAlert, bad: X };
const COLOURS = { good: 'bg-accent text-white', warn: 'bg-rule text-ink', bad: 'bg-[#b42318] text-white' };

function read(token: string): Jwt | string {
    try { return decodeJwt(token); } catch (error) { return (error as Error).message; }
}

export default function JwtAuditClient() {
    const [token, setToken] = useState('');
    const [example, setExample] = useState('');
    const [ownList, setOwnList] = useState<{ name: string; words: string[] } | null>(null);
    const [search, setSearch] = useState<Search | null>(null);
    const picker = useRef<HTMLInputElement>(null);

    const jwt = useMemo(() => (token.trim() ? read(token) : null), [token]);
    const decoded = typeof jwt === 'object' ? jwt : null;
    const alg = String(decoded?.header.alg ?? '');
    const canGuess = /^HS(256|384|512)$/.test(alg) && Boolean(decoded?.signature);
    const findings = useMemo(() => (decoded ? auditClaims(decoded) : []), [decoded]);

    useEffect(() => {
        exampleJwt({ sub: 'user_8421', email: 'asha@example.com', password: 'not-a-good-idea', role: 'admin' }, 'secret123').then(setExample);
    }, []);

    // Signs the token with one word after another and compares. Runs in small steps so the page stays usable.
    useEffect(() => {
        if (!decoded || !canGuess) return setSearch(null);
        let stop = false;
        const words = ownList?.words ?? weakSecrets();
        const started = performance.now();
        const report = (tried: number, state: Search['state'], secret?: string) => setSearch({ tried, total: words.length, state, secret, ms: performance.now() - started });
        report(0, 'running');
        (async () => {
            const step = 400;
            for (let at = 0; at < words.length && !stop; at += step) {
                const batch = words.slice(at, at + step);
                const matches = await Promise.all(batch.map(async (word) => (await Promise.all(keysFor(word).map((key) => signHmac(alg, key, decoded.signed)))).includes(decoded.signature)));
                if (stop) return;
                const hit = matches.indexOf(true);
                if (hit >= 0) return report(at + hit + 1, 'found', batch[hit]);
                report(Math.min(at + step, words.length), at + step >= words.length ? 'safe' : 'running');
                await new Promise((resolve) => setTimeout(resolve));
            }
        })();
        return () => { stop = true; };
    }, [decoded, canGuess, alg, ownList]);

    const openList = async (file?: File) => {
        if (!file) return;
        const words = Array.from(new Set((await file.text()).split(/\r?\n/).filter(Boolean)));
        if (words.length) setOwnList({ name: file.name, words });
    };

    const guess: Finding | null = !decoded ? null
        : !canGuess ? null
        : search?.state === 'found' ? { level: 'bad', title: `Its secret is "${search.secret}"`, text: `Found after ${search.tried.toLocaleString('en')} guesses in ${search.ms < 1000 ? `${Math.max(1, Math.round(search.ms))} ms` : `${(search.ms / 1000).toFixed(1)} seconds`}. Anyone who guesses it can log in as any user. Replace it today with a long random value, for example from: openssl rand -base64 48` }
        : search?.state === 'safe' ? { level: 'good', title: 'Its secret isn\'t on the list', text: `None of ${search.total.toLocaleString('en')} ${ownList ? `words from ${ownList.name}` : 'common secrets'} fits. That doesn't prove it is strong: real attackers try billions. Use at least 32 random bytes.` }
        : null;
    const all = guess ? [guess, ...findings] : findings;
    const bad = all.filter((item) => item.level === 'bad').length;

    return (
        <div>
            <div className="wup-bench">
                <div className="flex min-w-0 flex-col">
                    <InputPane label="Token from your own app" value={token} onChange={setToken} example={example} placeholder="Paste a JWT" />
                    <div className="border-t border-line px-5 py-3 text-[0.9375rem]">
                        <button type="button" onClick={() => picker.current?.click()} className="btn-secondary !px-3.5 !py-1.5">Use my own word list</button>
                        <input ref={picker} type="file" accept=".txt,.lst,.csv" hidden onChange={(event) => { openList(event.target.files?.[0]); event.target.value = ''; }} />
                        {ownList && <button type="button" onClick={() => setOwnList(null)} className="btn-small ml-2">{ownList.words.length.toLocaleString('en')} words from {ownList.name}. Remove</button>}
                    </div>
                </div>
                <div className="p-5" aria-live="polite">
                    {typeof jwt === 'string' ? <Problem>{jwt}</Problem> : !decoded ? <p className="text-[0.9375rem] leading-6 text-muted">The result appears here. Only test tokens from an app you own or are allowed to test.</p> : (
                        <>
                            {search?.state === 'running' && (
                                <div className="mb-4">
                                    <p className="font-display text-xl font-bold">Trying secrets: {search.tried.toLocaleString('en')} of {search.total.toLocaleString('en')}</p>
                                    <div className="mt-2 h-3 overflow-hidden rounded-sm bg-line"><div className="h-full bg-rule" style={{ width: `${(search.tried / search.total) * 100}%` }} /></div>
                                </div>
                            )}
                            {search?.state !== 'running' && <p className="mb-4 font-display text-2xl font-extrabold leading-tight">{bad ? `${bad} serious ${bad === 1 ? 'problem' : 'problems'}` : 'No serious problems found'}</p>}
                            <ul className="space-y-4">
                                {all.map(({ level, title, text }) => {
                                    const Icon = ICONS[level];
                                    return (
                                        <li key={title} className="flex gap-3">
                                            <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${COLOURS[level]}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
                                            <div className="min-w-0"><h2 className="break-words font-bold">{title}</h2><p className="break-words text-[0.9375rem] leading-6 text-muted">{text}</p></div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
