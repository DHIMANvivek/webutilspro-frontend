import XmlTools from '@/components/tools/XmlTools';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free XML Formatter & Validator - Format XML Online',
    description: 'Format, validate and minify XML online, or convert XML to JSON. Shows where a tag was not closed.',
    canonical: '/tools/xml-formatter',
});

export default function Page() {
    return (
        <ToolLayout
            id="xml-formatter"
            title={"XML Formatter & Validator"}
            description="Indent XML so you can read it, check that it is well formed, or turn it into JSON."
            related={['json-validator', 'yaml-tools', 'code-formatter']}
        >
            <XmlTools />
        </ToolLayout>
    );
}
