import PromptOptimizer from '@/components/tools/PromptOptimizer';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free AI Prompt Optimizer - Improve Your AI Prompts',
    description: 'Improve a prompt for ChatGPT, Claude or Gemini. See what the AI would have to guess, answer a few questions and copy a clearer prompt. Free, no sign-up.',
    canonical: '/tools/prompt-optimizer',
});

export default function Page() {
    return (
        <ToolLayout
            id="prompt-optimizer"
            title="Prompt Optimizer"
            description="Type a prompt to see what an AI would have to guess. Answer the questions that matter and copy the clearer version."
            related={['ai-error-explainer', 'redact-text', 'text-tools']}
        >
            <PromptOptimizer />
        </ToolLayout>
    );
}
