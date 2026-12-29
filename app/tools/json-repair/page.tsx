import JsonRepair from '@/components/tools/JsonRepair';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'JSON Repair - Fix Broken or Invalid JSON Online',
    description: 'Repair broken JSON online: missing commas and quotes, trailing commas, single quotes, comments, Python values and cut-off ends. See every change.',
    canonical: '/tools/json-repair',
});

export default function Page() {
    return (
        <ToolLayout
            id="json-repair"
            title="JSON Repair"
            description="Paste JSON that won't parse. You get valid JSON back, with a list of every change and the line it was on."
            related={['json-validator', 'json-to-csv', 'ai-error-explainer']}
        >
            <JsonRepair />
        </ToolLayout>
    );
}
