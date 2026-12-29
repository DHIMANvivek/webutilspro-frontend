import { Metadata } from 'next';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.webutilspro.com';

export interface SEOConfig {
    title: string;
    description: string;
    keywords?: string[];
    canonical?: string;
    ogImage?: string;
}

export function generateMetadata(config: SEOConfig): Metadata {
    const {
        title,
        description,
        keywords = [],
        canonical,
        ogImage = '/og-image.png',
    } = config;

    const fullTitle = `${title} | WebUtilsPro`;
    // './' resolves to the current page's own path, not the homepage
    const canonicalUrl = canonical || './';

    return {
        // The root layout adds "| WebUtilsPro"; adding it here too would repeat it.
        title,
        description,
        keywords: keywords.join(', '),
        authors: [{ name: 'WebUtilsPro' }],
        creator: 'WebUtilsPro',
        publisher: 'WebUtilsPro',
        robots: {
            index: true,
            follow: true,
            googleBot: {
                index: true,
                follow: true,
                'max-video-preview': -1,
                'max-image-preview': 'large',
                'max-snippet': -1,
            },
        },
        alternates: {
            canonical: canonicalUrl,
        },
        openGraph: {
            type: 'website',
            locale: 'en_US',
            url: canonicalUrl,
            title: fullTitle,
            description,
            siteName: 'WebUtilsPro',
            images: [
                {
                    url: ogImage,
                    width: 1200,
                    height: 630,
                    alt: title,
                },
            ],
        },
    };
}

export function generateToolSchema(tool: {
    name: string;
    description: string;
    url: string;
    category?: string;
}) {
    return {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: tool.name,
        description: tool.description,
        url: tool.url,
        applicationCategory: tool.category ?? 'DeveloperApplication',
        offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
        },
        operatingSystem: 'Any',
    };
}

export function generateBreadcrumb(items: { name: string; url: string }[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: {
                '@id': item.url,
                '@type': 'WebPage'
            }
        })),
    };
}

export function generateFAQSchema(faqs: { question: string; answer: string }[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: faq.answer,
            },
        })),
    };
}
