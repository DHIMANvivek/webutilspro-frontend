import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            // Some tools load their data from /api, and Google has to see it to show the page as visitors do.
            { userAgent: ['Googlebot', 'Mediapartners-Google'], allow: '/' },
            { userAgent: '*', allow: '/', disallow: '/api/' },
        ],
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
