import ReadmeArchitect from '@/components/tools/ReadmeArchitect';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'README Generator for GitHub Profiles and Projects',
    description: 'Fill in a short form and get a finished README.md for your GitHub profile or for a project, with a preview of how it will look.',
    canonical: '/tools/readme-architect',
});

export default function Page() {
    return (
        <ToolLayout
            id="readme-architect"
            title="README Generator"
            description="Fill in a short form and copy a finished README.md, for your GitHub profile or for a project."
            related={['markdown-to-html', 'git-insights', 'og-image-generator']}
        >
            <ReadmeArchitect />
        </ToolLayout>
    );
}
