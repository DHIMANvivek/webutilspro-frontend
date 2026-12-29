import PasswordGenerator from '@/components/tools/PasswordGenerator';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free Password Generator & Strength Checker - Secure Passwords',
    description: 'Generate strong random passwords on your own device, and check how long an existing one would take to guess.',
    canonical: '/tools/password-generator',
});

export default function Page() {
    return (
        <ToolLayout
            id="password-generator"
            title={"Password Generator & Strength Checker"}
            description="Make a strong random password, or check how strong one is. Both happen on your device."
            related={['hash-generator', 'uuid-generator', 'redact-text']}
        >
            <PasswordGenerator />
        </ToolLayout>
    );
}
