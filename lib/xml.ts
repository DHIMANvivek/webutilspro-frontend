import { XMLBuilder, XMLParser, XMLValidator } from 'fast-xml-parser';

const TOKEN = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^[>]*(?:\[[\s\S]*?\]\s*)?>|<\/?(?:[^>"']|"[^"]*"|'[^']*')+>|[^<]+/gi;

/** The parser's messages, said in a way that names the fix. */
function explain(message: string, source: string) {
    if (/^char '&'/.test(message)) return 'A single & has to be written as &amp;';
    if (/^Invalid space after '<'/.test(message)) return 'A < inside text has to be written as &lt;';
    if (/^Multiple possible root/.test(message)) return 'There is a second outer element. XML allows only one, with everything else inside it';
    const attribute = message.match(/^Attribute '(.+)' is without value/)?.[1];
    if (attribute) return new RegExp(`\\b${attribute.replace(/\W/g, '\\$&')}\\s*=\\s*[^\\s"']`).test(source) ? `The value of ${attribute} needs quotes` : `${attribute} has no value. XML needs one, such as ${attribute}="${attribute}"`;
    const tags = message.match(/^Expected closing tag '(.+)' \(opened in line (\d+).*instead of closing tag '(.+)'/);
    if (tags) return `</${tags[3]}> doesn't fit. <${tags[1]}> from line ${tags[2]} has to be closed first${tags[1].toLowerCase() === tags[3].toLowerCase() ? ', with the same capitals' : ''}`;
    return message.replace(/\.$/, '');
}

/** Rules the parser above doesn't know, such as a second outer element without text. Every browser has a strict parser built in. */
function strictProblem(xml: string) {
    if (typeof DOMParser === 'undefined') return;
    const errors = new DOMParser().parseFromString(xml, 'application/xml').getElementsByTagName('parsererror');
    const report = Array.from(errors).find((item) => /xhtml|parsererror/.test(item.namespaceURI ?? ''))?.textContent ?? '';
    // Chrome and Safari: "error on line 1 at column 5: Extra content …". Firefox: "XML Parsing Error: junk after … Line Number 1, Column 5:".
    const message = report.match(/column \d+: (.+)/)?.[1] ?? report.match(/XML Parsing Error: (.+)/)?.[1];
    // A prefix without a declaration is common in pieces of a larger document, and the piece can still be formatted.
    if (!message || /prefix/i.test(message)) return;
    const line = Number(report.match(/line (?:number )?(\d+)/i)?.[1] ?? 1);
    const entity = (xml.split('\n')[line - 1] ?? '').match(/&(?!(?:amp|lt|gt|quot|apos);|#)[\w.-]+;/)?.[0];
    if (/entity/i.test(message) && entity) return `Line ${line}: XML doesn't know ${entity}. Write the character itself, or its number, such as &#160; for a fixed space.`;
    if (/extra content|junk after/i.test(message)) return `Line ${line}: The outer element has already been closed. XML allows only one, with everything else inside it.`;
    if (/declaration/i.test(message)) return `Line ${line}: The line that starts with <?xml has to be the very first thing in the document.`;
    if (/invalid char|not well-formed/i.test(message) && /[\0-\x08\x0B\x0C\x0E-\x1F]/.test(xml.split('\n')[line - 1] ?? '')) return `Line ${line}: There is an invisible control character that XML doesn't allow. Delete the line and type it again.`;
    return `Line ${line}: ${message.trim().replace(/\.$/, '')}.`;
}

export function checkXml(xml: string) {
    const text = xml.trim();
    const result = XMLValidator.validate(text, { allowBooleanAttributes: false });
    if (result !== true) throw new Error(`Line ${result.err.line}: ${explain(result.err.msg, text.split('\n')[result.err.line - 1] ?? '')}.`);
    const problem = strictProblem(text);
    if (problem) throw new Error(problem);
}

const isOpen = (token: string) => /^<[^!?/]/.test(token) && !token.endsWith('/>');
const isClose = (token: string) => token.startsWith('</');
const isMarkup = (token: string) => token.startsWith('<') && !token.startsWith('<![CDATA[');

/**
 * Indents XML without touching what is inside it: comments, CDATA and attribute text stay as they are,
 * and elements that mix words with tags are kept on one line, because spaces there are part of the text.
 */
export function formatXml(xml: string, indent = '  ') {
    checkXml(xml);
    const tokens = (xml.trim().match(TOKEN) ?? []).filter((token) => token.trim());
    const lines: string[] = [];
    let depth = 0;

    /** The index of the closing tag for an opening tag, and whether real text sits directly inside. */
    const span = (start: number) => {
        let level = 0;
        let hasText = false;
        for (let i = start; i < tokens.length; i++) {
            if (isOpen(tokens[i])) level++;
            else if (isClose(tokens[i]) && --level === 0) return { end: i, hasText };
            else if (level === 1 && !isMarkup(tokens[i])) hasText = true;
        }
        return { end: start, hasText };
    };

    const raw = xml.trim();
    let from = 0;
    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        const at = raw.indexOf(token, from);
        from = at + token.length;
        if (isClose(token)) {
            depth--;
            lines.push(indent.repeat(depth) + token);
        } else if (isOpen(token)) {
            const { end, hasText } = span(i);
            if (hasText || end === i + 1) {
                // Copy the whole element straight from the source, spaces included.
                let to = from;
                for (let j = i + 1; j <= end; j++) to = raw.indexOf(tokens[j], to) + tokens[j].length;
                lines.push(indent.repeat(depth) + raw.slice(at, to));
                from = to;
                i = end;
            } else {
                lines.push(indent.repeat(depth) + token);
                depth++;
            }
        } else {
            lines.push(indent.repeat(depth) + token.trim());
        }
    }
    return lines.join('\n');
}

/** Removes the spaces between tags and the comments. Text inside elements is left alone. */
export function minifyXml(xml: string) {
    checkXml(xml);
    return (xml.trim().match(TOKEN) ?? []).filter((token) => token.trim() && !token.startsWith('<!--')).join('');
}

const OPTIONS = { ignoreAttributes: false, attributeNamePrefix: '@', textNodeName: '#text' };

export function xmlToJson(xml: string, readNumbers: boolean) {
    checkXml(xml);
    const parser = new XMLParser({ ...OPTIONS, parseTagValue: readNumbers, parseAttributeValue: readNumbers });
    const { '?xml': _declaration, ...data } = parser.parse(xml);
    return JSON.stringify(data, null, 2);
}

export function jsonToXml(data: unknown) {
    const isList = Array.isArray(data);
    const keys = isList ? [] : Object.keys(data ?? {});
    // XML needs exactly one outer element.
    const wrapped = isList ? { root: { item: data } } : keys.length === 1 && !Array.isArray((data as Record<string, unknown>)[keys[0]]) ? data : { root: data };
    return new XMLBuilder({ ...OPTIONS, format: true, indentBy: '  ', suppressEmptyNode: true }).build(wrapped).trim();
}
