import GitInsights from '@/components/tools/GitInsights';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Git Insights - Check Commit Messages on GitHub and GitLab',
    description: 'See how clear the commit messages of a public GitHub or GitLab project are, how fast pull requests get merged, and what could be better.',
    canonical: '/tools/git-insights',
});

export default function Page() {
    return (
        <ToolLayout
            id="git-insights"
            title="Git Insights"
            description="Enter a public GitHub or GitLab project, or paste your own git log. You see how clear its commit messages are and which ones to improve."
            related={['git-undo', 'readme-architect', 'diff-checker']}
        >
            <GitInsights />
        </ToolLayout>
    );
}
