import { MetadataRoute } from 'next';
import { GUIDES } from '@/content/guides';
import { getPage } from '@/content/pages';
import { SITE_URL } from '@/lib/seo';
import { TOOLS } from '@/lib/tools';

// Only pages whose date we really know get one. Search engines ignore the dates of a whole site when some are made up.
export default function sitemap(): MetadataRoute.Sitemap {
    return [
        { url: SITE_URL },
        ...TOOLS.map(({ href }) => ({ url: `${SITE_URL}${href}` })),
        { url: `${SITE_URL}/aviator` },
        { url: `${SITE_URL}/guides`, lastModified: GUIDES.map(({ date }) => date).sort().at(-1) },
        ...GUIDES.map(({ slug, date }) => ({ url: `${SITE_URL}/guides/${slug}`, lastModified: date })),
        { url: `${SITE_URL}/contact` },
        ...(['about', 'privacy', 'terms', 'disclaimer'] as const).map((name) => ({ url: `${SITE_URL}/${name}`, lastModified: getPage(name).changed })),
    ];
}
