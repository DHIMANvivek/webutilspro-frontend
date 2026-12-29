import ZodSchemaGeneratorClient from '@/components/tools/ZodSchemaGenerator/ZodSchemaGeneratorClient';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Zod Schema Generator - JSON, TypeScript or GraphQL to Zod',
    description: 'Turn JSON, TypeScript interfaces or GraphQL types into Zod schemas you can paste into your project.',
    canonical: '/tools/zod-schema-generator',
});

export default function Page() {
    return (
        <ToolLayout
            id="zod-schema-generator"
            title="Zod Schema Generator"
            description="Paste JSON, a TypeScript interface or a GraphQL type and get the matching Zod schema."
            related={['schema-forge', 'json-validator', 'database-architect']}
        >
            <ZodSchemaGeneratorClient />
        </ToolLayout>
    );
}
