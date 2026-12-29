import UrlTool from '@/components/tools/UrlTool';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free URL Encoder/Decoder - Encode & Decode URLs Online',
    description: 'Encode text so it is safe inside a link, or decode a URL to read it. Explains %20 vs + and when to encode the whole address.',
    canonical: '/tools/url-encoder',
});

export default function Page() {
    return (
        <ToolLayout
            id="url-encoder"
            title="URL Encoder/Decoder"
            description="Make text safe to put inside a link, or turn an encoded link back into something you can read."
            related={['base64', 'html-encoder', 'qr-code-generator']}
        >
            <UrlTool />
        </ToolLayout>
    );
}
