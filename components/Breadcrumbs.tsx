import Link from 'next/link';

/** Sits on the green mat, so it uses light text. */
export default function Breadcrumbs({ items }: { items: { name: string; href: string }[] }) {
    return (
        <nav className="mb-5" aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 overflow-hidden whitespace-nowrap text-sm text-mat-text">
                <li><Link href="/" className="underline-offset-4 hover:text-white hover:underline">Home</Link></li>
                {items.map((item, index) => {
                    const isLast = index === items.length - 1;
                    return (
                        <li key={item.name} className={`flex items-center gap-2 ${isLast ? 'min-w-0' : ''}`}>
                            <span aria-hidden="true">/</span>
                            {isLast
                                ? <span className="truncate text-white" aria-current="page">{item.name}</span>
                                : <Link href={item.href} className="underline-offset-4 hover:text-white hover:underline">{item.name}</Link>}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
