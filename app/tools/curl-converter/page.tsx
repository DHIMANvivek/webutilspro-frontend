import CurlConverter from '@/components/tools/CurlConverter';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'cURL Converter - curl to fetch, Axios, Python, PHP and Go',
    description: 'Convert a curl command into JavaScript fetch, Axios, Python requests, PHP or Go code. Handles headers, JSON, forms and logins.',
    canonical: '/tools/curl-converter',
});

export default function Page() {
    return (
        <ToolLayout
            id="curl-converter"
            title="cURL Converter"
            description="Paste a curl command from some API documentation and copy it back out as code for your language."
            related={['api-playground', 'webhook-inspector', 'json-validator']}
        >
            <CurlConverter />
        </ToolLayout>
    );
}
