import dynamic from 'next/dynamic';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

const PassportMap = dynamic(() => import('@/components/tools/PassportMap'), { ssr: false, loading: () => <div className="wup-sheet p-6">Loading the tool…</div> });

export const metadata = genMeta({
    title: 'Passport Visa Free Countries Checker | Travel Freedom Map',
    description: 'Pick a passport and see on a map which countries let you in without a visa, with an e-visa or a visa on arrival. Compare or combine two passports.',
    canonical: '/tools/passport-visa-map',
});

export default function Page() {
    return (
        <ToolLayout
            id="passport-visa-map"
            title="Passport Visa Map"
            description="Pick a passport to see where it lets you travel without a visa. Add a second one to see what both open together."
            related={['timestamp-converter', 'steam-region-pricing', 'cyber-trace']}
        >
            <PassportMap />
        </ToolLayout>
    );
}
