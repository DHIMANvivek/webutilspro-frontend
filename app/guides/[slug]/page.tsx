import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageHero from '@/components/PageHero';
import RelatedTools from '@/components/RelatedTools';
import { getGuide, GUIDES, longDate, type Guide } from '@/content/guides';
import { generateBreadcrumb, generateMetadata as seo, SITE_URL } from '@/lib/seo';

interface Props { params: { slug: string } }

// Only the guides in content/guides exist.
export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ slug }));

export function generateMetadata({ params }: Props) {
    const guide = getGuide(params.slug);
    if (!guide) return {};
    const meta = seo({ title: guide.title, description: guide.description, canonical: `/guides/${guide.slug}` });
    return { ...meta, openGraph: { ...meta.openGraph, type: 'article', publishedTime: guide.date } };
}

export default function GuidePage({ params }: Props) {
    const guide = getGuide(params.slug);
    if (!guide) notFound();

    const url = `${SITE_URL}/guides/${guide.slug}`;
    const site = { '@type': 'Organization', name: 'WebUtilsPro', url: SITE_URL, logo: `${SITE_URL}/logo.png` };
    const article = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: guide.title,
        description: guide.description,
        datePublished: guide.date,
        dateModified: guide.date,
        image: `${SITE_URL}/og-image.png`,
        mainEntityOfPage: url,
        author: { ...site, url: `${SITE_URL}/about` },
        publisher: site,
    };
    const breadcrumb = generateBreadcrumb([{ name: 'Home', url: SITE_URL }, { name: 'Guides', url: `${SITE_URL}/guides` }, { name: guide.title, url }]);
    const at = GUIDES.indexOf(guide);
    const more = [1, 2, 3].map((step) => GUIDES[(at + step) % GUIDES.length]);

    return (
        <div className="wup-page-shell">
            <PageHero title={guide.title} lead={guide.lead} crumbs={[{ name: 'Guides', href: '/guides' }, { name: guide.title, href: `/guides/${guide.slug}` }]}>
                <p className="mt-5 text-[0.9375rem] text-mat-text">
                    By <Link href="/about" className="text-white underline decoration-rule underline-offset-4">WebUtilsPro</Link> · {guide.dated} <time dateTime={guide.date}>{longDate(guide.date)}</time> · {guide.minutes} minutes to read
                </p>
            </PageHero>

            <div className="container-custom gap-x-16 py-10 md:py-14 lg:grid lg:grid-cols-[minmax(0,44rem)_1fr]">
                <div>
                    <p className="wup-sheet mb-10 flex flex-col gap-x-6 gap-y-2 border-l-8 border-rule px-5 py-5 sm:flex-row sm:items-center">
                        <strong className="shrink-0 font-display text-[2.25rem] font-extrabold leading-none tracking-[-0.03em] text-accent-strong sm:max-w-[16rem]">{guide.finding.value}</strong>
                        <span className="text-[1.0625rem] leading-7">{guide.finding.label}</span>
                    </p>
                    <details className="mb-10 lg:hidden">
                        <summary className="cursor-pointer font-bold text-accent-strong">What&apos;s in this guide</summary>
                        <Contents sections={guide.sections} />
                    </details>
                    <article className="wup-article" dangerouslySetInnerHTML={{ __html: guide.html }} />
                </div>
                <nav className="hidden lg:block" aria-label="In this guide">
                    <div className="sticky top-24">
                        <h2 className="font-display font-bold">In this guide</h2>
                        <Contents sections={guide.sections} />
                    </div>
                </nav>
            </div>

            <RelatedTools ids={guide.tools} />

            <section className="border-t border-line bg-surface">
                <div className="container-custom py-12 md:py-14">
                    <h2 className="wup-heading">More guides</h2>
                    <ul className="mt-6 grid gap-8 md:grid-cols-3">
                        {more.map((other) => (
                            <li key={other.slug} className="border-t-4 border-rule pt-4">
                                <Link href={`/guides/${other.slug}`} className="group block">
                                    <span className="block font-display text-xl font-bold leading-snug group-hover:underline group-hover:underline-offset-4">{other.title}</span>
                                    <span className="mt-2 block text-[0.9375rem] leading-6 text-muted">{other.finding.value} {other.finding.label}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumb, article]) }} />
        </div>
    );
}

function Contents({ sections }: { sections: Guide['sections'] }) {
    return (
        <ul className="mt-3 space-y-2 border-l border-line text-[0.9375rem] leading-6">
            {sections.map(({ id, title }) => (
                <li key={id}><a href={`#${id}`} className="-ml-px block border-l-2 border-transparent pl-4 text-muted hover:border-accent hover:text-ink" dangerouslySetInnerHTML={{ __html: title }} /></li>
            ))}
        </ul>
    );
}
