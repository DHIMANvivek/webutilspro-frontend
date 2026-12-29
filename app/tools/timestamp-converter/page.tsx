import TimestampConverterClient from '@/components/tools/TimestampConverter/TimestampConverterClient';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Timestamp Converter - Unix, ISO, UTC Time Converter',
    description: 'Convert a Unix timestamp to a date or a date to Unix time. Shows UTC, your local time, ISO 8601 and how long ago it was.',
    canonical: '/tools/timestamp-converter',
});

export default function Page() {
    return (
        <ToolLayout
            id="timestamp-converter"
            title="Timestamp Converter"
            description="Turn a Unix timestamp into a date you can read, or a date into a timestamp."
            related={['cron-job-generator', 'uuid-generator', 'jwt-decoder']}
        >
            <TimestampConverterClient />
        </ToolLayout>
    );
}
