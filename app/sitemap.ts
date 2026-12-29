import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';
import { POPULAR_TOOL_IDS, TOOLS } from '@/lib/tools';

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        { url: SITE_URL, changeFrequency: 'daily', priority: 1 },
        ...TOOLS.map((tool) => ({
            url: `${SITE_URL}${tool.href}`,
            changeFrequency: tool.id === 'steam-region-pricing' ? ('daily' as const) : ('weekly' as const),
            priority: POPULAR_TOOL_IDS.includes(tool.id) ? 0.9 : 0.8,
        })),
        { url: `${SITE_URL}/tools/push-notifications/dashboard`, changeFrequency: 'weekly', priority: 0.7 },
        { url: `${SITE_URL}/about`, changeFrequency: 'monthly', priority: 0.5 },
        { url: `${SITE_URL}/contact`, changeFrequency: 'monthly', priority: 0.5 },
    ];
}
