import { readFile } from '@/lib/article';
import { TOOL_NOTES } from '@/content/tool-notes';
import { GUIDES } from '@/content/guides';
import { TOOLS } from '@/lib/tools';

const files = require.context('.', false, /^\.\/[\w-]+\.md$/);

/** These can be used in the texts as {tools}, {device} and {guides}, so that the numbers are always right. */
const NUMBERS: Record<string, number> = {
    tools: TOOLS.length,
    device: Object.values(TOOL_NOTES).filter(({ runs }) => runs === 'device').length,
    guides: GUIDES.length,
};

export function getPage(name: 'about' | 'privacy' | 'terms' | 'disclaimer') {
    const { facts, html } = readFile(files(`./${name}.md`).replace(/\{(\w+)\}/g, (whole, key) => String(NUMBERS[key] ?? whole)));
    return { title: facts.title, description: facts.description, lead: facts.lead, changed: facts.changed, html };
}
