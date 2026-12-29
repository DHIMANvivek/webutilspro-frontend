import dynamic from 'next/dynamic';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

const TranscriptGenerator = dynamic(() => import('@/components/tools/TranscriptGenerator'), { ssr: false, loading: () => <div className="wup-sheet p-6">Loading the tool…</div> });

export const metadata = genMeta({
    title: 'Free Transcript Generator - Speech to Text Online',
    description: 'Turn a recording or your voice into text, with times or as subtitles. The speech is recognised on your own device, so nothing is uploaded.',
    canonical: '/tools/transcript-generator',
});

export default function Page() {
    return (
        <ToolLayout
            id="transcript-generator"
            title="Transcript Generator"
            description="Turn a recording into text or subtitles. The speech is recognised on your own device, so the file is never uploaded."
            related={['text-tools', 'pdf-extractor', 'redact-text']}
        >
            <TranscriptGenerator />
        </ToolLayout>
    );
}
