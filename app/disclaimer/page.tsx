import TextPage from '@/components/TextPage';
import { getPage } from '@/content/pages';
import { generateMetadata as genMeta } from '@/lib/seo';

const { title, description } = getPage('disclaimer');
export const metadata = genMeta({ title, description, canonical: '/disclaimer' });

export default function DisclaimerPage() {
    return <TextPage name="disclaimer" />;
}
