'use client';

import { useMemo, useState } from 'react';
import { marked } from 'marked';
import { saveFile } from '@/lib/browser';
import { Choice, Tick } from '@/components/bench/controls';
import { markdownPage, PagePreview } from '@/components/bench/MarkdownPage';
import { InputPane, ResultPane } from '@/components/bench/panes';

const EXAMPLE = `# Bean & Leaf

We open at **7:30**. Pick up your order at the *side door*.

## This week

| Drink | Price |
| --- | ---: |
| Flat white | €3.20 |
| Masala chai | €2.80 |

- [x] New grinder installed
- [ ] Oat milk is back on Friday

> "Best chai in town." [Read the review](https://example.com)

\`\`\`js
const total = 3.2 + 2.8;
\`\`\`
`;

export default function MarkdownConverter() {
    const [text, setText] = useState('');
    const [view, setView] = useState<'preview' | 'html'>('preview');
    const [breaks, setBreaks] = useState(false);
    const html = useMemo(() => (text.trim() ? (marked.parse(text, { gfm: true, breaks }) as string) : ''), [text, breaks]);
    const title = (text.match(/^#\s+(.+)$/m)?.[1] ?? 'Document').replace(/[*_`<>&]/g, '').trim();

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                <Choice label="What to show" options={[['preview', 'Preview'], ['html', 'HTML code']]} value={view} onChange={setView} />
                <Tick checked={breaks} onChange={setBreaks}>Keep every line break</Tick>
            </div>
            <div className="wup-bench">
                <InputPane label="Markdown" value={text} onChange={setText} example={EXAMPLE} accept=".md,.markdown,.txt" placeholder={'# A heading\n\nSome **bold** text and a [link](https://example.com).'} />
                <ResultPane
                    label={view === 'preview' ? 'Preview' : 'HTML'}
                    text={html}
                    fileName="part.html"
                    empty="The finished page appears here as you type."
                    actions={<button type="button" onClick={() => saveFile('page.html', markdownPage(html, title), 'text/html')} className="btn-small">Save as page</button>}
                >
                    {html && view === 'preview' && (
                        <PagePreview page={markdownPage(html, title)} title="Preview" className="min-h-[26rem] flex-1" />
                    )}
                </ResultPane>
            </div>
        </div>
    );
}
