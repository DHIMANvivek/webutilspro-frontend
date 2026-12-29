import LoremIpsumGenerator from '@/components/tools/LoremIpsumGenerator';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free Lorem Ipsum Generator - Placeholder Text Generator',
    description: 'Get Lorem Ipsum filler text by the paragraph, sentence or word, ready to paste into a design.',
    canonical: '/tools/lorem-ipsum-generator',
});

export default function Page() {
    return (
        <ToolLayout
            id="lorem-ipsum-generator"
            title="Lorem Ipsum Generator"
            description="Choose how much filler text you need and copy it into your design."
            related={['text-tools', 'markdown-to-html', 'og-image-generator']}
        >
            <LoremIpsumGenerator />
        </ToolLayout>
    );
}
