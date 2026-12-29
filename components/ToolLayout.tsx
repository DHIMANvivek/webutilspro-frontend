import { generateBreadcrumb, SITE_URL } from '@/lib/seo';
import Breadcrumbs from './Breadcrumbs';
import RelatedTools from './RelatedTools';
import ToolImage from './ToolImage';

interface ToolLayoutProps {
    title: string;
    description: string;
    children: React.ReactNode;
    relatedTools?: { name: string; href: string }[];
    schema?: object;
}

export default function ToolLayout({ title, description, children, relatedTools = [], schema }: ToolLayoutProps) {
    const breadcrumbSchema = generateBreadcrumb([
        { name: 'Home', url: SITE_URL },
        { name: 'Tools', url: `${SITE_URL}/#tools` },
        { name: title, url: '#' },
    ]);
    const schemas = schema ? [breadcrumbSchema, ...(Array.isArray(schema) ? schema : [schema])] : breadcrumbSchema;

    return (
        <div className="wup-page-shell">
            <section className="wup-page-hero">
                <div className="container-custom">
                    <Breadcrumbs items={[{ name: 'Tools', href: '/#tools' }, { name: title, href: '#' }]} />
                    <h1 className="wup-title">{title}</h1>
                    <p className="wup-lead">{description}</p>
                </div>
            </section>

            <div id="tool-functional-area" className="container-custom py-6 md:py-8">
                {children}
                <ToolImage alt={title} />
            </div>

            {relatedTools.length > 0 && <RelatedTools tools={relatedTools} />}

            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schemas) }} />
        </div>
    );
}
