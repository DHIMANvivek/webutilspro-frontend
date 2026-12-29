import JsonValidator from '@/components/tools/JsonValidator';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free JSON Validator & Formatter - Validate JSON Online',
    description: 'Check JSON and see the exact line and character that breaks it, in plain words. Then format it, shrink it or repair it.',
    canonical: '/tools/json-validator',
});

export default function Page() {
    return (
        <ToolLayout
            id="json-validator"
            title={"JSON Validator & Formatter"}
            description={"Paste JSON to find out whether it is valid. If it isn't, you get the line, the character and what is missing, not just \"unexpected token\"."}
            related={['json-repair', 'json-to-csv', 'zod-schema-generator']}
        >
            <JsonValidator />
        </ToolLayout>
    );
}
