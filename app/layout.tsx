import type { Metadata } from 'next';
import { Bricolage_Grotesque, Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import Header from '@/components/Header';

import Footer from '@/components/Footer';
import CommandPalette from '@/components/CommandPalette';
import ToasterProvider from '@/components/ToasterProvider';
import SmartErrorBoundary from '@/components/SmartErrorBoundary';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import GoogleTagManager, { GoogleTagManagerNoScript } from '@/components/GoogleTagManager';

const sans = Inter({ subsets: ['latin'], variable: '--font-sans' });
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', preload: false });

export const metadata: Metadata = {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.webutilspro.com'),
    title: {
        default: 'WebUtilsPro - Free Online Developer Tools',
        template: '%s | WebUtilsPro',
    },
    description:
        '50 free online tools for developers: compare Steam prices by country, test regex and APIs, format and validate JSON, build QR codes, optimize AI prompts and more.',
    keywords: [
        'developer tools',
        'regex tester',
        'json to csv',
        'markdown to html',
        'ai error explainer',
        'prompt optimizer',
        'free tools',
        'programming tools',
    ],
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
            { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
            { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        ],
        shortcut: '/favicon-48x48.png',
        apple: '/icon-192.png',
    },
    openGraph: {
        type: 'website',
        locale: 'en_US',
        url: './',
        title: 'WebUtilsPro - Free Online Developer Tools',
        description: '50 free online tools to format, convert, test and debug.',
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
        <html lang="en" className={`${sans.variable} ${display.variable} ${mono.variable}`}>
            <head>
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
                            description: 'Free developer tools for productivity and SEO',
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

                {/* Push Notification Widget */}
                <script src="https://www.webutilspro.com/push-widget.js" data-api-key="pn_224c27fb28fefbbb1366f557b7449ada0bb3fa2e70c56e01c0d196c527848ccf" async></script>
            </head>
            <body>
                <GoogleTagManagerNoScript />

                <SmartErrorBoundary>
                    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-canvas text-ink">
                        <ToasterProvider />
                        <Header />
                        <CommandPalette />
                        <main id="main" className="relative z-10 min-h-screen">
                            {children}
                        </main>
                        <Footer />
                    </div>
                </SmartErrorBoundary>
            </body>
        </html>
    );
}
