import dynamic from 'next/dynamic';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

const RealPaste = dynamic(() => import('@/components/tools/RealPaste'), { ssr: false, loading: () => <p className="py-10 text-mat-text">Setting up…</p> });

export const metadata = genMeta({
    title: 'RealPaste: Copy Real Things, Paste on Your PC',
    description: 'Point your phone at an object, a page or a photo, flick it up, and paste it on your computer. Send files between phones and computers. No app, no account.',
    canonical: '/tools/realpaste',
});

/** Takes the secret out of the address before any other script on the page can read it. */
const HIDE = 'var m=/^#([\\w-]{22})$/.exec(location.hash);if(m){window.realpaste=m[1];history.replaceState(history.state,"",location.pathname+location.search)}';

export default function Page() {
    return (
        <>
            <script dangerouslySetInnerHTML={{ __html: HIDE }} />
            <ToolLayout
                id="realpaste"
                title="RealPaste"
                description="Copy a real thing with your phone and paste it on your computer. No app, no account, no cable."
                related={['image-compressor', 'pdf-extractor', 'qr-code-generator']}
            >
                <RealPaste />
            </ToolLayout>
        </>
    );
}
