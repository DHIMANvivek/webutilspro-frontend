import dynamic from 'next/dynamic';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

const JavaScriptRunner = dynamic(() => import('@/components/tools/JavaScriptRunner'), { ssr: false, loading: () => <div className="wup-sheet p-6">Loading the tool…</div> });

export const metadata = genMeta({
    title: 'Free Online JavaScript Compiler with Debugger',
    description: 'Run JavaScript online, see the console output, then step through the run line by line and watch every variable change. Nothing to install.',
    canonical: '/tools/javascript-compiler',
});

export default function Page() {
    return (
        <ToolLayout
            id="javascript-compiler"
            title="JavaScript Compiler"
            description="Write JavaScript and press Run. Afterwards you can go through the run line by line and watch the variables change."
            related={['code-formatter', 'regex-tester', 'ai-error-explainer']}
        >
            <JavaScriptRunner />
        </ToolLayout>
    );
}
