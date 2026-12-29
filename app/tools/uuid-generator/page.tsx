import UuidGenerator from '@/components/tools/UuidGenerator';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free UUID/GUID Generator - Generate Unique Identifiers Online',
    description: 'Generate one UUID or a whole batch, with or without dashes, in upper or lower case.',
    canonical: '/tools/uuid-generator',
});

export default function Page() {
    return (
        <ToolLayout
            id="uuid-generator"
            title="UUID/GUID Generator"
            description="Generate one unique ID or a whole batch, in the format your database expects."
            related={['hash-generator', 'password-generator', 'timestamp-converter']}
        >
            <UuidGenerator />
        </ToolLayout>
    );
}
