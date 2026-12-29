import ImageConverter from '@/components/tools/ImageConverter';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Image Converter - WebP, PNG, JPG and AVIF, with Resize',
    description: 'Convert images to JPG, PNG or WebP and resize them, several at a time. Opens WebP, AVIF, SVG and GIF. Nothing is uploaded.',
    canonical: '/tools/image-converter',
});

export default function Page() {
    return (
        <ToolLayout
            id="image-converter"
            title="Image Converter"
            description="Change images to JPG, PNG or WebP and resize them, several at a time, without uploading anything."
            related={['image-compressor', 'og-image-generator', 'color-picker']}
        >
            <ImageConverter />
        </ToolLayout>
    );
}
