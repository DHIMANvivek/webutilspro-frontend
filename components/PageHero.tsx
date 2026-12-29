import Breadcrumbs from './Breadcrumbs';

interface PageHeroProps {
    title: React.ReactNode;
    lead?: React.ReactNode;
    crumbs?: { name: string; href: string }[];
    children?: React.ReactNode;
}

/** The green mat at the top of every page, closed off by the ruler. */
export default function PageHero({ title, lead, crumbs, children }: PageHeroProps) {
    return (
        <section className="wup-mat">
            <div className="container-custom pb-9 pt-5 md:pb-12 md:pt-7">
                {crumbs && <Breadcrumbs items={crumbs} />}
                <h1 className="wup-title max-w-4xl">{title}</h1>
                {lead && <p className="wup-lead text-mat-text">{lead}</p>}
                {children}
            </div>
            <div className="wup-ruler" aria-hidden="true" />
        </section>
    );
}
