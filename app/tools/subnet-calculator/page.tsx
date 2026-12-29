import SubnetCalculator from '@/components/tools/SubnetCalculator';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Subnet Calculator - CIDR, Netmask and IP Range',
    description: 'Enter an IP address and prefix to get the network, broadcast address, usable range, netmask and host count. Split a network into smaller ones.',
    canonical: '/tools/subnet-calculator',
});

export default function Page() {
    return (
        <ToolLayout
            id="subnet-calculator"
            title="Subnet Calculator"
            description="Enter an address such as 10.0.0.0/22 to get its range, mask and number of hosts, or split it into smaller networks."
            related={['cyber-trace', 'chmod-calculator', 'http-headers-analyzer']}
        >
            <SubnetCalculator />
        </ToolLayout>
    );
}
