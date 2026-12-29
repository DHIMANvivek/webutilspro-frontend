'use client';

import { useEffect, useMemo, useState } from 'react';
import { CLAIMS, decodeJwt, describeSeconds, exampleJwt, verifyJwt, type Jwt } from '@/lib/jwt';
import { CopyButton } from '@/components/bench/controls';
import { InputPane, Problem } from '@/components/bench/panes';
import HashGenerator from './HashGenerator';

const TIMES = new Set(['exp', 'nbf', 'iat', 'auth_time']);

function read(token: string): Jwt | string {
    try { return decodeJwt(token); } catch (error) { return (error as Error).message; }
}

const readableDate = (seconds: number) => {
    const date = new Date(seconds * 1000);
    return Number.isNaN(date.getTime()) ? 'not a real date' : new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'medium' }).format(date);
};

export default function JwtHashTool() {
    const [token, setToken] = useState('');
    const [example, setExample] = useState('');
    const [now, setNow] = useState(0);
    const jwt = useMemo(() => (token.trim() ? read(token) : null), [token]);

    useEffect(() => {
        exampleJwt({ iss: 'https://login.example.com', sub: 'user_8421', name: 'Asha Rao', role: 'editor', exp: Math.floor(Date.now() / 1000) + 3600 }, 'secret').then(setExample);
        setNow(Date.now() / 1000);
        const timer = setInterval(() => setNow(Date.now() / 1000), 1000);
        return () => clearInterval(timer);
    }, []);

    const decoded = typeof jwt === 'object' ? jwt : null;
    const exp = Number(decoded?.payload.exp);
    const nbf = Number(decoded?.payload.nbf);
    const status = !decoded ? '' : decoded.payload.exp === undefined ? 'It never expires'
        : Number.isNaN(exp) ? 'The expiry date isn\'t a number'
        : exp < now ? `Expired ${describeSeconds(now - exp)} ago`
        : nbf > now ? `Not valid for another ${describeSeconds(nbf - now)}`
        : `Expires in ${describeSeconds(exp - now)}`;

    return (
        <div>
            <div className="wup-bench">
                <InputPane label="Token" value={token} onChange={setToken} example={example} placeholder="Paste a JWT. It has three parts with dots between them." />
                <div className={`p-5 ${decoded ? 'bg-rule-soft' : ''}`} aria-live="polite">
                    {typeof jwt === 'string' ? <Problem>{jwt}</Problem> : decoded ? (
                        <>
                            <p className="font-display text-2xl font-extrabold leading-tight">{status}</p>
                            {decoded.payload.exp !== undefined && !Number.isNaN(exp) && <p className="mt-1 text-[0.9375rem] text-[#5b5335]">{readableDate(exp)}, your time</p>}
                            <table className="mt-4 w-full text-left text-[0.9375rem]">
                                <tbody>
                                    {Object.entries(decoded.payload).map(([name, value]) => (
                                        <tr key={name} className="border-t border-ink/10 align-top">
                                            <th scope="row" className="w-px whitespace-nowrap py-2 pr-4 font-mono font-bold">{name}</th>
                                            <td className="min-w-0 py-2">
                                                <span className="break-all font-mono">{typeof value === 'string' ? value : JSON.stringify(value)}</span>
                                                {(CLAIMS[name] || TIMES.has(name)) && <span className="block text-sm text-[#5b5335]">{CLAIMS[name]}{TIMES.has(name) && typeof value === 'number' ? ` ${readableDate(value)}` : ''}</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </>
                    ) : <p className="text-[0.9375rem] leading-6 text-muted">The claims inside the token appear here.</p>}
                </div>
            </div>
            {decoded && (
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <JsonSheet title="Header" value={decoded.header} />
                    <JsonSheet title="Payload" value={decoded.payload} />
                </div>
            )}
            {decoded && <SignatureCheck jwt={decoded} />}
            <h2 className="mb-3 mt-10 font-display text-xl font-bold">Hash some text</h2>
            <HashGenerator compact />
        </div>
    );
}

function JsonSheet({ title, value }: { title: string; value: Record<string, unknown> }) {
    const text = JSON.stringify(value, null, 2);
    return (
        <div className="wup-sheet p-5 pt-3">
            <div className="flex items-center justify-between"><h2 className="font-display text-[1.0625rem] font-bold">{title}</h2><CopyButton text={text} /></div>
            <pre className="overflow-x-auto font-mono text-sm leading-6" tabIndex={0}>{text}</pre>
        </div>
    );
}

function SignatureCheck({ jwt }: { jwt: Jwt }) {
    const [key, setKey] = useState('');
    const [result, setResult] = useState<{ ok?: boolean; problem?: string } | null>(null);
    const alg = String(jwt.header.alg);
    const isShared = alg.startsWith('HS');

    useEffect(() => {
        if (!key) return setResult(null);
        let stale = false;
        verifyJwt(jwt, key).then((ok) => !stale && setResult({ ok }), (error: Error) => !stale && setResult({ problem: error.message }));
        return () => { stale = true; };
    }, [jwt, key]);

    if (/^none$/i.test(alg) || !jwt.signature) {
        return <p className="wup-sheet mt-4 p-5"><strong>This token isn&apos;t signed.</strong> Anyone can change it, so a server must never accept it.</p>;
    }
    return (
        <div className="wup-sheet mt-4 p-5">
            <label htmlFor="jwt-key" className="font-display text-[1.0625rem] font-bold">Check the signature</label>
            <p className="mt-1 text-[0.9375rem] leading-6 text-muted">{isShared ? `This token uses ${alg}, so you need the shared secret.` : `This token uses ${alg}, so you need the public key, in PEM or JWK form.`} It stays in this tab.</p>
            <textarea id="jwt-key" value={key} onChange={(event) => setKey(event.target.value)} rows={isShared ? 1 : 5} spellCheck={false} autoCapitalize="off" className="textarea-field mt-3 !min-h-12 font-mono text-sm" placeholder={isShared ? 'The secret' : '-----BEGIN PUBLIC KEY-----'} />
            <p className="mt-2 min-h-6 text-[0.9375rem] font-bold" aria-live="polite">
                {result?.ok && <span className="wup-mark">The signature is right. Nobody changed this token.</span>}
                {result?.ok === false && <span className="text-[#7a1f16]">{isShared ? 'The signature doesn\'t fit. Either the secret is wrong or the token was changed.' : 'The signature doesn\'t fit. Either the key is wrong or the token was changed.'}</span>}
                {result?.problem && <span className="font-normal text-[#7a1f16]">{result.problem}</span>}
            </p>
        </div>
    );
}
