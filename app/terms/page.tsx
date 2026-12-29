import TextPage from '@/components/TextPage';
import { getPage } from '@/content/pages';
import { generateMetadata as genMeta } from '@/lib/seo';

const { title, description } = getPage('terms');
export const metadata = genMeta({ title, description, canonical: '/terms' });

export default function TermsPage() {
    return <TextPage name="terms" />;
}
