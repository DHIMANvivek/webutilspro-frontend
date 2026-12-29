import OtlpEndpointInspector from '@/components/tools/OtlpEndpointInspector';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'OTLP Endpoint Inspector - Test OpenTelemetry Exports',
    description: 'Get a temporary OTLP address, point your OpenTelemetry exporter at it, and see each trace on a timeline with its attributes.',
    canonical: '/tools/otlp-endpoint-inspector',
});

export default function Page() {
    return (
        <ToolLayout
            id="otlp-endpoint-inspector"
            title="OTLP Endpoint Inspector"
            description="Point your OpenTelemetry exporter at a temporary address and see what it really sends."
            related={['webhook-inspector', 'sql-performance-architect', 'api-playground']}
        >
            <OtlpEndpointInspector />
        </ToolLayout>
    );
}
