import McpTester from '@/components/tools/McpTester';
import ToolLayout from '@/components/ToolLayout';
import { generateMetadata as genMeta } from '@/lib/seo';

export const metadata = genMeta({
    title: 'MCP Tool Tester - Test Model Context Protocol Servers',
    description: 'Connect to a remote MCP server by its address, list its tools, resources and prompts, run a tool from a form, and read every message.',
    canonical: '/tools/mcp-tester',
});

export default function Page() {
    return (
        <ToolLayout
            id="mcp-tester"
            title="MCP Tool Tester"
            description="Enter the address of a Model Context Protocol server to list its tools and run them from a form."
            related={['api-playground', 'ai-error-explainer', 'prompt-optimizer']}
        >
            <McpTester />
        </ToolLayout>
    );
}
