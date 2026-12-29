import ImageCompressor from '@/components/tools/ImageCompressor';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free Image Compressor - Compress JPEG, PNG, WebP Online',
    description: 'Make photos smaller for the web or email. Choose the quality, compare before and after, and download. Nothing is uploaded.',
    canonical: '/tools/image-compressor',
});

export default function Page() {
    return (
        <ToolLayout
            id="image-compressor"
            title="Image Compressor"
            description="Make photos smaller for a website or an email, on your own device."
            related={['image-converter', 'minifier', 'og-image-generator']}
        >
            <ImageCompressor />
        </ToolLayout>
    );
}
