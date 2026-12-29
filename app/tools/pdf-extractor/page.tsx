import dynamic from 'next/dynamic';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

const PDFExtractor = dynamic(() => import('./PDFExtractor'), { ssr: false, loading: () => <div className="wup-sheet p-6">Loading the tool…</div> });

export const metadata = genMeta({
    title: 'PDF Text Extractor - Copy Text from Any PDF, Even Scans',
    description: 'Get the text out of a PDF without uploading it. Scanned pages and photos are read with text recognition in 37 languages.',
    canonical: '/tools/pdf-extractor',
});

export default function Page() {
    return (
        <ToolLayout
            id="pdf-extractor"
            title="PDF Text Extractor"
            description="Get the text out of a PDF, even a scanned one. The file stays on your device."
            related={['transcript-generator', 'text-tools', 'redact-text']}
        >
            <PDFExtractor />
        </ToolLayout>
    );
}
