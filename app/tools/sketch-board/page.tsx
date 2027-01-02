import dynamic from 'next/dynamic';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

const SketchBoard = dynamic(() => import('@/components/tools/SketchBoard'), { ssr: false, loading: () => <div className="wup-sheet p-6">Loading the tool…</div> });

export const metadata = genMeta({
    title: 'Free Online Collaborative Sketch Board | Real-time Whiteboard',
    description: 'Draw sketches, diagrams and flowcharts on a shared whiteboard with other people in real time. Send them the link. No login.',
    canonical: '/tools/sketch-board',
});

export default function Page() {
    return (
        <ToolLayout
            id="sketch-board"
            title="Shareable Sketch Board"
            description="Draw, then send the link. Everyone who opens it draws on the same board."
            related={['database-architect', 'og-image-generator', 'readme-architect']}
        >
            <SketchBoard />
        </ToolLayout>
    );
}
