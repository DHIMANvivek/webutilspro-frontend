// Gets the text out of PDF pages. Everything runs in the browser.
import type { PDFDocumentProxy } from 'pdfjs-dist';

const VERSION = '5.4.530'; // The same as in package.json and public/pdfjs.
const EXTRAS = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${VERSION}`;

type Library = typeof import('pdfjs-dist');
let library: Promise<Library> | undefined;

/** Loaded from this site as it is, because bundlers trip over it. */
const loadLibrary = () => (library ??= (import(/* webpackIgnore: true */ '/pdfjs/pdf.min.mjs' as string) as Promise<Library>).then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
    return pdfjs;
}).catch((error) => { library = undefined; throw error; }));

export async function openPdf(data: ArrayBuffer, password?: string): Promise<PDFDocumentProxy> {
    const pdfjs = await loadLibrary();
    // The extra files are only fetched for PDFs that need them, such as Japanese ones or scans in JPEG 2000.
    return pdfjs.getDocument({ data, password, cMapUrl: `${EXTRAS}/cmaps/`, cMapPacked: true, standardFontDataUrl: `${EXTRAS}/standard_fonts/`, wasmUrl: `${EXTRAS}/wasm/`, isEvalSupported: false }).promise;
}

export interface TextPiece { str: string; hasEOL: boolean; transform: number[]; width: number; height: number; }

/** Puts the pieces of a page back into lines, with an empty line where the page leaves a gap. */
export function layOut(pieces: TextPiece[]) {
    let text = '';
    let last: { y: number; end: number; size: number } | null = null;
    for (const { str, transform, width, height, hasEOL } of pieces) {
        const [x, y] = [transform[4], transform[5]];
        const size = height || Math.hypot(transform[2], transform[3]) || 10;
        if (str.trim()) {
            if (last) {
                const drop = Math.abs(last.y - y);
                if (drop > size * 0.6) {
                    text = text.replace(/[ \t]+$/, '');
                    if (!text.endsWith('\n')) text += '\n';
                    if (drop > Math.max(size, last.size) * 1.9 || y > last.y + size) text = `${text.replace(/\n+$/, '')}\n\n`;
                } else if (x - last.end > size * 1.5) text += '\t';
                else if (x - last.end > size * 0.2 && !/\s$/.test(text)) text += ' ';
            }
            last = { y, end: x + width, size };
            text += str;
        } else if (str && !/\s$/.test(text)) text += ' ';
        if (hasEOL && !text.endsWith('\n')) text = `${text.replace(/[ \t]+$/, '')}\n`;
    }
    return text.replace(/\n{3,}/g, '\n\n').trim();
}

/** Turns printed lines back into running paragraphs, and puts words cut at a line end together again. */
export const flow = (text: string) => text
    .split(/\n{2,}/)
    .map((block) => {
        const lines = block.split('\n').map((line) => line.trim());
        const longest = Math.max(...lines.map((line) => line.length));
        return lines.reduce((all, line, index) => {
            if (!index) return line;
            const before = lines[index - 1];
            // A short line that ends a sentence, a list item or a table row keeps its own line.
            if ((before.length < longest * 0.6 && /[.!?:;]$/.test(before)) || /^([•▪◦*–-]\s|\d{1,3}[.)]\s)/.test(line) || /\t/.test(before + line)) return `${all}\n${line}`;
            if (/\p{L}-$/u.test(before) && /^\p{Ll}/u.test(line)) return all.slice(0, -1) + line;
            return `${all} ${line}`;
        }, '');
    })
    .join('\n\n');

export async function readPage(pdf: PDFDocumentProxy, number: number) {
    const page = await pdf.getPage(number);
    const content = await page.getTextContent();
    page.cleanup();
    // Some PDFs, Chrome's among them, store look-alike radicals (⽇) in place of the usual Chinese and Japanese characters (日).
    return layOut(content.items.filter((item) => 'str' in item) as unknown as TextPiece[]).replace(/[\u2F00-\u2FD5]/g, (sign) => sign.normalize('NFKC'));
}

/** Draws a page large enough for text recognition: about 200 dots per inch, but never a gigantic picture. */
export async function drawPage(pdf: PDFDocumentProxy, number: number) {
    const page = await pdf.getPage(number);
    const plain = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(200 / 72, 3500 / Math.max(plain.width, plain.height)) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise;
    page.cleanup();
    return canvas;
}

export const OCR_LANGUAGES: [string, string][] = [
    ['eng', 'English'], ['ara', 'Arabic'], ['ben', 'Bengali'], ['bul', 'Bulgarian'], ['chi_sim', 'Chinese (simplified)'], ['chi_tra', 'Chinese (traditional)'], ['ces', 'Czech'], ['dan', 'Danish'], ['nld', 'Dutch'], ['fin', 'Finnish'], ['fra', 'French'], ['deu', 'German'], ['ell', 'Greek'], ['guj', 'Gujarati'], ['heb', 'Hebrew'], ['hin', 'Hindi'], ['hun', 'Hungarian'], ['ind', 'Indonesian'], ['ita', 'Italian'], ['jpn', 'Japanese'], ['kor', 'Korean'], ['mar', 'Marathi'], ['nor', 'Norwegian'], ['fas', 'Persian'], ['pol', 'Polish'], ['por', 'Portuguese'], ['ron', 'Romanian'], ['rus', 'Russian'], ['spa', 'Spanish'], ['swe', 'Swedish'], ['tam', 'Tamil'], ['tel', 'Telugu'], ['tha', 'Thai'], ['tur', 'Turkish'], ['ukr', 'Ukrainian'], ['urd', 'Urdu'], ['vie', 'Vietnamese'],
];
