import Minifier from '@/components/tools/Minifier';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free JS/CSS/HTML Minifier - Minify Code Online',
    description: 'Minify JavaScript, CSS and HTML online. Keeps nested CSS and other new syntax intact, and shows the size before, after and once compressed with gzip.',
    canonical: '/tools/minifier',
});

export default function Page() {
    return (
        <ToolLayout
            id="minifier"
            title="Code Minifier"
            description="Shrink JavaScript, CSS or HTML, and see how much of it a visitor really saves once the server compresses the file too."
            related={['code-formatter', 'image-compressor', 'http-headers-analyzer']}
        >
            <Minifier />
        </ToolLayout>
    );
}
