import HandoffReceiver from '@/components/HandoffReceiver';

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <HandoffReceiver />
            {children}
        </>
    );
}
