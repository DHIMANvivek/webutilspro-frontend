import { Lock, Send } from 'lucide-react';
import { TOOL_NOTES } from '@/content/tool-notes';
import { TOOL_VIDEOS } from '@/content/tool-videos';
import { generateBreadcrumb, generateToolSchema, SITE_URL } from '@/lib/seo';
import { getTool } from '@/lib/tools';
import Breadcrumbs from './Breadcrumbs';
import RelatedTools from './RelatedTools';
import ToolVideo from './ToolVideo';

interface ToolLayoutProps {
    /** The tool's id in lib/tools.ts, which is also its folder name. */
    id: string;
    title: string;
    description: React.ReactNode;
    children: React.ReactNode;
    /** Ids of tools that go well with this one. */
    related: string[];
}

/** A tool page: the tool lies on the green mat, the explanation follows below it. */
export default function ToolLayout({ id, title, description, children, related }: ToolLayoutProps) {
    const tool = getTool(id);
    const notes = TOOL_NOTES[id];
    const breadcrumb = generateBreadcrumb([
        { name: 'Home', url: SITE_URL },
        { name: 'Tools', url: `${SITE_URL}/#tools` },
        { name: title, url: `${SITE_URL}${tool.href}` },
    ]);
    const app = generateToolSchema({ name: tool.name, description: tool.description, url: `${SITE_URL}${tool.href}` });
    const PrivacyIcon = notes.runs === 'device' ? Lock : Send;

    return (
        <div className="wup-page-shell">
            <section className="wup-mat">
                <div className="container-custom pb-8 pt-5 md:pb-10 md:pt-6">
                    <Breadcrumbs items={[{ name: 'Tools', href: '/#tools' }, { name: title, href: tool.href }]} />
                    <h1 className="wup-title">{title}</h1>
                    <p className="mt-3 max-w-3xl text-[1.0625rem] leading-7 text-mat-text md:text-lg md:leading-8">{description}</p>
                    <div id="tool-functional-area" className="mt-6 md:mt-7">
                        {children}
                    </div>
                    <p className="mt-5 flex max-w-3xl items-start gap-2.5 text-[0.9375rem] leading-6 text-mat-text">
                        <PrivacyIcon className="mt-1 h-4 w-4 shrink-0 text-rule" aria-hidden="true" />
                        {notes.privacy}
                    </p>
                </div>
                <div className="wup-ruler" aria-hidden="true" />
            </section>

            <div className="container-custom py-12 md:py-16">
                {TOOL_VIDEOS[id] && <section className="wup-article mb-12"><ToolVideo id={id} /></section>}
                <article className="wup-article" dangerouslySetInnerHTML={{ __html: notes.html }} />
            </div>

            <RelatedTools ids={related} />

            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([breadcrumb, app]) }} />
        </div>
    );
}
