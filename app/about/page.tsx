import Link from 'next/link';
import { Github, Mail } from 'lucide-react';
import PageHero from '@/components/PageHero';
import { GUIDES } from '@/content/guides';
import { getPage } from '@/content/pages';
import { generateMetadata as genMeta, SITE_URL } from '@/lib/seo';
import { TOOLS } from '@/lib/tools';

const { title, description, lead, html } = getPage('about');
export const metadata = genMeta({ title, description, canonical: '/about' });

const person = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    url: `${SITE_URL}/about`,
    mainEntity: { '@type': 'Person', name: 'Vivek Dhiman', jobTitle: 'Software developer', image: `${SITE_URL}/vivek-dhiman.webp`, sameAs: ['https://github.com/DHIMANvivek'] },
};

export default function AboutPage() {
    return (
        <div className="wup-page-shell">
            <PageHero title="About WebUtilsPro" lead={lead} crumbs={[{ name: 'About', href: '/about' }]}>
                <div className="wup-bench mt-8">
                    <div className="flex items-center gap-5 p-5 md:p-7">
                        <img src="/vivek-dhiman.webp" alt="Vivek Dhiman" width={250} height={250} className="h-28 w-28 shrink-0 rounded-lg object-cover md:h-36 md:w-36" />
                        <div className="min-w-0">
                            <p className="font-display text-2xl font-extrabold leading-tight">Vivek Dhiman</p>
                            <p className="mt-1 text-muted">Software developer. Makes and runs this site.</p>
                            <p className="mt-3 flex flex-wrap gap-2">
                                <a href="https://github.com/DHIMANvivek" className="btn-secondary !px-3.5 !py-1.5"><Github className="h-4 w-4" aria-hidden="true" /> GitHub</a>
                                <Link href="/contact" className="btn-secondary !px-3.5 !py-1.5"><Mail className="h-4 w-4" aria-hidden="true" /> Contact</Link>
                            </p>
                        </div>
                    </div>
                    <dl className="grid grid-cols-2 content-center gap-x-6 bg-rule-soft p-5 md:p-7">
                        {[[TOOLS.length, 'tools, all free and without an account', '/#tools'], [GUIDES.length, 'guides with our own measurements', '/guides']].map(([count, label, href]) => (
                            <div key={href} className="flex flex-col-reverse justify-end">
                                <dt className="mt-1 leading-6"><Link href={String(href)} className="underline decoration-ink/40 underline-offset-4 hover:decoration-ink">{label}</Link></dt>
                                <dd className="font-display text-5xl font-extrabold leading-none tracking-[-0.03em] text-accent-strong md:text-6xl">{count}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </PageHero>
            <div className="container-custom py-12 md:py-16">
                <article className="wup-article" dangerouslySetInnerHTML={{ __html: html }} />
            </div>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
        </div>
    );
}
