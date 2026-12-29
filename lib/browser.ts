// Small helpers for things only a browser can do.

export async function copyText(text: string) {
    try {
        await navigator.clipboard.writeText(text);
    } catch {
        // Some browsers refuse the clipboard API, for example inside another page's frame.
        const field = document.createElement('textarea');
        field.value = text;
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.append(field);
        field.select();
        document.execCommand('copy');
        field.remove();
    }
}

export function saveFile(name: string, data: BlobPart, type = 'text/plain;charset=utf-8') {
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function formatBytes(bytes: number) {
    if (bytes < 1000) return `${bytes} ${bytes === 1 ? 'byte' : 'bytes'}`;
    if (bytes < 1_000_000) return `${(bytes / 1000).toFixed(bytes < 10_000 ? 2 : 1)} KB`;
    return `${(bytes / 1_000_000).toFixed(2)} MB`;
}

export const byteLength = (text: string) => new TextEncoder().encode(text).length;

/** Size after gzip, the way a web server would send it. */
export async function gzipSize(text: string) {
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
    return (await new Response(stream).arrayBuffer()).byteLength;
}
