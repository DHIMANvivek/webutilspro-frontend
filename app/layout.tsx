import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CommandPalette from '@/components/CommandPalette';
import Consent from '@/components/Consent';
import CookieQuestion from '@/components/CookieQuestion';
import SmartErrorBoundary from '@/components/SmartErrorBoundary';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import GoogleTagManager, { GoogleTagManagerNoScript } from '@/components/GoogleTagManager';
import { TOOLS } from '@/lib/tools';

// The font lies in the project, so that a build doesn't depend on another server. Rarer letters are in globals.css.
const recursive = localFont({ src: './fonts/recursive-latin.woff2', weight: '300 1000', variable: '--font-recursive' });

export const metadata: Metadata = {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.webutilspro.com'),
    title: {
        default: 'WebUtilsPro - Free Online Developer Tools',
        template: '%s | WebUtilsPro',
    },
    description:
        `${TOOLS.length} free online tools for developers. Paste anything to see what it is, repair JSON, test regex and APIs, build QR codes, or compare Steam prices by country.`,
    authors: [{ name: 'WebUtilsPro' }],
    creator: 'WebUtilsPro',
    publisher: 'WebUtilsPro',
    robots: {
        index: true,
        follow: true,
    },
    alternates: {
        // './' resolves to each page's own path; '/' would point every page at the homepage
        canonical: './',
    },
    icons: {
        icon: [
            { url: '/icon.svg', type: 'image/svg+xml' },
            { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
            { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        ],
        shortcut: '/favicon.ico',
        apple: '/apple-icon.png',
    },
    openGraph: {
        type: 'website',
        locale: 'en_US',
        url: './',
        title: 'WebUtilsPro - Free Online Developer Tools',
        description: `${TOOLS.length} free online tools to format, convert, test and debug.`,
        siteName: 'WebUtilsPro',
        images: [
            {
                url: '/og-image.png',
                width: 1200,
                height: 630,
                alt: 'WebUtilsPro Developer Tools',
            },
        ],
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" className={recursive.variable}>
            <head>
                <Consent />
                <GoogleTagManager />
                <meta name="google-adsense-account" content="ca-pub-5500315527317299" />

                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            '@context': 'https://schema.org',
                            '@type': 'Organization',
                            name: 'WebUtilsPro',
                            url: process.env.NEXT_PUBLIC_SITE_URL || 'https://www.webutilspro.com',
                            logo: 'https://www.webutilspro.com/logo.png',
                            description: 'Free online tools for developers, with worked examples and tested guides.',
                            sameAs: [
                                'https://github.com/DHIMANvivek',
                            ],
                        }),
                    }}
                />
                <script
                    async
                    src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5500315527317299"
                    crossOrigin="anonymous"
                ></script>
                <GoogleAnalytics />
            </head>
            <body>
                <GoogleTagManagerNoScript />

                <SmartErrorBoundary>
                    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-canvas text-ink">
                        <Header />
                        <CommandPalette />
                        <main id="main" className="relative z-10 min-h-screen">
                            {children}
                        </main>
                        <Footer />
                        <CookieQuestion />
                    </div>
                </SmartErrorBoundary>
            </body>
        </html>
    );
}
