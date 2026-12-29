import { readFile } from '@/lib/article';
import { TOOLS } from '@/lib/tools';

export interface ToolNote {
    /** Where the work happens: in the visitor's browser, or with help from a server. */
    runs: 'device' | 'server';
    /** One sentence below the tool that says what happens to the visitor's data. */
    privacy: string;
    html: string;
}

// One Markdown file per tool, named after its id.
const files = require.context('.', false, /^\.\/[\w-]+\.md$/);

export const TOOL_NOTES: Record<string, ToolNote> = Object.fromEntries(files.keys().map((file) => {
    const { facts, html } = readFile(files(file));
    return [file.slice(2, -3), { runs: facts.runs === 'server' ? 'server' : 'device', privacy: facts.privacy, html }];
}));

for (const { id } of TOOLS) if (!TOOL_NOTES[id]?.privacy) throw new Error(`content/tool-notes/${id}.md is missing, or has no "privacy:" line.`);
