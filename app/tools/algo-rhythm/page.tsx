import dynamic from 'next/dynamic';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

const AlgoRhythm = dynamic(() => import('@/components/tools/AlgoRhythm'), { ssr: false, loading: () => <div className="wup-sheet p-6">Loading the tool…</div> });

export const metadata = genMeta({
    title: 'AlgoRhythm - Sorting Algorithm Visualizer with Sound',
    description: 'Watch and hear seven sorting algorithms, one by one or in a race against each other, with every comparison and move counted.',
    canonical: '/tools/algo-rhythm',
});

export default function Page() {
    return (
        <ToolLayout
            id="algo-rhythm"
            title="AlgoRhythm: Sorting You Can Hear"
            description="Watch a sorting algorithm at work and hear every step it takes, or let all seven race against each other."
            related={['javascript-compiler', 'regex-tester', 'git-undo']}
        >
            <AlgoRhythm />
        </ToolLayout>
    );
}
