'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { clientEntry, McpClient, McpError, plain, readValue, type Field, type LogEntry, type Server, type Tool } from '@/lib/mcp';
import { Choice, CopyButton, TextField } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';

const SAMPLES = [['DeepWiki', 'https://mcp.deepwiki.com/mcp'], ['Microsoft Learn', 'https://learn.microsoft.com/api/mcp'], ['Hugging Face', 'https://huggingface.co/mcp']] as const;
type Part = 'tools' | 'resources' | 'prompts' | 'log';

export default function McpTester() {
    const [url, setUrl] = useState('');
    const [token, setToken] = useState('');
    const [server, setServer] = useState<Server | null>(null);
    const [log, setLog] = useState<LogEntry[]>([]);
    const [part, setPart] = useState<Part>('tools');
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState('');
    const client = useRef<McpClient>();

    useEffect(() => () => client.current?.close(), []);

    const connect = async (address: string) => {
        const target = /^https?:\/\//i.test(address.trim()) ? address.trim() : `https://${address.trim()}`;
        setUrl(target);
        setServer(null);
        setProblem('');
        setLog([]);
        setBusy(true);
        client.current?.close();
        const next = new McpClient(target, token.trim(), (entry) => { if (client.current === next) setLog((all) => [entry, ...all].slice(0, 60)); });
        client.current = next;
        try {
            const found = await next.connect();
            if (client.current !== next) return;
            setServer(found);
            setPart(found.tools.length ? 'tools' : found.resources.length ? 'resources' : found.prompts.length ? 'prompts' : 'log');
        } catch (error) {
            if (client.current === next) setProblem(error instanceof McpError ? error.message : 'This server could not be read.');
        }
        if (client.current === next) setBusy(false);
    };

    return (
        <div>
            <form onSubmit={(event) => { event.preventDefault(); if (url.trim()) connect(url); }}>
                <div className="flex flex-col gap-3 sm:flex-row">
                    <label className="sr-only" htmlFor="mcp-address">Server address</label>
                    <input id="mcp-address" data-paste="" value={url} onChange={(event) => setUrl(event.target.value)} inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="https://example.com/mcp" className="input-field h-14 flex-1 font-mono text-lg" />
                    <button type="submit" disabled={busy || !url.trim()} className="btn-rule h-14 px-8 text-lg">{busy ? 'Connecting…' : 'Connect'}</button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 text-[0.9375rem] text-mat-text">
                    Try
                    {SAMPLES.map(([name, address]) => <button key={name} type="button" disabled={busy} onClick={() => connect(address)} className="min-h-11 px-1.5 text-white underline decoration-mat-text underline-offset-4 hover:decoration-rule">{name}</button>)}
                </div>
                <details className="mt-1 text-white">
                    <summary className="min-h-11 cursor-pointer py-2.5 text-[0.9375rem] font-bold">The server needs a token</summary>
                    <div className="max-w-xl pb-2">
                        <TextField label="Token, sent as Authorization: Bearer …" mono value={token} onChange={setToken} />
                        <p className="mt-1.5 text-sm leading-6 text-mat-text">MCP servers don&apos;t answer browsers directly, so messages and token pass through our server to yours. Neither is stored. Use a test token if you can.</p>
                    </div>
                </details>
            </form>

            <div aria-live="polite" aria-busy={busy}>{problem && <div className="wup-sheet mt-4 pt-5"><Problem>{problem}</Problem></div>}</div>

            {(server || log.length > 0) && (
                <div className="mt-4 space-y-4">
                    {server && (
                        <div className="wup-sheet p-5">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h2 className="font-display text-2xl font-extrabold leading-tight">{server.name}</h2>
                                    <p className="mt-1 text-[0.9375rem] text-muted">{[server.version && `version ${server.version}`, server.protocol && `protocol ${server.protocol}`, `answered in ${Math.round(log.at(-1)?.time ?? 0)} ms`].filter(Boolean).join(', ')}</p>
                                </div>
                                <CopyButton text={clientEntry(server.name, url, token)} label="Copy client settings" className="btn-secondary" />
                            </div>
                            {server.instructions && <p className="mt-3 max-h-40 overflow-y-auto whitespace-pre-wrap border-l-4 border-rule pl-3.5 text-[0.9375rem] leading-6">{server.instructions}</p>}
                        </div>
                    )}
                    {server && <Choice label="Part of the server" value={part} onChange={setPart} options={[['tools', `Tools (${server?.tools.length ?? 0})`], ['resources', `Resources (${server?.resources.length ?? 0})`], ['prompts', `Prompts (${server?.prompts.length ?? 0})`], ['log', 'Messages']]} />}
                    {part === 'tools' && server && (server.tools.length ? <Tools tools={server.tools} onRun={(name, args) => client.current!.call(name, args)} /> : <Empty>This server offers no tools.</Empty>)}
                    {part === 'resources' && server && (server.resources.length ? <Items items={server.resources.map(({ uri, name, description, mimeType }) => ({ key: uri, title: name ?? uri, note: [uri, mimeType, description].filter(Boolean).join(' · '), fields: [] }))} action="Read" onRun={(uri) => client.current!.read(uri)} /> : <Empty>This server offers no resources.</Empty>)}
                    {part === 'prompts' && server && (server.prompts.length ? <Items items={server.prompts.map((prompt) => ({ key: prompt.name, title: prompt.name, note: prompt.description ?? '', fields: prompt.arguments ?? [] }))} action="Get prompt" onRun={(name, args) => client.current!.prompt(name, args)} /> : <Empty>This server offers no prompts.</Empty>)}
                    {(part === 'log' || !server) && <Log entries={log} />}
                </div>
            )}
        </div>
    );
}

const Empty = ({ children }: { children: React.ReactNode }) => <div className="wup-sheet p-5 text-[0.9375rem] text-muted">{children}</div>;

function Tools({ tools, onRun }: { tools: Tool[]; onRun: (name: string, args: Record<string, unknown>) => Promise<Record<string, unknown>> }) {
    const [picked, setPicked] = useState(tools[0].name);
    const tool = tools.find(({ name }) => name === picked) ?? tools[0];
    return (
        <div className="wup-bench md:!grid-cols-[17rem_1fr]">
            <ul className="max-h-[16rem] overflow-y-auto p-2 md:max-h-[44rem]">
                {tools.map(({ name, title, annotations }) => (
                    <li key={name}><button type="button" onClick={() => setPicked(name)} aria-current={name === tool.name ? 'true' : undefined} className={`w-full rounded-md px-3 py-2 text-left ${name === tool.name ? 'bg-mat text-white' : 'hover:bg-accent-soft'}`}><span className="block break-words font-mono text-[0.9375rem] font-bold">{name}</span>{(title ?? annotations?.title) && <span className="block text-sm">{title ?? annotations?.title}</span>}</button></li>
                ))}
            </ul>
            <ToolForm key={tool.name} tool={tool} onRun={onRun} />
        </div>
    );
}

function ToolForm({ tool, onRun }: { tool: Tool; onRun: (name: string, args: Record<string, unknown>) => Promise<Record<string, unknown>> }) {
    const fields = useMemo(() => Object.entries(tool.inputSchema?.properties ?? {}), [tool]);
    const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map(([name, field]) => [name, field.default === undefined || field.default === null ? '' : typeof field.default === 'string' ? field.default : JSON.stringify(field.default)])));
    const [problem, setProblem] = useState('');
    const [result, setResult] = useState<Record<string, unknown> | null>(null);
    const [busy, setBusy] = useState(false);
    const required = tool.inputSchema?.required ?? [];

    const run = async () => {
        setProblem('');
        setResult(null);
        const args: Record<string, unknown> = {};
        for (const [name, field] of fields) {
            if (!values[name]) { if (required.includes(name)) return setProblem(`Fill in ${name}. This tool needs it.`); continue; }
            try { args[name] = readValue(field, values[name]); } catch (error) { return setProblem(`${name} ${(error as Error).message}.`); }
        }
        setBusy(true);
        try { setResult(await onRun(tool.name, args)); } catch (error) { setProblem((error as Error).message); }
        setBusy(false);
    };

    return (
        <div className="min-w-0 p-5">
            <h2 className="break-words font-mono text-lg font-bold">{tool.name}</h2>
            {tool.description && <p className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap text-[0.9375rem] leading-6 text-muted">{tool.description}</p>}
            {tool.annotations?.destructiveHint && !tool.annotations.readOnlyHint && <p className="mt-2 rounded-md bg-rule-soft px-3 py-2 text-[0.9375rem]">The server marks this tool as one that can change or delete things.</p>}
            <form onSubmit={(event) => { event.preventDefault(); run(); }} className="mt-4 space-y-4">
                {fields.map(([name, field]) => <Input key={name} name={name} field={field} required={required.includes(name)} value={values[name]} onChange={(value) => setValues((all) => ({ ...all, [name]: value }))} />)}
                {!fields.length && <p className="text-[0.9375rem] text-muted">This tool takes no input.</p>}
                <button type="submit" disabled={busy} className="btn-rule">{busy ? 'Running…' : 'Run tool'}</button>
            </form>
            <div aria-live="polite">
                {problem && <div className="-mx-5 mt-4"><Problem>{problem}</Problem></div>}
                {result && <Outcome result={result} />}
            </div>
        </div>
    );
}

function Input({ name, field: raw, required, value, onChange }: { name: string; field: Field; required: boolean; value: string; onChange: (value: string) => void }) {
    const { field, type } = plain(raw);
    const id = `mcp-${name}`;
    const kinds: Record<string, string> = { string: 'text', integer: 'whole number', number: 'number', array: 'list, one per line or as JSON', object: 'JSON', any: 'text or JSON', boolean: 'yes or no', enum: 'pick one' };
    return (
        <div>
            <label htmlFor={id} className="field-label font-mono">{name} <span className="font-sans font-normal text-muted">{kinds[type] ?? type}{required ? ', required' : ''}</span></label>
            {type === 'enum' || type === 'boolean' ? (
                <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="input-field max-w-sm"><option value="">{required ? 'Pick one' : 'Leave out'}</option>{(type === 'boolean' ? ['true', 'false'] : (field.enum ?? []).map(String)).map((option) => <option key={option}>{option}</option>)}</select>
            ) : type === 'array' || type === 'object' ? <textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} spellCheck={false} className="textarea-field !min-h-24 font-mono text-sm" />
                : <input id={id} value={value} onChange={(event) => onChange(event.target.value)} inputMode={type === 'integer' || type === 'number' ? 'decimal' : undefined} spellCheck={false} className="input-field font-mono" />}
            {field.description && <p className="mt-1 text-sm leading-6 text-muted">{field.description}</p>}
        </div>
    );
}

interface Content { type?: string; text?: string; data?: string; mimeType?: string; resource?: { uri?: string; text?: string }; uri?: string; name?: string; content?: Content }

/** What a tool, a resource or a prompt gave back. */
function Outcome({ result }: { result: Record<string, unknown> }) {
    const [raw, setRaw] = useState(false);
    const json = JSON.stringify(result, null, 2);
    const parts = [...((result.content ?? []) as Content[]), ...((result.contents ?? []) as Content[]), ...((result.messages ?? []) as Content[]).map(({ content }) => content ?? {})];
    return (
        <div className={`mt-5 rounded-md p-4 ${result.isError ? 'bg-[#fdeceb]' : 'bg-rule-soft'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold">{result.isError ? 'The tool reports an error' : 'Answer'}</h3>
                <div className="flex"><button type="button" onClick={() => setRaw(!raw)} className="btn-small">{raw ? 'Show as text' : 'Show as JSON'}</button><CopyButton text={raw || !parts.length ? json : parts.map(({ text, resource }) => text ?? resource?.text ?? '').join('\n\n')} /></div>
            </div>
            <div className="mt-2 max-h-[34rem] space-y-3 overflow-auto">
                {raw || !parts.length ? <pre className="whitespace-pre-wrap break-words font-mono text-sm leading-6">{json}</pre> : parts.map((part, index) => (
                    part.type === 'image' && part.data ? <img key={index} src={`data:${part.mimeType};base64,${part.data}`} alt="Picture from the tool" className="max-h-96" />
                        : <pre key={index} className="whitespace-pre-wrap break-words font-mono text-sm leading-6">{part.text ?? part.resource?.text ?? part.uri ?? JSON.stringify(part, null, 2)}</pre>
                ))}
            </div>
        </div>
    );
}

function Items({ items, action, onRun }: { items: { key: string; title: string; note: string; fields: { name: string; description?: string; required?: boolean }[] }[]; action: string; onRun: (key: string, args: Record<string, string>) => Promise<Record<string, unknown>> }) {
    const [open, setOpen] = useState<string | null>(null);
    const [values, setValues] = useState<Record<string, string>>({});
    const [result, setResult] = useState<Record<string, unknown> | null>(null);
    const [problem, setProblem] = useState('');
    const run = async (key: string, fields: { name: string; required?: boolean }[]) => {
        setResult(null);
        setProblem('');
        const missing = fields.find(({ name, required }) => required && !values[`${key}/${name}`]);
        if (missing) return setProblem(`Fill in ${missing.name} first.`);
        try { setResult(await onRun(key, Object.fromEntries(fields.flatMap(({ name }) => (values[`${key}/${name}`] ? [[name, values[`${key}/${name}`]]] : []))))); } catch (error) { setProblem((error as Error).message); }
    };
    return (
        <ul className="wup-sheet divide-y divide-line">
            {items.slice(0, 200).map(({ key, title, note, fields }) => (
                <li key={key} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1"><h2 className="break-words font-mono font-bold">{title}</h2><p className="mt-1 break-words text-[0.9375rem] leading-6 text-muted">{note}</p></div>
                        <button type="button" onClick={() => { setOpen(key); if (!fields.length || open === key) run(key, fields); else { setResult(null); setProblem(''); } }} className="btn-secondary">{action}</button>
                    </div>
                    {open === key && (
                        <div className="mt-3 space-y-3" aria-live="polite">
                            {fields.map(({ name, description, required }) => <TextField key={name} label={`${name}${required ? ', required' : ''}`} hint={description} onSheet mono value={values[`${key}/${name}`] ?? ''} onChange={(value) => setValues((all) => ({ ...all, [`${key}/${name}`]: value }))} />)}
                            {problem && <div className="-mx-5"><Problem>{problem}</Problem></div>}
                            {result && <Outcome result={result} />}
                        </div>
                    )}
                </li>
            ))}
        </ul>
    );
}

function Log({ entries }: { entries: LogEntry[] }) {
    if (!entries.length) return <Empty>No messages yet.</Empty>;
    return (
        <ul className="wup-sheet divide-y divide-line">
            {entries.map(({ id, method, sent, got, time, failed }) => (
                <li key={id}>
                    <details className="group">
                        <summary className="flex min-h-12 cursor-pointer items-center gap-3 px-5 py-2 font-mono text-[0.9375rem]"><span className={`h-2.5 w-2.5 shrink-0 rounded-full ${failed ? 'bg-[#b42318]' : 'bg-[#2f9e5b]'}`}><span className="sr-only">{failed ? 'failed' : 'worked'}</span></span><span className="flex-1 break-words font-bold">{method}</span><span className="text-sm text-muted">{Math.round(time)} ms</span></summary>
                        <div className="grid gap-4 px-5 pb-5 md:grid-cols-2">
                            {([['Sent', sent], ['Received', got]] as const).map(([title, value]) => { const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2) ?? ''; return <div key={title} className="min-w-0"><div className="flex items-center justify-between"><h3 className="font-bold">{title}</h3><CopyButton text={text} /></div><pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-md bg-canvas p-3 font-mono text-sm leading-6">{text.slice(0, 60_000)}</pre></div>; })}
                        </div>
                    </details>
                </li>
            ))}
        </ul>
    );
}
