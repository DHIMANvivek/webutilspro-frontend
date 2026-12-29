import CronGeneratorClient from '@/components/tools/CronGenerator/CronGeneratorClient';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Visual Cron Job Generator | Crontab Schedule Helper',
    description: 'Build a cron schedule with menus, read it in plain English and see the next run times in your own time zone.',
    canonical: '/tools/cron-job-generator',
});

export default function Page() {
    return (
        <ToolLayout
            id="cron-job-generator"
            title="Visual Cron Generator"
            description="Build a cron schedule, read it in plain English, and check when it will next run."
            related={['timestamp-converter', 'chmod-calculator', 'yaml-tools']}
        >
            <CronGeneratorClient />
        </ToolLayout>
    );
}
