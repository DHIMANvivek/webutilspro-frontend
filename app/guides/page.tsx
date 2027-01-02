import Link from 'next/link';
import PageHero from '@/components/PageHero';
import { GUIDES, longDate } from '@/content/guides';
import { generateBreadcrumb, generateMetadata, SITE_URL } from '@/lib/seo';

export const metadata = generateMetadata({
    title: 'Guides: we test it and show the numbers',
    description: 'How much damage can a QR code take? Is WebP really smaller than JPG? Which countries share a Steam price list? Guides based on our own tests, with all the data.',
    canonical: '/guides',
});

export default function GuidesPage() {
    const breadcrumb = generateBreadcrumb([{ name: 'Home', url: SITE_URL }, { name: 'Guides', url: `${SITE_URL}/guides` }]);

    return (
        <div className="wup-page-shell">
            <PageHero
                title="Guides: we test it and show the numbers"
                lead="Plenty of advice on the web is copied from other advice. For these guides we ran the test ourselves, or went to the source and link it. Each one says how, gives you all the results, and tells you what it can't show."
                crumbs={[{ name: 'Guides', href: '/guides' }]}
            />
            <section className="container-custom py-10 md:py-14">
                <ol className="divide-y divide-line border-b border-line">
                    {GUIDES.map((guide) => (
                        <li key={guide.slug}>
                            <Link href={`/guides/${guide.slug}`} className="group grid gap-x-12 gap-y-4 py-8 md:grid-cols-[17rem_1fr] md:py-10">
                                <span className="border-l-4 border-rule pl-4">
                                    <span className="block font-display text-[2rem] font-extrabold leading-none tracking-[-0.03em] text-accent-strong md:text-[2.25rem]">{guide.finding.value}</span>
                                    <span className="mt-2 block text-[0.9375rem] leading-6 text-muted">{guide.finding.label}</span>
                                </span>
                                <span>
                                    <span className="block font-display text-[1.375rem] font-bold leading-snug text-ink group-hover:underline group-hover:underline-offset-4 md:text-2xl">{guide.title}</span>
                                    <span className="mt-2 block max-w-2xl text-[1.0625rem] leading-7 text-[#2b3b36]">{guide.lead}</span>
                                    <span className="mt-3 block text-sm text-muted">{guide.dated} {longDate(guide.date)} · {guide.minutes} minutes to read</span>
                                </span>
                            </Link>
                        </li>
                    ))}
                </ol>
            </section>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
        </div>
    );
}
