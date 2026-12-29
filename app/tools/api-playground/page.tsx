import ApiPlayground from '@/components/tools/ApiPlayground';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'API Testing Playground - Free Online REST API Tester',
    description: 'Send GET, POST, PUT and DELETE requests from your browser, read the response, copy it as code, and find out why a request was refused.',
    canonical: '/tools/api-playground',
});

export default function Page() {
    return (
        <ToolLayout
            id="api-playground"
            title="API Testing Playground"
            description="Send a request to any API and read what comes back. If the browser refuses it, you see the real reason and how to fix it."
            related={['curl-converter', 'webhook-inspector', 'json-validator']}
        >
            <ApiPlayground />
        </ToolLayout>
    );
}
