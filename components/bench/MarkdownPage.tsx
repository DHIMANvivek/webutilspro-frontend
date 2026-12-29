'use client';

import { useMemo } from 'react';
import { marked } from 'marked';

const PAGE_STYLE = `body{font:17px/1.65 system-ui,sans-serif;max-width:44rem;margin:2rem auto;padding:0 1.25rem;color:#11201c}h1,h2,h3{line-height:1.2;margin:2rem 0 .75rem}h1:first-child{margin-top:0}a{color:#0b4f44}code{background:#e2eae6;border-radius:4px;padding:.1em .35em;font-size:.9em}pre{background:#11201c;color:#e6f0ec;border-radius:8px;padding:1rem;overflow:auto}pre code{background:none;padding:0}blockquote{margin:1.25rem 0;padding-left:1rem;border-left:4px solid #ffcc1a}table{border-collapse:collapse}th,td{border-bottom:1px solid #d0dad5;padding:.5rem .75rem;text-align:left}img{max-width:100%}li:has(>input){list-style:none;margin-left:-1.4rem}`;

/** A complete, styled page around HTML made from Markdown. */
export const markdownPage = (html: string, title: string) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>${PAGE_STYLE}</style>
</head>
<body>
${html}</body>
</html>
`;

/** Shows a page. The empty sandbox means that scripts inside it can't run. */
export const PagePreview = ({ page, title, className = '' }: { page: string; title: string; className?: string }) => <iframe sandbox="" srcDoc={page} title={title} className={`w-full bg-white ${className}`} />;

export default function MarkdownPage({ markdown, title, className }: { markdown: string; title: string; className?: string }) {
    const page = useMemo(() => markdownPage(marked.parse(markdown, { gfm: true }) as string, title), [markdown, title]);
    return <PagePreview page={page} title={title} className={className} />;
}
