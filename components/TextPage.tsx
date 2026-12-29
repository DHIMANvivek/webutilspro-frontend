import { getPage } from '@/content/pages';
import { longDate } from '@/content/guides';
import PageHero from './PageHero';

/** The privacy policy, the terms and the disclaimer. Their texts are Markdown files in content/pages. */
export default function TextPage({ name }: { name: 'privacy' | 'terms' | 'disclaimer' }) {
    const { title, lead, changed, html } = getPage(name);

    return (
        <div className="wup-page-shell">
            <PageHero title={title} lead={lead} crumbs={[{ name: title, href: `/${name}` }]}>
                <p className="mt-4 text-[0.9375rem] text-mat-text">Last changed on <time dateTime={changed}>{longDate(changed)}</time></p>
            </PageHero>
            <div className="container-custom py-12 md:py-16">
                <article className="wup-article" dangerouslySetInnerHTML={{ __html: html }} />
            </div>
        </div>
    );
}
