import JwtHashTool from '@/components/tools/JwtHashTool';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free JWT Decoder & Hash Generator - Decode JWT, Generate SHA',
    description: 'Decode a JWT to read its header, claims and expiry date. Also hashes text with SHA-1, SHA-256 or SHA-512. Your token stays in your browser.',
    canonical: '/tools/jwt-decoder',
});

export default function Page() {
    return (
        <ToolLayout
            id="jwt-decoder"
            title={"JWT Decoder & Hash Generator"}
            description="Paste a token to read its header, its claims and when it expires."
            related={['jwt-security-audit', 'base64', 'hash-generator']}
        >
            <JwtHashTool />
        </ToolLayout>
    );
}
