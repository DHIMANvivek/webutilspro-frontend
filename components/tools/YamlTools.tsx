'use client';

import { useMemo } from 'react';
import yaml from 'js-yaml';
import { parseJson } from '@/lib/json-repair';
import { readYaml, yamlSurprises } from '@/lib/yaml-check';
import TextBench, { type BenchMode } from '@/components/bench/TextBench';

const COMPOSE = `# docker-compose.yml
services:
  web:
    image: nginx:1.27
    restart: no
    ports:
      - 8080:80
    environment:
      VERSION: 1.10
      STORE_ID: 0042
      DEBUG: off
`;

const toYaml = (value: unknown) => yaml.dump(value, { indent: 2, lineWidth: -1, noRefs: true });

export default function YamlTools() {
    const modes = useMemo<BenchMode[]>(() => [
        { id: 'json', label: 'YAML to JSON', input: 'YAML', output: 'JSON', example: COMPOSE, fileName: 'data.json', accept: '.yml,.yaml,.txt', reverse: 'yaml', placeholder: 'port: 8080', run: (text) => JSON.stringify(readYaml(text), null, 2) },
        {
            id: 'yaml', label: 'JSON to YAML', input: 'JSON', output: 'YAML', example: '{\n  "name": "web",\n  "port": 8080,\n  "tags": ["blue", "no"],\n  "zip": "00712"\n}', fileName: 'data.yaml', accept: '.json,.txt', reverse: 'json', placeholder: '{"port": 8080}',
            run: (text) => toYaml(parseJson(text)),
        },
        {
            id: 'check', label: 'Check', input: 'YAML', output: 'Result', example: 'steps:\n  - name: Build\n    run: npm ci\n   - name: Test\n    run: npm test\n', fileName: 'result.txt', accept: '.yml,.yaml,.txt', placeholder: 'Paste a file that some program refuses',
            run: (text) => {
                const count = [readYaml(text)].flat().length;
                return `This YAML is valid.${/^---/m.test(text) && count > 1 ? ` It holds ${count} documents.` : ''}`;
            },
        },
    ], []);

    return (
        <TextBench
            modes={modes}
            wrap={false}
            guess={(text) => (/^\s*[[{]/.test(text) ? 'yaml' : 'json')}
            below={({ mode, input, output }) => {
                const surprises = mode === 'yaml' || !output ? [] : yamlSurprises(input);
                return surprises.length > 0 && (
                    <div className="wup-sheet mt-4 p-5">
                        <h2 className="font-display text-[1.0625rem] font-bold">{surprises.length === 1 ? 'One value' : `${surprises.length} values`} that may not mean what you think</h2>
                        <ul className="mt-2 divide-y divide-line">
                            {surprises.map(({ line, value, message }) => (
                                <li key={line} className="grid gap-x-5 gap-y-1 py-3 text-[0.9375rem] leading-6 sm:grid-cols-[4.5rem_9rem_1fr]">
                                    <span className="text-muted">Line {line}</span>
                                    <span className="truncate font-mono font-bold">{value}</span>
                                    <span>{message}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                );
            }}
        />
    );
}
