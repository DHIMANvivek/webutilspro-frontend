import RobotsTester from '@/components/tools/RobotsTester';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'robots.txt Tester - Check If a URL Is Blocked',
    description: 'Paste a robots.txt file or load one from a site, then test any page against Googlebot, Bingbot, GPTBot and others. See which line decides.',
    canonical: '/tools/robots-txt-tester',
});

export default function Page() {
    return (
        <ToolLayout
            id="robots-txt-tester"
            title="robots.txt Tester"
            description="Check whether a crawler may visit a page, and see which line of robots.txt decides it."
            related={['http-headers-analyzer', 'og-image-generator', 'url-encoder']}
        >
            <RobotsTester />
        </ToolLayout>
    );
}
