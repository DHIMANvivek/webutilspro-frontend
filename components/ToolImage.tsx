'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

/** Shows the picture set for this tool in the admin media library, if there is one. */
export default function ToolImage({ alt }: { alt: string }) {
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const pathname = usePathname();
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

    useEffect(() => {
        const controller = new AbortController();
        fetch(`${backendUrl}/api/media/public-tools`, { signal: controller.signal })
            .then((response) => (response.ok ? response.json() : []))
            .then((tools: { id: string; imageUrl?: string }[]) => {
                const slug = pathname.split('/').pop();
                setImageUrl(tools.find((tool) => tool.id === slug)?.imageUrl ?? null);
            })
            .catch(() => undefined);
        return () => controller.abort();
    }, [backendUrl, pathname]);

    if (!imageUrl) return null;
    return <img src={imageUrl} alt={alt} loading="lazy" className="mt-8 aspect-[16/7] w-full rounded-xl border border-line object-cover" />;
}
