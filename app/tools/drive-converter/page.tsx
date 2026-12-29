import DriveConverter from './DriveConverter';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Google Drive Uploader - Upload and Convert to Google Docs',
    description: 'Send files from your computer straight to your own Google Drive, turn Word, Excel and PowerPoint files into Google Docs, Sheets and Slides, and get the link.',
    canonical: '/tools/drive-converter',
});

export default function Page() {
    return (
        <ToolLayout
            id="drive-converter"
            title="Google Drive Uploader and Converter"
            description="Send files straight to your own Google Drive, and turn Office files into Google Docs, Sheets or Slides on the way."
            related={['pdf-extractor', 'image-compressor', 'qr-code-generator']}
        >
            <DriveConverter />
        </ToolLayout>
    );
}
