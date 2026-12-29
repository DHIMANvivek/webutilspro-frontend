// Turns the Markdown files in content/ into the HTML of tool pages and guides.
import { Marked } from 'marked';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const slug = (text: string) => text.toLowerCase().replace(/<[^>]+>|&[a-z#\d]+;/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

/**
 * A bar chart, written like this:
 *   ```bars
 *   Time for one search, in milliseconds
 *   Without an index | 495 ms
 *   With an index | 0.19 ms | yes
 *   ```
 * The first number of the second column sets the length. A third column marks the bar that matters.
 */
function bars(source: string) {
    const [title, ...lines] = source.trim().split('\n');
    const rows = lines.map((line) => line.split('|').map((part) => part.trim()));
    const size = (value: string) => Number(value.replace(/,/g, '').match(/\d+(?:\.\d+)?/)?.[0] ?? 0);
    const longest = Math.max(...rows.map(([, value]) => size(value)));
    return `<figure class="wup-bars"><figcaption>${escape(title)}</figcaption><dl>${rows.map(([name, value, marked]) => `<div><dt>${escape(name)}</dt><dd><span class="wup-bar${marked ? ' is-marked' : ''}" style="--size:${(size(value) / longest).toFixed(4)}"></span><span>${escape(value)}</span></dd></div>`).join('')}</dl></figure>`;
}

/**
 * Pictures side by side, one per line: file and size, heading, text, and a description if the heading and text don't say what is seen.
 *   ```pictures
 *   /guides/before.png 640x480 | Before | 120 KB
 *   /guides/after.png 640x480 | After | 40 KB | The same photo, slightly softer
 *   ```
 * "pictures mat" puts them on the green mat, "pictures three" in three columns.
 */
function pictures(source: string, looks: string[]) {
    return `<div class="wup-pictures${looks.map((look) => ` is-${escape(look)}`).join('')}">${source.trim().split('\n').map((line) => {
        const [picture, heading, text = '', seen = ''] = line.split('|').map((part) => part.trim());
        const [file, size] = picture.split(' ');
        const [width, height] = size.split('x');
        return `<figure><img src="${escape(file)}" width="${width}" height="${height}" alt="${escape(seen)}" loading="lazy" decoding="async"><figcaption><strong>${escape(heading)}</strong> ${escape(text)}</figcaption></figure>`;
    }).join('')}</div>`;
}

/** Lets a long name inside a table wrap after _ - . and /, so that the table fits on a phone. */
const breakable = (cell: string) => cell.replace(/<code>([^<]{18,})<\/code>/g, (_, code: string) => `<code>${code.replace(/([_\-./])(?=\w)/g, '$1<wbr>')}</code>`);

const reader = new Marked({
    gfm: true,
    renderer: {
        heading: (text, level) => `<h${level} id="${slug(text)}">${text}</h${level}>`,
        code: (code, info) => {
            const [kind, ...looks] = (info ?? '').split(' ');
            if (kind === 'bars') return bars(code);
            if (kind === 'pictures') return pictures(code, looks);
            return `<pre tabindex="0"><code>${escape(code)}</code></pre>`;
        },
        table: (head, body) => `<div class="wup-scroll" tabindex="0"><table class="wup-table"><thead>${head}</thead><tbody>${body}</tbody></table></div>`,
        tablecell: (content, { header, align }) => `<${header ? 'th scope="col"' : 'td'}${align === 'right' ? ' class="num"' : ''}>${breakable(content)}</${header ? 'th' : 'td'}>`,
        link: (href, _title, text) => (/^https?:/.test(href) ? `<a href="${escape(href)}" target="_blank" rel="noopener">${text}</a>` : `<a href="${escape(href)}">${text}</a>`),
    },
});

/** Splits a file into the "name: value" lines at its top and the text below the first line of three dashes. */
export function readFile(source: string) {
    const [top, ...rest] = source.replace(/\r\n/g, '\n').split('\n---\n');
    const facts: Record<string, string> = {};
    for (const line of top.split('\n')) {
        const at = line.indexOf(':');
        if (at > 0) facts[line.slice(0, at).trim()] = line.slice(at + 1).trim();
    }
    const text = rest.join('\n---\n').trim();
    return { facts, text, html: reader.parse(text) as string };
}
