import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Contact',
    description: 'Get in touch with WebUtilsPro to report a problem, suggest a tool or ask a question.',
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
    return children;
}
