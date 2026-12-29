import TextTools from '@/components/tools/TextTools';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free Text Tools - Character Count, Word Count, Case Converter',
    description: 'Count characters and words, change text to upper, lower or title case, and clean up spaces and blank lines.',
    canonical: '/tools/text-tools',
});

export default function Page() {
    return (
        <ToolLayout
            id="text-tools"
            title="Text Tools"
            description="Count characters and words, change the case, and clean up messy text."
            related={['diff-checker', 'redact-text', 'regex-tester']}
        >
            <TextTools />
        </ToolLayout>
    );
}
