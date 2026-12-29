import Base64Tool from '@/components/tools/Base64Tool';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free Base64 Encoder/Decoder - Encode & Decode Base64 Online',
    description: 'Encode text to Base64 or decode Base64 back to text, including accents and emoji. Works in your browser.',
    canonical: '/tools/base64',
});

export default function Page() {
    return (
        <ToolLayout
            id="base64"
            title="Base64 Encoder/Decoder"
            description="Encode text to Base64, or decode Base64 to see what is inside."
            related={['url-encoder', 'jwt-decoder', 'hash-generator']}
        >
            <Base64Tool />
        </ToolLayout>
    );
}
