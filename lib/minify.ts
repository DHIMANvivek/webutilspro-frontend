import { minifyCss } from './minify-css';

export type MinifyKind = 'js' | 'css' | 'html';

/** Terser and html-minifier-terser are the programs build tools use. Each loads when it is first needed. */
export async function minify(kind: MinifyKind, text: string): Promise<string> {
    if (kind === 'css') return minifyCss(text);
    if (kind === 'html') {
        const { minify: html } = await import('html-minifier-terser');
        try {
            return await html(text, { collapseWhitespace: true, conservativeCollapse: false, removeComments: true, removeRedundantAttributes: true, removeScriptTypeAttributes: true, removeStyleLinkTypeAttributes: true, collapseBooleanAttributes: true, minifyJS: true, minifyCSS: (css: string, type?: string) => (type === 'media' ? css.trim() : minifyCss(css, type === 'inline')), useShortDoctype: true });
        } catch (error) {
            throw new Error(`The HTML can't be read here: ${(error as Error).message.replace(/^Parse Error:\s*/, '').split('\n')[0].slice(0, 160)}`);
        }
    }
    const { minify: terser } = await import('terser');
    try {
        return (await terser(text, { compress: { passes: 2 }, mangle: true })).code ?? '';
    } catch (error) {
        const { message, line, col } = error as { message: string; line?: number; col?: number };
        throw new Error(line ? `Line ${line}, column ${(col ?? 0) + 1}: ${message}.` : message);
    }
}
