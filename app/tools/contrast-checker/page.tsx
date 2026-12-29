import ContrastChecker from '@/components/tools/ContrastChecker';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Contrast Checker - WCAG AA and AAA Colour Contrast',
    description: 'Check whether text is readable on its background. Get the contrast ratio, WCAG AA and AAA results, and the nearest colour that passes.',
    canonical: '/tools/contrast-checker',
});

export default function Page() {
    return (
        <ToolLayout
            id="contrast-checker"
            title="Contrast Checker"
            description="Enter a text colour and a background to see whether people can read it, and the closest colour that passes if they can't."
            related={['color-picker', 'tailwind-factory', 'og-image-generator']}
        >
            <ContrastChecker />
        </ToolLayout>
    );
}
