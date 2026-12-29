import WebhookInspector from '@/components/tools/WebhookInspector';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Webhook Inspector - Test Webhooks Online',
    description: 'Get a private address, send a webhook to it, and see the headers and body the moment it arrives. No account needed.',
    canonical: '/tools/webhook-inspector',
});

export default function Page() {
    return (
        <ToolLayout
            id="webhook-inspector"
            title="Webhook Inspector"
            description="Create an address, give it to Stripe, GitHub or your own app, and see exactly what gets sent."
            related={['api-playground', 'curl-converter', 'otlp-endpoint-inspector']}
        >
            <WebhookInspector />
        </ToolLayout>
    );
}
