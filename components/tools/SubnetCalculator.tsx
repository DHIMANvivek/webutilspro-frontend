'use client';

import { useMemo, useState } from 'react';
import { contains, formatIp, kindOf, netmask, parseIp, parseSubnet, splitSubnet, subnetOf, wildcard, type Subnet } from '@/lib/subnet';
import { CopyButton, SelectField, TextField } from '@/components/bench/controls';
import { Facts, Problem } from '@/components/bench/panes';

const EXAMPLES = ['192.168.1.0/24', '10.0.0.0/22', '172.16.5.9 255.255.255.192', '2001:db8::/48'];
const SHOWN = 256;

const count = (value: bigint) => (value < BigInt(1e15) ? Number(value).toLocaleString('en') : `2^${value.toString(2).length - 1}`);

function read(input: string): Subnet | string {
    try { return parseSubnet(input); } catch (error) { return (error as Error).message; }
}

export default function SubnetCalculator() {
    const [input, setInput] = useState('10.0.0.0/22');
    const [parts, setParts] = useState('');
    const [test, setTest] = useState('');
    const subnet = useMemo(() => read(input), [input]);
    const ok = typeof subnet !== 'string' ? subnet : null;

    const choices = useMemo<[string, string][]>(() => {
        if (!ok) return [];
        const bits = ok.version === 4 ? 32 : 128;
        return Array.from({ length: Math.min(bits - ok.prefix, ok.version === 4 ? 32 : 24) }, (_, i) => {
            const prefix = ok.prefix + i + 1;
            const part = subnetOf(ok.network, prefix, ok.version);
            return [String(prefix), `/${prefix}: ${count(BigInt(1) << BigInt(i + 1))} networks with ${count(part.hosts)} ${part.hosts === BigInt(1) ? 'host' : 'hosts'}`];
        });
    }, [ok]);
    const size = choices.some(([value]) => value === parts) ? Number(parts) : 0;
    const networks = useMemo(() => (ok && size ? splitSubnet(ok, size, SHOWN) : []), [ok, size]);
    const inside = test.trim() ? parseIp(test.trim()) : null;

    return (
        <div>
            <div className="wup-bench">
                <div className="space-y-5 p-5">
                    <TextField label="IP address with /prefix or netmask" onSheet mono paste value={input} onChange={setInput} placeholder="10.0.0.0/22" className="[&_input]:h-14 [&_input]:text-lg" />
                    <div className="flex flex-wrap gap-2">
                        {EXAMPLES.map((value) => <button key={value} type="button" onClick={() => setInput(value)} className="btn-secondary !px-3 !py-1.5 font-mono !text-sm !font-medium">{value}</button>)}
                    </div>
                    {ok && (
                        <div className="border-t border-line pt-5">
                            <TextField label="Is this address inside?" onSheet mono value={test} onChange={setTest} placeholder={formatIp(ok.lastHost, ok.version)} />
                            {test.trim() && (
                                <p className="mt-2 text-[0.9375rem] font-bold" aria-live="polite">
                                    {!inside ? <span className="font-normal text-muted">Enter a whole address.</span>
                                        : contains(ok, subnetOf(inside.value, inside.version === 4 ? 32 : 128, inside.version)) ? <span className="wup-mark">Yes, it is in this network.</span>
                                        : <span className="text-[#7a1f16]">No, it is outside.</span>}
                                </p>
                            )}
                        </div>
                    )}
                </div>
                <div className={`p-5 ${ok ? 'bg-rule-soft' : ''}`} aria-live="polite">
                    {!ok ? (input.trim() ? <Problem>{subnet as string}</Problem> : <p className="text-muted">Enter an address to see its network.</p>) : (
                        <>
                            <p className="font-display text-2xl font-extrabold leading-tight">{count(ok.hosts)} usable {ok.hosts === BigInt(1) ? 'address' : 'addresses'}</p>
                            <Facts className="mt-3" rows={[
                                ['Network', `${formatIp(ok.network, ok.version)}/${ok.prefix}`],
                                ['First host', formatIp(ok.firstHost, ok.version)],
                                ['Last host', formatIp(ok.lastHost, ok.version)],
                                ...(ok.version === 4 ? [
                                    ...(ok.prefix < 31 ? [['Broadcast', formatIp(ok.last, 4)] as [string, string]] : []),
                                    ['Netmask', netmask(ok.prefix)] as [string, string],
                                    ['Wildcard mask', wildcard(ok.prefix)] as [string, string],
                                ] : []),
                                ['Kind', <span key="kind" className="font-sans">{kindOf(ok)}</span>],
                            ]} />
                        </>
                    )}
                </div>
            </div>

            {ok && choices.length > 0 && (
                <div className="wup-sheet mt-4 p-5">
                    <SelectField label="Split it into smaller networks" onSheet value={size ? parts : ''} onChange={setParts} options={[['', 'Choose a size'], ...choices]} className="max-w-md" />
                    {networks.length > 0 && (
                        <>
                            <div className="mt-4 max-h-[28rem] overflow-auto" tabIndex={0}>
                                <table className="wup-table min-w-[36rem]">
                                    <thead className="sticky top-0 bg-surface"><tr><th scope="col">Network</th><th scope="col">Hosts from</th><th scope="col">to</th>{ok.version === 4 && size < 31 && <th scope="col">Broadcast</th>}</tr></thead>
                                    <tbody className="font-mono text-sm">
                                        {networks.map((item) => (
                                            <tr key={String(item.network)}>
                                                <td className="font-bold">{formatIp(item.network, item.version)}/{item.prefix}</td>
                                                <td>{formatIp(item.firstHost, item.version)}</td>
                                                <td>{formatIp(item.lastHost, item.version)}</td>
                                                {ok.version === 4 && size < 31 && <td>{formatIp(item.last, 4)}</td>}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm text-muted">{size - ok.prefix > 8 ? `The first ${SHOWN} of ${count(BigInt(1) << BigInt(size - ok.prefix))} networks.` : `All ${networks.length} networks.`}</p>
                                <CopyButton text={networks.map((item) => `${formatIp(item.network, item.version)}/${item.prefix}`).join('\n')} label="Copy list" />
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
