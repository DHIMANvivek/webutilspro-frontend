import QRCodeGenerator from '@/components/tools/QRCodeGenerator';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free QR Code Generator - Create Custom QR Codes Online',
    description: 'Make a QR code for a link, text, Wi-Fi or contact details. Set the size and colours, check that it scans, and download it.',
    canonical: '/tools/qr-code-generator',
});

export default function Page() {
    return (
        <ToolLayout
            id="qr-code-generator"
            title="QR Code Generator"
            description="Make a QR code for a link, some text, your Wi-Fi or a contact card, and download it ready to print."
            related={['url-encoder', 'color-picker', 'image-converter']}
        >
            <QRCodeGenerator />
        </ToolLayout>
    );
}
