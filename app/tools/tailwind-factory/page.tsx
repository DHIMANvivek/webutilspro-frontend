import TailwindFactory from '@/components/tools/TailwindFactory';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Tailwind Color and Theme Generator - Palette from One Colour',
    description: 'Turn one brand colour into 11 shades, a matching grey, corners and spacing, ready to paste into Tailwind 4, Tailwind 3 or CSS.',
    canonical: '/tools/tailwind-factory',
});

export default function Page() {
    return (
        <ToolLayout
            id="tailwind-factory"
            title="Tailwind Colour and Theme Generator"
            description="Start with one brand colour and get 11 shades, a matching grey and the theme code for Tailwind."
            related={['color-picker', 'contrast-checker', 'tailwind-animations']}
        >
            <TailwindFactory />
        </ToolLayout>
    );
}
