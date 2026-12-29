import RedactText from '@/components/tools/RedactText';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Redact Text Online - Hide API Keys, Emails and Secrets',
    description: 'Remove API keys, passwords, tokens, emails, IP addresses and card numbers from logs and code before you paste them into ChatGPT or a ticket.',
    canonical: '/tools/redact-text',
});

export default function Page() {
    return (
        <ToolLayout
            id="redact-text"
            title="Redact Secrets"
            description="Paste a log or some code. Keys, tokens, emails and addresses are swapped for labels, so you can share the rest safely."
            related={['jwt-decoder', 'ai-error-explainer', 'hash-generator']}
        >
            <RedactText />
        </ToolLayout>
    );
}
