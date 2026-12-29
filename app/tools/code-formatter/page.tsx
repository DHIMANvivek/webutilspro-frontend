import dynamic from 'next/dynamic';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

const CodeFormatter = dynamic(() => import('@/components/tools/CodeFormatter'), { ssr: false });

export const metadata = genMeta({
    title: 'Free Code Formatter - Format JS, HTML, CSS, JSON, SQL Online',
    description: 'Tidy JavaScript, HTML, CSS, JSON or SQL with one click, using the same formatters developers run in their editors.',
    canonical: '/tools/code-formatter',
});

export default function Page() {
    return (
        <ToolLayout
            id="code-formatter"
            title="Code Formatter"
            description="Paste messy code and get it back with consistent indents, quotes and line breaks."
            related={['minifier', 'json-validator', 'javascript-compiler']}
        >
            <CodeFormatter />
        </ToolLayout>
    );
}
