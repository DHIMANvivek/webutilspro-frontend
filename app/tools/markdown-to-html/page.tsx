import MarkdownConverter from '@/components/tools/MarkdownConverter';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free Markdown to HTML Converter - Convert MD to HTML Online',
    description: 'Write or paste Markdown and get clean HTML with a live preview. Copy the HTML or download a complete page.',
    canonical: '/tools/markdown-to-html',
});

export default function Page() {
    return (
        <ToolLayout
            id="markdown-to-html"
            title="Markdown → HTML Converter"
            description="Write Markdown on one side and watch the page appear on the other. Then copy the HTML or download it."
            related={['html-encoder', 'readme-architect', 'code-formatter']}
        >
            <MarkdownConverter />
        </ToolLayout>
    );
}
