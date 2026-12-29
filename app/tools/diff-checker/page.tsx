import DiffChecker from '@/components/tools/DiffChecker';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free Text Diff Checker - Compare Files & Code Online',
    description: 'Compare two pieces of text or code and see what was added, removed or changed, line by line.',
    canonical: '/tools/diff-checker',
});

export default function Page() {
    return (
        <ToolLayout
            id="diff-checker"
            title="Text Diff Checker"
            description="Paste the old version and the new one to see exactly what changed."
            related={['text-tools', 'git-undo', 'json-validator']}
        >
            <DiffChecker />
        </ToolLayout>
    );
}
