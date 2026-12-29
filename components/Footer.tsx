import Link from 'next/link';
import { Github } from 'lucide-react';
import ReportIssueLink from './ReportIssueLink';
import { getTool, POPULAR_TOOL_IDS } from '@/lib/tools';

const toLink = (id: string) => {
    const tool = getTool(id);
    return { name: tool.name, href: tool.href };
};

const FOOTER_GROUPS = [
    { title: 'Popular tools', links: POPULAR_TOOL_IDS.map(toLink) },
    { title: 'Build and test', links: ['webhook-inspector', 'api-playground', 'regex-tester', 'mcp-tester', 'schema-forge', 'database-architect'].map(toLink) },
    {
        title: 'WebUtilsPro',
        links: [
            { name: 'About', href: '/about' },
            { name: 'Contact', href: '/contact' },
            { name: 'Privacy', href: '/privacy' },
            { name: 'Terms', href: '/terms' },
            { name: 'Disclaimer', href: '/disclaimer' },
        ],
    },
];

const linkClass = 'text-sm text-[#c5cde4] hover:text-white hover:underline underline-offset-4';

export default function Footer() {
    return (
        <footer className="relative z-10 bg-ink text-white">
            <div className="container-custom grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:py-16">
                <div>
                    <Link href="/" className="flex items-center gap-2.5">
                        <img src="/icon-192.png" alt="" width={36} height={36} className="h-9 w-9 rounded-lg" />
                        <span className="font-display text-lg font-semibold tracking-tight">WebUtilsPro</span>
                    </Link>
                    <p className="mt-4 max-w-xs text-sm leading-6 text-[#c5cde4]">
                        Free online tools for developers and anyone who works on the web, built by Vivek Dhiman.
                    </p>
                    <a href="https://github.com/DHIMANvivek" className={`mt-5 inline-flex items-center gap-2 ${linkClass}`}>
                        <Github className="h-4 w-4" /> GitHub
                    </a>
                </div>

                {FOOTER_GROUPS.map((group) => (
                    <div key={group.title}>
                        <h2 className="text-sm font-semibold">{group.title}</h2>
                        <ul className="mt-4 space-y-3">
                            {group.links.map((link) => (
                                <li key={link.href}><Link href={link.href} className={linkClass}>{link.name}</Link></li>
                            ))}
                            {group.title === 'WebUtilsPro' && (
                                <li><ReportIssueLink className={`${linkClass} cursor-pointer`}>Report a problem</ReportIssueLink></li>
                            )}
                        </ul>
                    </div>
                ))}
            </div>
            <div className="container-custom border-t border-white/15 py-6 text-sm text-[#c5cde4]">
                © {new Date().getFullYear()} Vivek Dhiman. All rights reserved.
            </div>
        </footer>
    );
}
