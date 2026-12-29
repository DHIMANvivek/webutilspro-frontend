import dynamic from 'next/dynamic';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

const DatabaseArchitect = dynamic(() => import('@/components/tools/DatabaseArchitect'), { ssr: false, loading: () => <div className="wup-sheet p-6">Loading the tool…</div> });

export const metadata = genMeta({
    title: 'SQL to ER Diagram - Free Online Database Diagram Tool',
    description: 'Paste CREATE TABLE statements and get an ER diagram, a check for common mistakes, and the same tables for PostgreSQL, MySQL, SQLite, Prisma or Drizzle.',
    canonical: '/tools/database-architect',
});

export default function Page() {
    return (
        <ToolLayout
            id="database-architect"
            title="SQL to ER Diagram"
            description="Paste your CREATE TABLE statements to see the tables as a diagram, with missing indexes and other mistakes pointed out."
            related={['sql-performance-architect', 'schema-forge', 'zod-schema-generator']}
        >
            <DatabaseArchitect />
        </ToolLayout>
    );
}
