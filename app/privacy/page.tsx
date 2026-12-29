import TextPage from '@/components/TextPage';
import { getPage } from '@/content/pages';
import { generateMetadata as genMeta } from '@/lib/seo';

const { title, description } = getPage('privacy');
export const metadata = genMeta({ title, description, canonical: '/privacy' });

export default function PrivacyPage() {
    return <TextPage name="privacy" />;
}
