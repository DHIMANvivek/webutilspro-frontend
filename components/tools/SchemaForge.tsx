'use client';

import { useMemo, useState } from 'react';
import { readShapes } from '@/lib/shape';
import { toFaker, toHook, toMongoose, toPrisma, toTypeScript, toZod } from '@/lib/shape-code';
import { parseJson } from '@/lib/json-repair';
import { Choice, TextField } from '@/components/bench/controls';
import TextBench, { type BenchMode } from '@/components/bench/TextBench';

const EXAMPLE = `[
  {
    "id": 1042,
    "customer": { "name": "Asha Rao", "email": "asha@example.com" },
    "items": [
      { "sku": "TEA-250", "quantity": 2, "price": 4.5 },
      { "sku": "MUG-01", "quantity": 1, "price": 12, "gift": true }
    ],
    "coupon": null,
    "createdAt": "2026-12-28T10:22:33Z"
  },
  {
    "id": 1043,
    "customer": { "name": "Ben Okoye", "email": "ben@example.com" },
    "items": [],
    "coupon": "WELCOME5",
    "createdAt": "2026-12-29T08:01:00Z"
  }
]`;

const OUTPUTS = [
    ['types', 'TypeScript', 'types.ts', toTypeScript],
    ['zod', 'Zod', 'schema.ts', toZod],
    ['mongoose', 'Mongoose', 'model.ts', toMongoose],
    ['prisma', 'Prisma', 'model.prisma', toPrisma],
    ['react', 'React', 'use-data.ts', toHook],
    ['faker', 'Test data', 'fake.ts', toFaker],
] as const;

type OutputId = (typeof OUTPUTS)[number][0];

export default function SchemaForge() {
    const [outputId, setOutputId] = useState<OutputId>('types');
    const [name, setName] = useState('');
    const [, label, fileName, write] = OUTPUTS.find(([id]) => id === outputId)!;

    const modes = useMemo<BenchMode[]>(() => [{
        id: 'json', label: 'JSON', input: 'One JSON example', output: label, example: EXAMPLE, fileName, accept: '.json', placeholder: 'Paste an answer from your API',
        run: async (text) => {
            parseJson(text);
            return write(await readShapes(text, 'json', name.trim() || (text.trim().startsWith('[') ? 'orders' : 'item')));
        },
    }], [label, fileName, write, name]);

    return (
        <TextBench
            modes={modes}
            wrap={false}
            options={
                <>
                    <Choice label="Write" options={OUTPUTS.map(([id, text]) => [id, text] as const)} value={outputId} onChange={setOutputId} />
                    <TextField label="Call it" value={name} onChange={setName} mono placeholder="orders" className="flex items-center gap-3 [&>span]:mb-0 [&>span]:whitespace-nowrap" />
                </>
            }
        />
    );
}
