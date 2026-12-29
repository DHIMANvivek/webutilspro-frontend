import AiErrorExplainer from '@/components/tools/AiErrorExplainer';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free AI Error Explainer - Debug Code Errors with AI',
    description: 'Paste an error message to see what it means in plain words, what usually causes it and how to fix it. Covers JavaScript, Python, React, Java, Git, SQL and more.',
    canonical: '/tools/ai-error-explainer',
});

export default function Page() {
    return (
        <ToolLayout
            id="ai-error-explainer"
            title="AI Error Explainer"
            description="Paste an error message to read what it means, what usually causes it and how to fix it."
            related={['redact-text', 'git-undo', 'json-repair']}
        >
            <AiErrorExplainer />
        </ToolLayout>
    );
}
