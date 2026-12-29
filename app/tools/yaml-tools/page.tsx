import YamlTools from '@/components/tools/YamlTools';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free YAML Tools - YAML to JSON Converter & Validator',
    description: 'Convert YAML to JSON and JSON to YAML, and check YAML for mistakes. Explains the values YAML quietly changes, such as no, 08 and 1.10.',
    canonical: '/tools/yaml-tools',
});

export default function Page() {
    return (
        <ToolLayout
            id="yaml-tools"
            title="YAML Tools"
            description="Convert between YAML and JSON, and check a YAML file before it breaks a deployment."
            related={['json-validator', 'cron-job-generator', 'xml-formatter']}
        >
            <YamlTools />
        </ToolLayout>
    );
}
