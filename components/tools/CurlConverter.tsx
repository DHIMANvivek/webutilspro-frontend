'use client';

import { useMemo } from 'react';
import { CURL_TARGETS, parseCurl } from '@/lib/curl';
import TextBench, { type BenchMode } from '@/components/bench/TextBench';

const EXAMPLE = `curl -X POST https://api.example.com/v1/orders \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"product": "coffee", "quantity": 2, "gift": false}'`;

export default function CurlConverter() {
    const modes = useMemo<BenchMode[]>(() => CURL_TARGETS.map(({ id, label, fileName, write }) => ({
        id, label, fileName, input: 'curl command', output: label === 'JavaScript' ? 'JavaScript (fetch)' : label, example: EXAMPLE, placeholder: 'curl https://api.example.com/users',
        run: (text) => write(parseCurl(text)),
    })), []);

    return (
        <TextBench
            modes={modes}
            below={({ mode, input, output }) => {
                const request = output ? parseCurl(input) : null;
                const notes = request ? [...request.notes, ...(request.insecure && /^(?:fetch|axios)$/.test(mode) ? ['-k: JavaScript always checks the certificate. For a test in Node.js, start it with NODE_TLS_REJECT_UNAUTHORIZED=0.'] : [])] : [];
                return notes.length > 0 && (
                    <div className="wup-sheet mt-4 p-5">
                        <h2 className="font-display text-[1.0625rem] font-bold">Left out of the code</h2>
                        <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.9375rem] leading-6">{notes.map((note) => <li key={note}>{note}</li>)}</ul>
                    </div>
                );
            }}
        />
    );
}
