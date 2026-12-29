import Link from 'next/link';
import { Github, Mail } from 'lucide-react';
import ContactForm from '@/components/ContactForm';
import PageHero from '@/components/PageHero';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'Contact and quick answers',
    description: 'Report a tool that fails, suggest a new one, or correct a mistake in a guide. Write by form, by email, or on GitHub.',
    canonical: '/contact',
});

const link = (href: string, text: string) => <Link href={href} className="font-bold text-accent-strong underline decoration-accent/40 underline-offset-4 hover:decoration-accent">{text}</Link>;

const ANSWERS = [
    ['A country has no price on the Steam page', <>Then the game isn&apos;t sold there, or Steam shows no price for it. Free games have no prices at all.</>],
    ['My PDF gives no text', <>Its pages are probably photos, for example from a scanner. The {link('/tools/pdf-extractor', 'PDF tool')} offers to read them. That takes longer and works best with a clean, straight page.</>],
    ['My website gets an error in the header check', <>Some websites refuse visitors that come from a server, and ours is one. The page then opens for you, but not for us. In your browser, press F12 and choose <em>Network</em> to see the headers.</>],
    ['My temporary address has stopped working', <>Addresses of the {link('/tools/webhook-inspector', 'Webhook Inspector')} last 7 days. Create a new one, and change it where you have entered the old one.</>],
    ['May I use the results at work?', <>Yes, for private and commercial work, and free of charge. The {link('/terms', 'terms')} fit on one page.</>],
    ['Do you keep what I paste?', <>Most tools never send it anywhere. The line under each tool says what happens there, and the {link('/privacy', 'privacy policy')} has a list.</>],
] as const;

export default function ContactPage() {
    return (
        <div className="wup-page-shell">
            <PageHero title="Write to us" lead="A tool fails on your file, you miss a tool, or a text is wrong? We want to know." crumbs={[{ name: 'Contact', href: '/contact' }]}>
                <div className="wup-bench mt-8 md:!grid-cols-[1.2fr_1fr]">
                    <ContactForm />
                    <div className="p-5 md:p-7">
                        <h2 className="font-display text-xl font-bold">Other ways</h2>
                        <p className="mt-4 flex items-start gap-3"><Mail className="mt-1 h-5 w-5 shrink-0 text-accent" aria-hidden="true" /><span className="min-w-0">By email to<br /><a href="mailto:googlydhiman.4236@gmail.com" className="break-words font-bold underline decoration-accent/40 underline-offset-4 hover:decoration-accent">googlydhiman.4236@gmail.com</a></span></p>
                        <p className="mt-4 flex items-start gap-3"><Github className="mt-1 h-5 w-5 shrink-0 text-accent" aria-hidden="true" /><span>For faults in a tool, <a href="https://github.com/DHIMANvivek/webutilspro-issues/issues/new" target="_blank" rel="noopener noreferrer" className="font-bold underline decoration-accent/40 underline-offset-4 hover:decoration-accent">open an issue on GitHub</a>. Others can see it there and add to it.</span></p>
                        <h2 className="mt-8 font-display text-xl font-bold">What helps us most</h2>
                        <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 marker:text-accent">
                            <li>The name of the tool, and what you put in</li>
                            <li>What came out, and what you expected</li>
                            <li>Your browser, and whether you use a phone</li>
                        </ul>
                        <p className="mt-4 leading-7 text-muted">Please leave out passwords, keys and data of your customers. The <Link href="/tools/redact-text" className="font-bold underline underline-offset-4">Redact Secrets</Link> tool takes them out of a text for you.</p>
                    </div>
                </div>
            </PageHero>
            <section className="container-custom py-12 md:py-16">
                <h2 className="wup-heading">Perhaps the answer is here</h2>
                <dl className="mt-6 grid gap-x-12 gap-y-7 md:grid-cols-2">
                    {ANSWERS.map(([question, answer]) => (
                        <div key={question}>
                            <dt className="font-display text-lg font-bold">{question}</dt>
                            <dd className="mt-1.5 leading-7 text-[#2b3b36]">{answer}</dd>
                        </div>
                    ))}
                </dl>
            </section>
        </div>
    );
}
