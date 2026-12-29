import WooCommerce from '@/components/tools/WooCommerce';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'WooCommerce Store Manager - Manage Products & Orders',
    description: 'Look up orders, change prices, stock and order status, and save orders as a CSV file. Your browser talks to your store directly.',
    canonical: '/tools/woocommerce',
});

export default function Page() {
    return (
        <ToolLayout
            id="woocommerce"
            title="WooCommerce Manager"
            description="Look up orders and change prices and stock without opening WordPress. Your keys stay in your browser."
            related={['json-to-csv', 'qr-code-generator', 'image-compressor']}
        >
            <WooCommerce />
        </ToolLayout>
    );
}
