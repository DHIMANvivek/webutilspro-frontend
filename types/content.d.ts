/** Webpack collects every file in a folder. Used for the Markdown files in content/. */
declare namespace NodeJS {
    interface Require {
        context(folder: string, deep: boolean, pattern: RegExp): { keys(): string[]; (file: string): string };
    }
}
