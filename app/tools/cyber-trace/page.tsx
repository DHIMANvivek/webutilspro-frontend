import CyberTrace from '@/components/tools/CyberTrace';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: "Cyber Trace - Find Where a Website's Server Is",
    description: 'Enter a website to see where its server is, which network it belongs to, its DNS records, and how long it takes to answer you.',
    canonical: '/tools/cyber-trace',
});

export default function Page() {
    return (
        <ToolLayout
            id="cyber-trace"
            title="Cyber Trace: Where Is a Website Hosted?"
            description="Enter a website to see where its server is, who runs the network, and how fast it answers from where you are."
            related={['http-headers-analyzer', 'subnet-calculator', 'robots-txt-tester']}
        >
            <CyberTrace />
        </ToolLayout>
    );
}
