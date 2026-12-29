import Link from 'next/link';
import { getTool } from '@/lib/tools';
import ToolSample from './ToolSample';

export default function RelatedTools({ ids }: { ids: string[] }) {
    return (
        <section className="container-custom pb-14 pt-4 md:pb-20">
            <h2 className="wup-heading">Goes well with</h2>
            <ul className="wup-panel mt-5 divide-y divide-line">
                {ids.map(getTool).map((tool) => (
                    <li key={tool.id}>
                        <Link href={tool.href} className="group grid gap-x-8 gap-y-2 px-4 py-4 transition-colors hover:bg-accent-soft md:grid-cols-2 md:items-center md:px-5">
                            <span>
                                <span className="block font-bold text-ink group-hover:underline group-hover:underline-offset-4">{tool.name}</span>
                                <span className="block text-[0.9375rem] leading-6 text-muted">{tool.description}</span>
                            </span>
                            <ToolSample sample={tool.sample} />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
