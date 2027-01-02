import Breadcrumbs from './Breadcrumbs';

interface PageHeroProps {
    title: React.ReactNode;
    lead?: React.ReactNode;
    crumbs?: { name: string; href: string }[];
    children?: React.ReactNode;
    /** Stands to the right of the text on wide screens, and below it on small ones. */
    aside?: React.ReactNode;
}

/** The green mat at the top of every page, closed off by the ruler. */
export default function PageHero({ title, lead, crumbs, children, aside }: PageHeroProps) {
    const text = (
        <>
            <h1 className="wup-title max-w-4xl">{title}</h1>
            {lead && <p className="wup-lead text-mat-text">{lead}</p>}
            {children}
        </>
    );
    return (
        <section className="wup-mat">
            <div className="container-custom pb-9 pt-5 md:pb-12 md:pt-7">
                {crumbs && <Breadcrumbs items={crumbs} />}
                {aside ? (
                    <div className="grid items-center gap-x-10 gap-y-9 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_25rem]">
                        <div>{text}</div>
                        {aside}
                    </div>
                ) : text}
            </div>
            <div className="wup-ruler" aria-hidden="true" />
        </section>
    );
}
