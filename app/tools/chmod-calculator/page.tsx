import ChmodCalculator from '@/components/tools/ChmodCalculator';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Chmod Calculator - Linux File Permissions',
    description: 'Tick boxes to work out a chmod number such as 755 or 644, or type a number to see what it allows. Includes the command to run.',
    canonical: '/tools/chmod-calculator',
});

export default function Page() {
    return (
        <ToolLayout
            id="chmod-calculator"
            title="Chmod Calculator"
            description="Tick who may read, write and run a file to get the chmod number, or type a number to see what it means."
            related={['cron-job-generator', 'subnet-calculator', 'git-undo']}
        >
            <ChmodCalculator />
        </ToolLayout>
    );
}
