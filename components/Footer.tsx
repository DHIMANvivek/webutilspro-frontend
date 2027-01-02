import Link from 'next/link';
import Logo from './Logo';
import ReportIssueLink from './ReportIssueLink';
import { REPO_URL } from '@/lib/links';
import { getTool, POPULAR_TOOL_IDS } from '@/lib/tools';

const toLink = (id: string) => {
    const tool = getTool(id);
    return { name: tool.name, href: tool.href };
};

const FOOTER_GROUPS = [
    { title: 'Popular tools', links: POPULAR_TOOL_IDS.map(toLink) },
    { title: 'Also useful', links: ['json-repair', 'redact-text', 'git-undo', 'robots-txt-tester', 'image-converter', 'webhook-inspector'].map(toLink) },
    {
        title: 'This site',
        links: [
            { name: 'Guides', href: '/guides' },
            { name: 'Aviator, our app', href: '/aviator' },
            { name: 'Add a tool', href: '/#open-source' },
            { name: 'About', href: '/about' },
            { name: 'Contact', href: '/contact' },
            { name: 'Privacy', href: '/privacy' },
            { name: 'Terms', href: '/terms' },
            { name: 'Disclaimer', href: '/disclaimer' },
            { name: 'Cookies', href: '#cookies' },
        ],
    },
];

const linkClass = 'text-[0.9375rem] text-mat-text hover:text-white hover:underline underline-offset-4 decoration-rule';

export default function Footer() {
    return (
        <footer className="relative z-10 bg-mat-deep text-white">
            <div className="wup-ruler" aria-hidden="true" />
            <div className="container-custom grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:py-16">
                <div>
                    <Link href="/" className="flex items-center gap-2.5">
                        <Logo />
                        <span className="font-display text-xl font-extrabold tracking-tight">WebUtilsPro</span>
                    </Link>
                    <p className="mt-4 max-w-xs text-[0.9375rem] leading-7 text-mat-text">
                        Free tools for people who build things on the web. Made by{' '}
                        <a href="https://github.com/DHIMANvivek" className="text-white underline decoration-rule underline-offset-4">Vivek Dhiman</a>, and{' '}
                        <a href={REPO_URL} className="text-white underline decoration-rule underline-offset-4">open source</a>.
                    </p>
                </div>

                {FOOTER_GROUPS.map((group) => (
                    <nav key={group.title} aria-label={group.title}>
                        <h2 className="font-display text-base font-bold">{group.title}</h2>
                        <ul className="mt-3 space-y-2.5">
                            {group.links.map((link) => (
                                <li key={link.href}>{link.href.startsWith('#') ? <a href={link.href} className={linkClass}>{link.name}</a> : <Link href={link.href} className={linkClass}>{link.name}</Link>}</li>
                            ))}
                            {group.title === 'This site' && (
                                <li><ReportIssueLink className={linkClass}>Report a problem</ReportIssueLink></li>
                            )}
                        </ul>
                    </nav>
                ))}
            </div>
            <p className="container-custom pb-8 text-sm text-mat-text">© {new Date().getFullYear()} Vivek Dhiman</p>
        </footer>
    );
}
