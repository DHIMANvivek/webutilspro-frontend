import { ArrowRight, Github } from 'lucide-react';
import ToolSample from '@/components/ToolSample';
import { CONTRIBUTE_URL, REPO_URL, SUGGEST_URL } from '@/lib/links';

const STEPS = [
    ['Copy the project', 'It’s on GitHub, and it runs on your computer with two commands.'],
    ['Build your tool', 'Four small pieces. The guide has an example that you can copy.'],
    ['Send it to us', 'Open a pull request. We try it, and then everybody can use it here.'],
];

const link = 'font-bold text-ink underline decoration-ink/40 underline-offset-4 hover:decoration-ink';

/** The invitation to add a tool, right below the list of tools. */
export default function OpenSource() {
    return (
        <section id="open-source" className="scroll-mt-16 bg-rule text-ink">
            <div className="container-custom grid gap-x-14 gap-y-10 py-12 lg:grid-cols-2 lg:items-center md:py-16">
                <div>
                    <h2 className="font-display text-[2rem] font-extrabold leading-[1.05] tracking-[-0.025em] md:text-[2.75rem]">Missing a tool? Add it.</h2>
                    <p className="mt-4 max-w-xl text-lg leading-8">
                        WebUtilsPro is open source, and anyone can add a tool. Add one or add twenty: each one helps the next person with the same problem, and we all grow together.
                    </p>
                    <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                        <a href={CONTRIBUTE_URL} className="btn-primary">Add your tool <ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
                        <a href={SUGGEST_URL} className={link}>Suggest one instead</a>
                        <a href={REPO_URL} className={`${link} inline-flex items-center gap-1.5`}><Github className="h-4 w-4" aria-hidden="true" /> Source code</a>
                    </p>
                </div>
                <div>
                    <div className="rounded-lg border-2 border-dashed border-ink/50 bg-surface/60 px-4 py-4 md:px-5">
                        <p className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2 sm:items-center">
                            <span>
                                <span className="block text-[1.0625rem] font-bold">Your tool</span>
                                <span className="block text-[0.9375rem] leading-6">The job it does, in one line.</span>
                            </span>
                            <ToolSample sample={{ in: 'what goes in', out: 'what comes out' }} />
                        </p>
                    </div>
                    <ol className="mt-6 grid gap-5 sm:grid-cols-3">
                        {STEPS.map(([title, text], index) => (
                            <li key={title} className="border-t-2 border-ink pt-3">
                                <h3 className="font-display text-lg font-bold leading-snug">{index + 1}. {title}</h3>
                                <p className="mt-1 text-[0.9375rem] leading-6">{text}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    );
}
