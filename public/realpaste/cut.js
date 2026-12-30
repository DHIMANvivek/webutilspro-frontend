// Cuts the main object out of a photo, on the visitor's own device. See README.md in this folder.
/* global ort */
'use strict';

const RUNTIME = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
const FILES = {
    script: ['ort.wasm.min.js', 'sha384-6hgW9I+eQKl5CrHLstudPd4L3E2eTYHm+qNKvf4pI+RZnfBJILOHAiaalHV+trgG', 'text/javascript'],
    mjs: ['ort-wasm-simd-threaded.mjs', 'sha384-SyfqCcawqO3udRV2twBwYuuR4Wh7Nj/yfAxyfN6UltDOh5VTrJH4aT9HfEvthS02', 'text/javascript'],
    wasm: ['ort-wasm-simd-threaded.wasm', 'sha384-t24pimTffN4djMKJaYLDupLzilNBHTgwqbjacQNJObCC4RrMH4UjfZgDkwHEU04k', 'application/wasm'],
};
const MODEL = '/realpaste/u2netp-half.onnx';
/** The model always looks at a square of this size. */
const N = 320;
/** Longest side of the finished picture. */
const MAX = 1600;
/** Longest side of the picture that sharpens the edges. */
const EDGE = 720;

let model;

/** The checksum makes sure that nobody has swapped the file. */
async function load([name, integrity, type]) {
    const answer = await fetch(RUNTIME + name, { integrity, mode: 'cors', credentials: 'omit' });
    if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
    return URL.createObjectURL(new Blob([await answer.arrayBuffer()], { type }));
}

function ready() {
    model ??= (async () => {
        const [script, mjs, wasm] = await Promise.all([load(FILES.script), load(FILES.mjs), load(FILES.wasm)]);
        importScripts(script);
        ort.env.wasm.wasmPaths = { mjs, wasm };
        ort.env.wasm.numThreads = 1;
        return ort.InferenceSession.create(MODEL);
    })().catch((error) => { model = undefined; throw error; });
    return model;
}

/** Shows one part of the picture to the model. Every number that comes back says how sure it is, from 0 to 1. */
async function look(session, picture, box) {
    const canvas = new OffscreenCanvas(N, N);
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    pen.drawImage(picture, box.x, box.y, box.w, box.h, 0, 0, N, N);
    const { data } = pen.getImageData(0, 0, N, N);
    const input = new Float32Array(3 * N * N);
    const mean = [0.485, 0.456, 0.406];
    const spread = [0.229, 0.224, 0.225];
    let light = 1;
    for (let i = 0; i < data.length; i += 4) light = Math.max(light, data[i], data[i + 1], data[i + 2]);
    for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) input[c * N * N + i] = (data[i * 4 + c] / light - mean[c]) / spread[c];
    const result = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, N, N]) });
    return result[session.outputNames[0]].data;
}

/** The frame around everything the model is sure about, with some air. Null when there is nothing. */
function frame(mask, box, picture, air) {
    let left = N, top = N, right = -1, bottom = -1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (mask[y * N + x] > 0.5) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
    }
    if (right - left < 4 || bottom - top < 4) return null;
    const side = Math.max((right - left) * box.w, (bottom - top) * box.h) / N * air;
    const x = Math.max(0, box.x + left * box.w / N - side);
    const y = Math.max(0, box.y + top * box.h / N - side);
    return {
        x, y,
        w: Math.min(picture.width, box.x + (right + 1) * box.w / N + side) - x,
        h: Math.min(picture.height, box.y + (bottom + 1) * box.h / N + side) - y,
    };
}

/** Average of the numbers around each one. */
function blur(from, w, h, r) {
    const half = new Float32Array(w * h);
    const to = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
        let sum = 0;
        const row = y * w;
        for (let x = 0; x <= Math.min(r, w - 1); x++) sum += from[row + x];
        for (let x = 0; x < w; x++) {
            half[row + x] = sum / (Math.min(w - 1, x + r) - Math.max(0, x - r) + 1);
            if (x + r + 1 < w) sum += from[row + x + r + 1];
            if (x - r >= 0) sum -= from[row + x - r];
        }
    }
    for (let x = 0; x < w; x++) {
        let sum = 0;
        for (let y = 0; y <= Math.min(r, h - 1); y++) sum += half[y * w + x];
        for (let y = 0; y < h; y++) {
            to[y * w + x] = sum / (Math.min(h - 1, y + r) - Math.max(0, y - r) + 1);
            if (y + r + 1 < h) sum += half[(y + r + 1) * w + x];
            if (y - r >= 0) sum -= half[(y - r) * w + x];
        }
    }
    return to;
}

/** Pulls the soft edge of the mask onto the real edges in the photo ("guided filter", He and others, 2010). */
function sharpen(mask, grey, w, h) {
    const r = Math.max(2, Math.round(Math.max(w, h) / 90));
    const times = (a, b) => a.map((value, i) => value * b[i]);
    const meanG = blur(grey, w, h, r);
    const meanM = blur(mask, w, h, r);
    const both = blur(times(grey, mask), w, h, r);
    const square = blur(times(grey, grey), w, h, r);
    const slope = new Float32Array(w * h);
    const shift = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
        slope[i] = (both[i] - meanG[i] * meanM[i]) / (square[i] - meanG[i] * meanG[i] + 0.0004);
        shift[i] = meanM[i] - slope[i] * meanG[i];
    }
    const a = blur(slope, w, h, r);
    const b = blur(shift, w, h, r);
    return grey.map((value, i) => a[i] * value + b[i]);
}

async function cut(blob) {
    const session = await ready();
    const picture = await createImageBitmap(blob);
    const whole = { x: 0, y: 0, w: picture.width, h: picture.height };
    let mask = await look(session, picture, whole);
    let box = whole;
    const near = frame(mask, whole, picture, 0.12);
    if (!near) return null;
    // A second, closer look gives finer edges. It must agree with the first one about where the object is.
    if (near.w * near.h < whole.w * whole.h * 0.75) {
        const closer = await look(session, picture, near);
        let agree = 0, sure = 0;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
            const fx = Math.min(N - 1, Math.floor((near.x + (x + 0.5) * near.w / N) / whole.w * N));
            const fy = Math.min(N - 1, Math.floor((near.y + (y + 0.5) * near.h / N) / whole.h * N));
            if (mask[fy * N + fx] > 0.5) { sure++; if (closer[y * N + x] > 0.5) agree++; }
        }
        if (agree > sure * 0.8) { mask = closer; box = near; }
    }

    const scale = Math.min(1, MAX / Math.max(box.w, box.h));
    const w = Math.max(1, Math.round(box.w * scale));
    const h = Math.max(1, Math.round(box.h * scale));

    const small = Math.min(1, EDGE / Math.max(w, h));
    const sw = Math.max(1, Math.round(w * small));
    const sh = Math.max(1, Math.round(h * small));
    const rough = new OffscreenCanvas(N, N);
    const dots = new ImageData(N, N);
    for (let i = 0; i < N * N; i++) { dots.data[i * 4] = Math.round(mask[i] * 255); dots.data[i * 4 + 3] = 255; }
    rough.getContext('2d').putImageData(dots, 0, 0);
    const desk = new OffscreenCanvas(sw, sh);
    const pen = desk.getContext('2d', { willReadFrequently: true });
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(rough, 0, 0, sw, sh);
    const soft = pen.getImageData(0, 0, sw, sh).data;
    pen.drawImage(picture, box.x, box.y, box.w, box.h, 0, 0, sw, sh);
    const photo = pen.getImageData(0, 0, sw, sh).data;
    const level = new Float32Array(sw * sh);
    const grey = new Float32Array(sw * sh);
    for (let i = 0; i < sw * sh; i++) {
        level[i] = soft[i * 4] / 255;
        grey[i] = (photo[i * 4] * 0.299 + photo[i * 4 + 1] * 0.587 + photo[i * 4 + 2] * 0.114) / 255;
    }
    const fine = sharpen(level, grey, sw, sh);

    const alpha = new ImageData(sw, sh);
    let left = sw, top = sh, right = -1, bottom = -1;
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
        const i = y * sw + x;
        const t = Math.min(1, Math.max(0, (fine[i] - 0.25) / 0.5));
        const value = Math.round(t * t * (3 - 2 * t) * 255);
        alpha.data[i * 4 + 3] = value;
        if (value > 24) {
            if (x < left) left = x;
            if (x > right) right = x;
            if (y < top) top = y;
            if (y > bottom) bottom = y;
        }
    }
    if (right < left) return null;
    pen.putImageData(alpha, 0, 0);

    // Only the object stays, without the empty space around it.
    const trim = { x: Math.max(0, left - 2) / small, y: Math.max(0, top - 2) / small, w: Math.min(sw, right - left + 5) / small, h: Math.min(sh, bottom - top + 5) / small };
    const out = new OffscreenCanvas(Math.max(1, Math.round(trim.w)), Math.max(1, Math.round(trim.h)));
    const brush = out.getContext('2d');
    brush.imageSmoothingQuality = 'high';
    brush.drawImage(desk, -trim.x, -trim.y, w, h);
    brush.globalCompositeOperation = 'source-in';
    brush.drawImage(picture, box.x, box.y, box.w, box.h, -trim.x, -trim.y, w, h);
    picture.close();
    return { blob: await out.convertToBlob({ type: 'image/png' }), width: out.width, height: out.height };
}

self.onmessage = async ({ data }) => {
    try {
        if (data.blob) self.postMessage({ id: data.id, result: await cut(data.blob) });
        else { await ready(); self.postMessage({ id: data.id, result: true }); }
    } catch (error) {
        self.postMessage({ id: data.id, error: String(error?.message ?? error) });
    }
};
