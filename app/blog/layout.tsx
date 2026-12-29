import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Developer Blog',
    description: 'Articles and news for developers, collected by WebUtilsPro.',
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
    return children;
}
