import SchemaForge from '@/components/tools/SchemaForge';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'JSON to TypeScript, Zod, Mongoose and React - Schema-Forge',
    description: 'Paste one JSON example and get a TypeScript interface, a Zod schema, a Mongoose model and starter code that match it.',
    canonical: '/tools/schema-forge',
});

export default function Page() {
    return (
        <ToolLayout
            id="schema-forge"
            title="JSON to TypeScript, Zod and Mongoose"
            description="Paste one JSON example and get the types, the validation, the database model and starter code that go with it."
            related={['zod-schema-generator', 'database-architect', 'json-validator']}
        >
            <SchemaForge />
        </ToolLayout>
    );
}
