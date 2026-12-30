async function toPng(blob: Blob) {
    if (blob.type === 'image/png') return blob;
    const picture = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = picture.width;
    canvas.height = picture.height;
    canvas.getContext('2d')!.drawImage(picture, 0, 0);
    picture.close();
    return new Promise<Blob>((resolve, reject) => { canvas.toBlob((png) => (png ? resolve(png) : reject(new Error('No picture'))), 'image/png'); });
}

/** Browsers only take PNG pictures. The promise goes in as it is, because Safari wants the answer to the click at once. */
export async function copyPicture(blob: Blob) {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(blob) })]);
}

/** On a phone the share menu is the way into the photos. Elsewhere it is a normal download. */
export async function keepFile(blob: Blob, name: string, phone: boolean) {
    const file = new File([blob], name, { type: blob.type });
    if (phone && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; } catch (error) { if ((error as Error).name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
