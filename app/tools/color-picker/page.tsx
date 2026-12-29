import ColorTool from '@/components/tools/ColorTool';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free Color Picker & Gradient Generator - HEX, RGB, HSL',
    description: 'Pick a colour, convert it between HEX, RGB and HSL, and build a CSS gradient you can copy.',
    canonical: '/tools/color-picker',
});

export default function Page() {
    return (
        <ToolLayout
            id="color-picker"
            title={"Color Picker & Gradient Generator"}
            description="Pick a colour, copy it as HEX, RGB or HSL, and build a CSS gradient from it."
            related={['contrast-checker', 'tailwind-factory', 'og-image-generator']}
        >
            <ColorTool />
        </ToolLayout>
    );
}
