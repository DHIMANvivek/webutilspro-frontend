import TailwindAnimations from '@/components/tools/TailwindAnimations';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Tailwind Animation Generator - Keyframes for v4, v3 and CSS',
    description: 'Pick an animation, set its speed and curve, watch it on your own text, and copy the code for Tailwind 4, Tailwind 3 or plain CSS.',
    canonical: '/tools/tailwind-animations',
});

export default function Page() {
    return (
        <ToolLayout
            id="tailwind-animations"
            title="Tailwind Animation Generator"
            description="Pick an animation, tune it while it plays, and copy the code for Tailwind 4, Tailwind 3 or plain CSS."
            related={['tailwind-factory', 'color-picker', 'contrast-checker']}
        >
            <TailwindAnimations />
        </ToolLayout>
    );
}
