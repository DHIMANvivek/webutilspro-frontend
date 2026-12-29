import HttpHeadersAnalyzerClient from '@/components/tools/HttpHeadersAnalyzer/HttpHeadersAnalyzerClient';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'HTTP Headers Analyzer & Security Headers Checker',
    description: "Check any website's security headers: HSTS, CSP, X-Frame-Options and more. Get a grade, what each header does, and the exact line to add.",
    canonical: '/tools/http-headers-analyzer',
});

export default function Page() {
    return (
        <ToolLayout
            id="http-headers-analyzer"
            title="HTTP Headers Analyzer"
            description="Enter a website to see the headers it sends, a security grade, and the exact lines to add for the ones that are missing."
            related={['robots-txt-tester', 'cyber-trace', 'jwt-security-audit']}
        >
            <HttpHeadersAnalyzerClient />
        </ToolLayout>
    );
}
