import HashGenerator from '@/components/tools/HashGenerator';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Hash Generator - SHA-256, SHA-1, SHA-512 and MD5 Online',
    description: 'Get the SHA-256, SHA-1, SHA-512 or MD5 hash of text or a file, and compare it with a published checksum. Files never leave your device.',
    canonical: '/tools/hash-generator',
});

export default function Page() {
    return (
        <ToolLayout
            id="hash-generator"
            title="Hash Generator"
            description="Get the hash of some text or a file, and check it against the checksum a download page gives you."
            related={['jwt-decoder', 'password-generator', 'base64']}
        >
            <HashGenerator />
        </ToolLayout>
    );
}
