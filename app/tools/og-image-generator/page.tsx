import OgImageGenerator from '@/components/tools/OgImageGenerator';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'OG Image Generator - Make Social Share Pictures Online',
    description: 'Make the 1200 x 630 picture that shows up when your link is shared, and get the file, the meta tags and code for Next.js.',
    canonical: '/tools/og-image-generator',
});

export default function Page() {
    return (
        <ToolLayout
            id="og-image-generator"
            title="OG Image Generator"
            description="Make the picture people see when they share your link, then copy the tags that go with it."
            related={['qr-code-generator', 'image-compressor', 'tailwind-factory']}
        >
            <OgImageGenerator />
        </ToolLayout>
    );
}
