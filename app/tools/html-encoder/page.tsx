import HtmlEncoder from '@/components/tools/HtmlEncoder';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free HTML Encoder/Decoder - Escape HTML Entities Online',
    description: 'Escape HTML so code shows up as text on a page, or turn entities such as &amp;amp; back into characters.',
    canonical: '/tools/html-encoder',
});

export default function Page() {
    return (
        <ToolLayout
            id="html-encoder"
            title="HTML Encoder/Decoder"
            description="Escape special characters so a browser shows them as text instead of running them as HTML."
            related={['url-encoder', 'markdown-to-html', 'minifier']}
        >
            <HtmlEncoder />
        </ToolLayout>
    );
}
