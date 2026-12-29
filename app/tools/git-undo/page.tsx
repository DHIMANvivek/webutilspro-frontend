import GitUndo from '@/components/tools/GitUndo';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'How to Undo Anything in Git - Git Undo Helper',
    description: 'Committed to the wrong branch? Deleted a branch? Pick what went wrong and get the Git commands to fix it, with your own names filled in.',
    canonical: '/tools/git-undo',
});

export default function Page() {
    return (
        <ToolLayout
            id="git-undo"
            title="Git Undo Helper"
            description="Pick what went wrong. You get the commands to fix it, what each one does, and whether it can lose work."
            related={['git-insights', 'diff-checker', 'ai-error-explainer']}
        >
            <GitUndo />
        </ToolLayout>
    );
}
