export type ImageType = 'image/jpeg' | 'image/png' | 'image/webp';

export const EXTENSIONS: Record<ImageType, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const TYPE_NAMES: Record<ImageType, string> = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WebP' };

export interface Picture {
    source: CanvasImageSource;
    width: number;
    height: number;
}

/** Opens anything the browser can show: JPG, PNG, WebP, AVIF, GIF (first frame), SVG and BMP. */
export async function openPicture(file: Blob): Promise<Picture> {
    if (file.type !== 'image/svg+xml') {
        try {
            // Turns photos the right way up, using the note the camera left in the file.
            const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
            return { source: bitmap, width: bitmap.width, height: bitmap.height };
        } catch {
            // Try it as a normal picture below.
        }
    }
    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        // An SVG without a size of its own still needs one here.
        return { source: image, width: image.naturalWidth || 1024, height: image.naturalHeight || 1024 };
    } catch {
        throw new Error('This browser can\'t open the file. iPhone photos (HEIC) only open in Safari, camera RAW files don\'t open at all.');
    } finally {
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
    }
}

/** The size that fits into a square of `limit` pixels. Pictures are never made bigger. */
export function fit(width: number, height: number, limit: number) {
    const scale = limit ? Math.min(1, limit / Math.max(width, height)) : 1;
    return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function draw(picture: Picture, limit: number, type: ImageType): HTMLCanvasElement {
    const { width, height } = fit(picture.width, picture.height, limit);
    let source: CanvasImageSource = picture.source;
    let from = { width: picture.width, height: picture.height };
    // Halving step by step keeps fine lines smooth. One big jump would skip pixels.
    while (from.width / 2 > width) {
        const half = document.createElement('canvas');
        half.width = Math.max(1, Math.round(from.width / 2));
        half.height = Math.max(1, Math.round(from.height / 2));
        const pen = half.getContext('2d')!;
        pen.imageSmoothingQuality = 'high';
        pen.drawImage(source, 0, 0, half.width, half.height);
        source = half;
        from = { width: half.width, height: half.height };
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const pen = canvas.getContext('2d');
    if (!pen) throw new Error('The picture is too large for this browser. Choose a smaller size.');
    if (type === 'image/jpeg') {
        // JPG has no transparency. Without this, see-through parts turn black.
        pen.fillStyle = '#fff';
        pen.fillRect(0, 0, width, height);
    }
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(source, 0, 0, width, height);
    return canvas;
}

export async function encode(canvas: HTMLCanvasElement, type: ImageType, quality: number): Promise<Blob> {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    if (!blob) throw new Error('The picture is too large for this browser. Choose a smaller size.');
    // Safari hands back a PNG when it can't write WebP.
    if (blob.type !== type) throw new Error(`This browser can't save ${TYPE_NAMES[type]}. Choose JPG or PNG.`);
    return blob;
}

/** Finds the best quality that stays under `target` bytes. Shrinks the picture when quality alone isn't enough. */
export async function encodeUnder(picture: Picture, type: ImageType, target: number, limit: number): Promise<{ blob: Blob; width: number; height: number }> {
    let size = limit || Math.max(picture.width, picture.height);
    for (let round = 0; round < 8; round++) {
        const canvas = draw(picture, size, type);
        let low = 0.3, high = 0.95, best: Blob | null = null;
        for (let i = 0; i < 7; i++) {
            const quality = (low + high) / 2;
            const blob = await encode(canvas, type, quality);
            if (blob.size <= target) { best = blob; low = quality; } else high = quality;
        }
        if (best) return { blob: best, width: canvas.width, height: canvas.height };
        size = Math.round(Math.max(canvas.width, canvas.height) * 0.75);
    }
    throw new Error('That size is too small for this picture. Allow a little more.');
}

export const rename = (name: string, type: ImageType) => `${name.replace(/\.[^.]+$/, '') || 'picture'}.${EXTENSIONS[type]}`;
