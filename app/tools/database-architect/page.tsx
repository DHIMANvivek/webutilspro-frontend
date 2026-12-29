import { Metadata } from 'next';
import DatabaseArchitectClient from '@/components/tools/DatabaseArchitect/DatabaseArchitectClient';
import ToolLayout from '@/components/ToolLayout';
import { Database, Share2, Code2, Zap } from 'lucide-react';

export const metadata: Metadata = {
    title: 'Visual Database Architect | ERD-to-Code Designer',
    description: 'Design your database schema visually with our interactive ERD tool. Export production-ready SQL, Prisma, Drizzle, and TypeORM code instantly.',
    keywords: 'visual database designer, erd tool online, database architect, sql generator, prisma schema generator, drizzle orm tool, database modeling, schema designer',
    alternates: {
        canonical: '/tools/database-architect'
    }
};

export default function DatabaseArchitectPage() {
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Visual Database Architect",
        "operatingSystem": "All",
        "applicationCategory": "DeveloperApplication",
        "description": "Premium interactive tool for visual database modeling and automated schema generation for SQL, Prisma, and Drizzle.",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        }
    };

    return (
        <ToolLayout
            title="Visual Database Architect"
            description="The flagship interactive canvas for modern database modeling."
        >
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            <div className="w-full">
                {/* The Interactive Studio */}
                <div id="designer-studio" className="scroll-mt-24">
                    <DatabaseArchitectClient />
                </div>

                <div className="mt-8 border border-line bg-surface p-6 md:p-8">
                    <h2 className="wup-heading">
                        Draw your scalable database.
                    </h2>
                    <p className="mt-3 max-w-3xl text-base leading-7 text-muted">
                        Stop writing boilerplate SQL. Use our high-performance interactive canvas to design your entities, connect relationships with satisfying cables, and export production-ready code in one click.
                    </p>
                </div>

                {/* Viral SEO Content Sections */}
                <div className="mt-20 space-y-20">
                    {/* Why Visual Architechture? */}
                    <div className="grid grid-cols-1 gap-px border border-line bg-line lg:grid-cols-2">
                        <div className="bg-surface p-6 md:p-8">
                            <div className="border border-line bg-surface p-6">
                                <pre className="overflow-auto font-mono text-sm leading-relaxed text-ink">
                                    <code>{`// 1. Draw your tables
// 2. Connect the cables
// 3. Export to Prisma:

model User {
  id    String @id @default(cuid())
  email String @unique
  posts Post[]
}

model Post {
  id       String @id @default(cuid())
  title    String
  authorId String
  author   User   @relation(fields: [authorId], references: [id])
}`}</code>
                                </pre>
                            </div>
                            <div className="mt-4 inline-flex items-center gap-2 border border-line bg-accent-soft px-3 py-2 font-mono text-[10px] font-black uppercase tracking-widest text-ink">
                                <span className="h-2 w-2 bg-emerald-500" />
                                Live Sync Enabled
                            </div>
                        </div>
                        <div className="space-y-8 bg-surface p-6 md:p-8">
                            <h2 className="text-4xl font-semibold leading-tight tracking-normal text-ink md:text-5xl">
                                Because schemas should be visual.
                            </h2>
                            <div className="space-y-5 text-lg font-medium leading-8 text-muted">
                                <p>
                                    Database design is the foundation of every great application. But why are we still wasting hours on typos and syntax errors in raw text files?
                                </p>
                                <p>
                                    The <strong className="font-semibold text-ink">Visual Database Architect</strong> turns data modeling into a creative process. It is built for rapid prototyping and enterprise-grade architecture.
                                </p>
                                <ul className="grid grid-cols-1 gap-px border border-line bg-line pt-0 sm:grid-cols-2">
                                    {[
                                        { icon: Zap, text: 'No Syntactic Errors' },
                                        { icon: Share2, text: 'Team Alignment' },
                                        { icon: Code2, text: 'Multi-ORM Export' },
                                        { icon: Database, text: 'ERD Automation' }
                                    ].map((item, i) => (
                                        <li key={i} className="flex items-center gap-4 bg-surface p-4">
                                            <div className="flex h-10 w-10 items-center justify-center border border-line bg-accent-soft">
                                                <item.icon className="h-5 w-5 text-ink" />
                                            </div>
                                            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-neutral-800">{item.text}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>

                    {/* Features Grid */}
                    <div className="grid grid-cols-1 gap-px border border-line bg-line md:grid-cols-3">
                        {[
                            { title: 'Interactive Canvas', icon: '🎨', desc: 'Industry-standard drag-and-drop mechanics with infinite workspace zoom and pan.' },
                            { title: 'Satisfying "Cables"', icon: '🧬', desc: 'Watch your relationships snap together with smart-routing edge paths and animated flows.' },
                            { title: 'Prisma First', icon: '💎', desc: 'Directly compatible with Prisma schemas, including cuid, autoincrement, and relation attributes.' },
                            { title: 'SQL Dialects', icon: '🗄️', desc: 'Export clean SQL for PostgreSQL, MySQL, and SQLite with proper foreign key constraints.' },
                            { title: 'Drizzle & TypeORM', icon: '📜', desc: 'Generate TypeScript entities and schemas that are type-safe and ready to drop into your repo.' },
                            { title: 'Auto-Scaling UI', icon: '🖥️', desc: 'Nodes react to your content, auto-expanding as you add more columns and indices.' }
                        ].map((item, i) => (
                            <div key={i} className="bg-surface p-6">
                                <span className="text-4xl mb-8 block">{item.icon}</span>
                                <h4 className="mb-4 text-xl font-semibold text-ink">{item.title}</h4>
                                <p className="text-sm font-medium leading-6 text-muted">{item.desc}</p>
                            </div>
                        ))}
                    </div>

                    {/* Technical FAQ Section */}
                    <div className="mx-auto max-w-4xl space-y-10">
                        <div className="text-center">
                            <h2 className="mb-4 text-4xl font-semibold tracking-normal text-ink">Database Architecture FAQ</h2>
                            <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-muted">A deep utility guide for architects</p>
                        </div>
                        <div className="grid grid-cols-1 gap-px border border-line bg-line">
                            {[
                                { q: "How do I define One-to-Many relationships?", a: "Simply drag a cable from the Primary Key of your Parent table to the Foreign Key column of your Child table. The Architect will automatically assign the correct relationship attributes for Prisma and SQL." },
                                { q: "Can I import an existing SQL schema?", a: "Yes! Use our 'Magic Import' feature to paste your raw CREATE TABLE statements, and we will reconstruct the visual ERD for you instantly." },
                                { q: "What data types are supported?", a: "We support the full spectrum of modern application types: String, Int, BigInt, Float, Boolean, DateTime, Json, and Boolean, with automatic mapping for different ORMs." },
                                { q: "Does it help with database normalization?", a: "While we don't automatically normalize, the visual layout makes detecting redundant data and circular dependencies significantly easier than reading raw code." }
                            ].map((faq, i) => (
                                <div key={i} className="bg-surface p-6">
                                    <h5 className="mb-3 text-lg font-semibold text-ink">Q: {faq.q}</h5>
                                    <p className="text-base font-medium leading-7 text-muted">A: {faq.a}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Final Viral CTA */}
                    <div className="border border-line bg-accent-soft p-8 text-center md:p-12">
                        <h3 className="mb-6 text-4xl font-semibold tracking-normal text-ink md:text-5xl">Modernize Your Data Flow.</h3>
                        <p className="mx-auto mb-8 max-w-3xl text-lg font-medium leading-8 text-neutral-700">
                            Build schemas faster. Catch design flaws earlier. Impress your leads with stunning ERD diagrams that actually work.
                        </p>
                        <div className="flex flex-wrap justify-center gap-3">
                            <a
                                href="#designer-studio"
                                className="flex items-center gap-3 border border-accent bg-accent px-6 py-3 font-mono text-[11px] font-black uppercase tracking-[0.16em] text-white no-underline transition-colors hover:bg-accent-strong"
                            >
                                <Zap className="h-4 w-4" />
                                Start Designing Now
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}
