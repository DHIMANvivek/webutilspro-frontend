import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

interface BreadcrumbItem {
    name: string;
    href: string;
    icon?: React.ReactNode;
}

export default function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
    return (
        <nav className="relative z-10 mb-4" aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 overflow-hidden whitespace-nowrap text-sm text-muted">
                <li><Link href="/" className="hover:text-ink hover:underline">Home</Link></li>
                {items.map((item, index) => (
                    <li key={item.name} className={`flex items-center gap-1.5 ${index === items.length - 1 ? 'min-w-0' : ''}`}>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {index === items.length - 1 ? (
                            <span className="truncate text-ink" aria-current="page">{item.name}</span>
                        ) : (
                            <Link href={item.href} className="hover:text-ink hover:underline">{item.name}</Link>
                        )}
                    </li>
                ))}
            </ol>
        </nav>
    );
}
