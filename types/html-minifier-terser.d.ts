declare module 'html-minifier-terser' {
    /** Only what this site uses. */
    export function minify(html: string, options?: Record<string, unknown>): Promise<string>;
}
