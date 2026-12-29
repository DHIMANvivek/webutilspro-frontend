import QueryPlanReader from '@/components/tools/QueryPlanReader';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Postgres EXPLAIN Analyzer - Find What Makes a Query Slow',
    description: 'Paste the output of EXPLAIN ANALYZE from PostgreSQL or MySQL and see which step takes the time, what is wrong with it, and the SQL that fixes it.',
    canonical: '/tools/sql-performance-architect',
});

export default function Page() {
    return (
        <ToolLayout
            id="sql-performance-architect"
            title="SQL Query Plan Analyzer"
            description="Paste the output of EXPLAIN ANALYZE from PostgreSQL or MySQL. You see which step takes the time and what to do about it."
            related={['database-architect', 'code-formatter', 'otlp-endpoint-inspector']}
        >
            <QueryPlanReader />
        </ToolLayout>
    );
}
