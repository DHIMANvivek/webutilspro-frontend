'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { CURL_TARGETS, parseCurl, type CurlRequest } from '@/lib/curl';
import { formatBytes } from '@/lib/browser';
import { formatJson } from '@/lib/json-format';
import { checkAddress, isForbidden, send, whyRefused, type Answer, type Refusal } from '@/lib/request';
import { Choice, CopyButton, SaveButton, SelectField, TextField } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';

type Tab = 'headers' | 'body' | 'user' | 'code';
type SignIn = 'none' | 'bearer' | 'basic' | 'key';
interface Row { id: number; name: string; value: string }
interface Sent { id: number; request: CurlRequest; status: number | null }

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];
const SAMPLES: [string, string][] = [
    ['Read a list', "curl https://jsonplaceholder.typicode.com/users"],
    ['Send JSON', `curl -X POST https://jsonplaceholder.typicode.com/posts -H "Content-Type: application/json" -d '{"title": "Hello", "body": "Sent from my browser", "userId": 1}'`],
    ['Refused by CORS', 'curl https://www.wikipedia.org/'],
];
let count = 0;
const row = (name = '', value = ''): Row => ({ id: ++count, name, value });

export default function ApiPlayground() {
    const [method, setMethod] = useState('GET');
    const [url, setUrl] = useState('https://jsonplaceholder.typicode.com/users/1');
    const [headers, setHeaders] = useState<Row[]>(() => [row('Accept', 'application/json')]);
    const [body, setBody] = useState('');
    const [signIn, setSignIn] = useState<SignIn>('none');
    const [secret, setSecret] = useState({ token: '', name: '', password: '', header: 'X-API-Key', key: '' });
    const [tab, setTab] = useState<Tab>('headers');
    const [target, setTarget] = useState(CURL_TARGETS[0].id as string);
    const [answer, setAnswer] = useState<Answer | null>(null);
    const [refusal, setRefusal] = useState<Refusal | null>(null);
    const [problem, setProblem] = useState('');
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState<Sent[]>([]);
    const stop = useRef<AbortController>();

    useEffect(() => () => stop.current?.abort(), []);
    useEffect(() => () => { if (answer?.picture) URL.revokeObjectURL(answer.picture); }, [answer]);

    const hasBody = !['GET', 'HEAD'].includes(method);
    const build = (): CurlRequest => {
        const all = headers.filter(({ name }) => name.trim()).map(({ name, value }) => [name.trim(), value] as [string, string]);
        if (signIn === 'bearer' && secret.token) all.push(['Authorization', `Bearer ${secret.token.trim()}`]);
        if (signIn === 'key' && secret.header && secret.key) all.push([secret.header.trim(), secret.key.trim()]);
        if (hasBody && body && !all.some(([name]) => /^content-type$/i.test(name))) all.push(['Content-Type', /^\s*[[{]/.test(body) ? 'application/json' : 'text/plain']);
        return { method, url: url.trim(), headers: all, data: hasBody && body ? body : undefined, user: signIn === 'basic' && secret.name ? [secret.name, secret.password] : undefined, insecure: false, notes: [] };
    };

    const show = (request: CurlRequest) => {
        setMethod(METHODS.includes(request.method) ? request.method : 'GET');
        setUrl(request.url);
        const bearer = request.headers.find(([name, value]) => /^authorization$/i.test(name) && /^bearer /i.test(value));
        setHeaders([...request.headers.filter((header) => header !== bearer).map(([name, value]) => row(name, value)), ...(request.headers.length ? [] : [row()])]);
        let text = request.data ?? '';
        try { JSON.parse(text); text = formatJson(text, '  '); } catch { /* not JSON */ }
        setBody(text);
        setSignIn(bearer ? 'bearer' : request.user ? 'basic' : 'none');
        setSecret((old) => ({ ...old, token: bearer ? bearer[1].slice(7) : '', name: request.user?.[0] ?? '', password: request.user?.[1] ?? '' }));
        setTab(request.data ? 'body' : 'headers');
    };
    const readCommand = (command: string) => {
        try {
            const request = parseCurl(command);
            show(request);
            setNote(request.form || request.file ? 'The address and headers were taken over. Files and form uploads can’t be sent from here.' : 'The curl command was taken over.');
            setProblem('');
        } catch (error) {
            setProblem(error instanceof Error ? error.message : 'This curl command could not be read.');
        }
    };

    const go = async () => {
        const request = build();
        setAnswer(null);
        setRefusal(null);
        setProblem('');
        setNote('');
        try { checkAddress(request.url); } catch (error) { return setProblem((error as Error).message); }
        stop.current?.abort();
        const control = new AbortController();
        stop.current = control;
        setBusy(true);
        let status: number | null = null;
        try {
            const result = await send(request, control.signal);
            status = result.status;
            setAnswer(result);
        } catch (error) {
            if (control.signal.aborted) return setBusy(false);
            if (error instanceof TypeError && /header|method|bytestring/i.test(error.message)) setProblem(`The browser can’t send this request: ${error.message}`);
            else setRefusal(await whyRefused(request, { origin: location.origin, secure: location.protocol === 'https:' }));
        }
        setBusy(false);
        setSent((all) => [{ id: ++count, request, status }, ...all].slice(0, 12));
    };

    const change = (id: number, part: Partial<Row>) => setHeaders((all) => all.map((item) => (item.id === id ? { ...item, ...part } : item)));
    const dropped = headers.filter(({ name }) => name.trim() && isForbidden(name));
    let bodyProblem = '';
    if (hasBody && /^\s*[[{]/.test(body)) try { JSON.parse(body); } catch (error) { bodyProblem = `This is not valid JSON yet: ${(error as Error).message}`; }
    const writer = CURL_TARGETS.find(({ id }) => id === target)!;
    let code = '';
    if (tab === 'code') try { code = writer.write(build()); } catch { /* no address yet */ }

    return (
        <div>
            <form onSubmit={(event) => { event.preventDefault(); go(); }} className="flex flex-col gap-3 sm:flex-row">
                <label className="sr-only" htmlFor="api-method">Method</label>
                <select id="api-method" value={method} onChange={(event) => { setMethod(event.target.value); if (!['GET', 'HEAD'].includes(event.target.value)) setTab('body'); else if (tab === 'body') setTab('headers'); }} className="input-field h-14 font-mono font-bold sm:w-36">{METHODS.map((name) => <option key={name}>{name}</option>)}</select>
                <label className="sr-only" htmlFor="api-address">Address</label>
                <input id="api-address" data-paste="" value={url} onChange={(event) => (/^\s*curl\s/i.test(event.target.value) ? readCommand(event.target.value) : setUrl(event.target.value))} inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="https://api.example.com/users, or paste a curl command" className="input-field h-14 flex-1 font-mono" />
                {busy ? <button type="button" onClick={() => { stop.current?.abort(); setBusy(false); }} className="btn-secondary h-14 px-8 text-lg">Stop</button> : <button type="submit" disabled={!url.trim()} className="btn-rule h-14 px-8 text-lg">Send</button>}
            </form>
            <div className="mb-4 mt-2 flex flex-wrap items-center gap-x-3 text-[0.9375rem] text-mat-text">
                Try
                {SAMPLES.map(([name, command]) => <button key={name} type="button" onClick={() => { readCommand(command); setNote(''); setAnswer(null); setRefusal(null); }} className="min-h-11 text-white underline decoration-mat-text underline-offset-4 hover:decoration-rule">{name}</button>)}
                <span aria-live="polite" className="ml-auto text-white">{note}</span>
            </div>

            <div className="wup-bench">
                <div className="wup-pane p-4 md:p-5">
                    <Choice label="Part of the request" onSheet value={tab} onChange={setTab} options={[['headers', 'Headers'], ['body', 'Body'], ['user', 'Sign-in'], ['code', 'As code']]} />
                    <div className="mt-4 min-h-[18rem]">
                        {tab === 'headers' && (
                            <div className="space-y-2">
                                {headers.map(({ id, name, value }) => (
                                    <div key={id} className="grid grid-cols-[2fr_3fr_auto] gap-2">
                                        <input value={name} onChange={(event) => change(id, { name: event.target.value })} aria-label="Header name" placeholder="Name" spellCheck={false} autoCapitalize="off" list="api-headers" className="input-field font-mono text-sm" />
                                        <input value={value} onChange={(event) => change(id, { value: event.target.value })} aria-label={`Value of ${name || 'the header'}`} placeholder="Value" spellCheck={false} autoCapitalize="off" className="input-field font-mono text-sm" />
                                        <button type="button" onClick={() => setHeaders((all) => all.filter((item) => item.id !== id))} aria-label={`Remove ${name || 'this header'}`} className="btn-small"><X className="h-4 w-4" aria-hidden="true" /></button>
                                    </div>
                                ))}
                                <datalist id="api-headers">{['Accept', 'Accept-Language', 'Authorization', 'Content-Type', 'If-None-Match', 'X-API-Key', 'X-Requested-With'].map((name) => <option key={name} value={name} />)}</datalist>
                                <button type="button" onClick={() => setHeaders((all) => [...all, row()])} className="btn-small"><Plus className="h-4 w-4" aria-hidden="true" /> Add header</button>
                                {dropped.length > 0 && <p className="rounded-md bg-rule-soft px-3 py-2 text-sm leading-6">Browsers don&apos;t let a page set {dropped.map(({ name }) => name).join(' or ')}. It is left out here, but stays in the code under &quot;As code&quot;.</p>}
                            </div>
                        )}
                        {tab === 'body' && (hasBody ? (
                            <div>
                                <textarea value={body} onChange={(event) => setBody(event.target.value)} aria-label="Body" spellCheck={false} autoCapitalize="off" placeholder={'{\n  "name": "value"\n}'} className="textarea-field min-h-[16rem] font-mono text-[0.9375rem] leading-6" />
                                {bodyProblem && <p className="mt-2 text-sm leading-6 text-[#7a1f16]">{bodyProblem}</p>}
                            </div>
                        ) : <p className="text-[0.9375rem] leading-6 text-muted">{method} requests have no body. Pick POST, PUT, PATCH or DELETE to send one.</p>)}
                        {tab === 'user' && (
                            <div className="space-y-4">
                                <SelectField label="How the API knows you" onSheet value={signIn} onChange={(value) => setSignIn(value as SignIn)} options={[['none', 'No sign-in'], ['bearer', 'Bearer token'], ['basic', 'Name and password (Basic)'], ['key', 'API key in a header']]} />
                                {signIn === 'bearer' && <TextField label="Token" onSheet mono value={secret.token} onChange={(token) => setSecret({ ...secret, token })} />}
                                {signIn === 'basic' && <><TextField label="Name" onSheet mono value={secret.name} onChange={(name) => setSecret({ ...secret, name })} /><TextField label="Password" onSheet mono value={secret.password} onChange={(password) => setSecret({ ...secret, password })} /></>}
                                {signIn === 'key' && <><TextField label="Header" onSheet mono value={secret.header} onChange={(header) => setSecret({ ...secret, header })} /><TextField label="Key" onSheet mono value={secret.key} onChange={(key) => setSecret({ ...secret, key })} /></>}
                                {signIn !== 'none' && <p className="text-sm leading-6 text-muted">It goes from your browser to the API and nowhere else, and is forgotten when you close this page.</p>}
                            </div>
                        )}
                        {tab === 'code' && (
                            <div>
                                <div className="flex flex-wrap items-end justify-between gap-3">
                                    <SelectField label="Language" onSheet value={target} onChange={setTarget} options={CURL_TARGETS.map(({ id, label }) => [id, label] as const)} className="w-44" />
                                    <CopyButton text={code} />
                                </div>
                                <pre className="mt-3 max-h-[24rem] overflow-auto rounded-md bg-rule-soft p-4 font-mono text-sm leading-6" tabIndex={0}>{code || 'Enter an address first.'}</pre>
                            </div>
                        )}
                    </div>
                </div>

                <div className={`wup-pane transition-colors ${answer ? 'bg-rule-soft' : ''}`} aria-live="polite" aria-busy={busy}>
                    {problem && <div className="pt-5"><Problem>{problem}</Problem></div>}
                    {refusal && <Refused {...refusal} />}
                    {answer && <Response answer={answer} />}
                    {!problem && !refusal && !answer && <><h2 className="px-5 pb-1 pt-4 font-display text-[1.0625rem] font-bold">Answer</h2><p className="px-5 pb-6 text-[0.9375rem] leading-6 text-muted">{busy ? 'Waiting for the server…' : 'Press Send. The status, the time it took, the headers and the body appear here.'}</p></>}
                </div>
            </div>

            {sent.length > 0 && (
                <div className="wup-sheet mt-4 p-5">
                    <h2 className="font-display text-[1.0625rem] font-bold">Sent on this visit</h2>
                    <ul className="mt-1 divide-y divide-line">
                        {sent.map(({ id, request, status }) => (
                            <li key={id}>
                                <button type="button" onClick={() => show(request)} className="flex min-h-11 w-full items-center gap-3 text-left font-mono text-sm hover:bg-accent-soft">
                                    <span className={`w-16 shrink-0 font-bold ${status === null || status >= 400 ? 'text-[#b42318]' : 'text-accent-strong'}`}>{status ?? 'refused'}</span>
                                    <span className="w-16 shrink-0">{request.method}</span>
                                    <span className="truncate">{request.url}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

function Response({ answer }: { answer: Answer }) {
    const [part, setPart] = useState<'body' | 'headers'>('body');
    let text = answer.text ?? '';
    if (/json/i.test(answer.type) || /^\s*[[{]/.test(text)) try { JSON.parse(text); text = formatJson(text, '  '); } catch { /* shown as it came */ }
    const long = text.length > 300_000;

    return (
        <>
            <dl className="flex flex-wrap items-end gap-x-6 gap-y-2 px-5 pt-4">
                <div><dt className="sr-only">Status</dt><dd className={`font-display text-3xl font-extrabold ${answer.status >= 400 ? 'text-[#b42318]' : ''}`}>{answer.status} <span className="text-lg">{answer.statusText}</span></dd></div>
                <div className="pb-1"><dt className="sr-only">Time</dt><dd className="tabular-nums">{Math.round(answer.time)} ms</dd></div>
                <div className="pb-1"><dt className="sr-only">Size</dt><dd className="tabular-nums">{formatBytes(answer.size)}</dd></div>
            </dl>
            {answer.redirected && <p className="break-all px-5 pt-1 text-sm text-[#5b5335]">Redirected to {answer.redirected}</p>}
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-3">
                <Choice label="Part of the answer" onSheet value={part} onChange={setPart} options={[['body', 'Body'], ['headers', `Headers (${answer.headers.length})`]]} />
                {part === 'body' && text && <div className="flex"><CopyButton text={text} /><SaveButton text={text} fileName={/json/i.test(answer.type) ? 'response.json' : 'response.txt'} /></div>}
            </div>
            {part === 'body' ? (
                answer.picture ? <img src={answer.picture} alt="The picture the server sent" className="m-5 max-h-[28rem] self-start object-contain" />
                    : text ? <pre className="wup-field mt-2 whitespace-pre-wrap break-words" tabIndex={0}>{long ? `${text.slice(0, 300_000)}\n\n… The rest is left out here. Copy and Download have all of it.` : text}</pre>
                    : <p className="p-5 text-[0.9375rem] text-[#5b5335]">{answer.size ? `This is a file (${answer.type || 'unknown type'}), not text.` : 'The body is empty.'}</p>
            ) : (
                <div className="px-5 pb-5">
                    <dl className="mt-2 divide-y divide-ink/10 font-mono text-sm leading-6">
                        {answer.headers.map(([name, value]) => <div key={name} className="grid gap-x-3 py-1.5 sm:grid-cols-[11rem_1fr]"><dt className="font-bold">{name}</dt><dd className="min-w-0 break-words">{value}</dd></div>)}
                    </dl>
                    <p className="mt-3 text-sm leading-6 text-[#5b5335]">Scripts only see the headers a server chooses to share with other websites. Your browser&apos;s network panel shows all of them.</p>
                </div>
            )}
        </>
    );
}

function Refused({ title, reason, headers }: Refusal) {
    const text = headers?.map(([name, value]) => `${name}: ${value}`).join('\n');
    return (
        <div className="p-5">
            <h2 className="font-display text-xl font-bold leading-snug text-[#7a1f16]">{title}</h2>
            <p className="mt-3 text-[0.9375rem] leading-7">{reason}</p>
            {text && (
                <div className="mt-3 rounded-md bg-canvas p-4">
                    <pre className="overflow-x-auto font-mono text-sm leading-6">{text}</pre>
                    <CopyButton text={text} className="btn-small -ml-2.5 mt-1" />
                </div>
            )}
            {text && <p className="mt-3 text-[0.9375rem] leading-7">If the API belongs to someone else, open &quot;As code&quot; and run the request on your own computer or server.</p>}
        </div>
    );
}
