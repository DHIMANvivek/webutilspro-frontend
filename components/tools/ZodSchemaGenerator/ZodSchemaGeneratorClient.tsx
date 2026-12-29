'use client';

import { useMemo, useState } from 'react';
import { guessSource, readShapes, type SourceKind } from '@/lib/shape';
import { toTypeScript, toZod } from '@/lib/shape-code';
import { parseJson } from '@/lib/json-repair';
import { Choice, TextField } from '@/components/bench/controls';
import TextBench, { type BenchMode } from '@/components/bench/TextBench';

type Output = '4' | '3' | 'ts';

const EXAMPLES: Record<SourceKind, string> = {
    json: `[
  {
    "id": "7f9c24e5-1c1d-4f5e-9b7a-1f2e3d4c5b6a",
    "email": "asha@example.com",
    "plan": "pro",
    "joined": "2026-03-14T09:26:53Z",
    "address": { "city": "Pune", "zip": "411001" },
    "lastLogin": null
  },
  {
    "id": "0b8a1f52-6c3d-4e8f-a1b2-c3d4e5f60718",
    "email": "ben@example.com",
    "plan": "free",
    "joined": "2026-11-02T18:00:00Z",
    "lastLogin": "2026-12-28T07:41:09Z",
    "seats": 4
  }
]`,
    typescript: `interface Order {
  id: number;
  status: 'open' | 'paid' | 'sent';
  customer: Customer;
  items: OrderItem[];
  note?: string;
}

interface Customer {
  name: string;
  email: string | null;
}

type OrderItem = { sku: string; quantity: number };`,
    graphql: `enum Role { ADMIN EDITOR READER }

type User {
  id: ID!
  name: String!
  email: String
  roles: [Role!]!
  posts: [Post!]
}

type Post {
  title: String!
  views: Int!
  author: User!
}`,
};

const MODES: [SourceKind, string, string][] = [['json', 'JSON', '.json'], ['typescript', 'TypeScript', '.ts,.tsx,.d.ts'], ['graphql', 'GraphQL', '.graphql,.gql']];

export default function ZodSchemaGeneratorClient() {
    const [output, setOutput] = useState<Output>('4');
    const [name, setName] = useState('');

    const modes = useMemo<BenchMode[]>(() => MODES.map(([id, label, accept]) => ({
        id, label, accept, input: `Your ${label}`, output: output === 'ts' ? 'TypeScript types' : `Schema for Zod ${output}`, example: EXAMPLES[id], fileName: output === 'ts' ? 'types.ts' : 'schema.ts',
        placeholder: id === 'json' ? 'Paste JSON. A list with several items gives the best result.' : `Paste ${label} types`,
        run: async (text) => {
            if (id === 'json') parseJson(text);
            const types = await readShapes(text, id, name.trim() || (text.trim().startsWith('[') ? 'users' : 'root'));
            return output === 'ts' ? toTypeScript(types) : toZod(types, output === '3' ? 3 : 4);
        },
    })), [output, name]);

    return (
        <TextBench
            modes={modes}
            guess={guessSource}
            wrap={false}
            options={
                <>
                    <Choice label="Write" options={[['4', 'Zod 4'], ['3', 'Zod 3'], ['ts', 'TypeScript']]} value={output} onChange={setOutput} />
                    <TextField label="Name" value={name} onChange={setName} mono placeholder="for JSON, such as orders" className="flex items-center gap-3 [&>span]:mb-0" />
                </>
            }
        />
    );
}
