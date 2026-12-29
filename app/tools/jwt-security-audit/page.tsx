import JwtAuditClient from '@/components/tools/JwtAudit/JwtAuditClient';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'JWT Security Auditor | Check a Token for Weak Secrets',
    description: 'Check your own JWT for a guessable signing secret, the none algorithm, missing expiry and private data in the payload. Runs in your browser.',
    canonical: '/tools/jwt-security-audit',
});

export default function Page() {
    return (
        <ToolLayout
            id="jwt-security-audit"
            title="JWT Breach Simulator"
            description="Test a token from your own app the way an attacker would: can its secret be guessed, does it expire, does it leak anything?"
            related={['jwt-decoder', 'hash-generator', 'http-headers-analyzer']}
        >
            <JwtAuditClient />
        </ToolLayout>
    );
}
