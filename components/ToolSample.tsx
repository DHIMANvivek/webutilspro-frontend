import type { Tool } from '@/lib/tools';

/** "This goes in, this comes out." The same example appears in the tool list and on the tool's page. */
export default function ToolSample({ sample, className = '' }: { sample: Tool['sample']; className?: string }) {
    return (
        <span className={`flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5 font-mono text-[0.8125rem] leading-5 ${className}`}>
            <span className="max-w-full truncate">{sample.in}</span>
            <span aria-hidden="true">→</span>
            <span className="sr-only">gives</span>
            <span className="wup-mark max-w-full truncate">{sample.out}</span>
        </span>
    );
}
