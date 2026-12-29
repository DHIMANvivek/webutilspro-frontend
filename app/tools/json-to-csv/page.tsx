import JsonCsvConverter from '@/components/tools/JsonCsvConverter';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Free JSON to CSV Converter - Convert JSON ↔ CSV Online',
    description: 'Convert JSON to CSV for Excel or Google Sheets, or turn a CSV file into JSON. Handles nested objects, commas and quotes. Free, in your browser.',
    canonical: '/tools/json-to-csv',
});

export default function Page() {
    return (
        <ToolLayout
            id="json-to-csv"
            title="JSON ↔ CSV Converter"
            description="Turn a JSON list into a spreadsheet file, or a spreadsheet into JSON."
            related={['json-validator', 'json-repair', 'yaml-tools']}
        >
            <JsonCsvConverter />
        </ToolLayout>
    );
}
