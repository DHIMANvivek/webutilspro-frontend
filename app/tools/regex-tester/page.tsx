import RegexTester from '@/components/tools/RegexTester';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free Online Regex Tester - Test Regular Expressions',
    description: 'Test a JavaScript regular expression on your own text. See every match and capture group as you type, with common patterns to start from.',
    canonical: '/tools/regex-tester',
});

export default function Page() {
    return (
        <ToolLayout
            id="regex-tester"
            title="Regex Tester"
            description="Type a pattern and some text. Every match lights up as you type, with its groups listed below."
            related={['text-tools', 'diff-checker', 'javascript-compiler']}
        >
            <RegexTester />
        </ToolLayout>
    );
}
