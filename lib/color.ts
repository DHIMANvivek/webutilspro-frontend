export type Rgb = [number, number, number];

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

/** Reads #abc, #aabbcc, rgb(...), hsl(...) and oklch(...). Returns null for anything else. */
export function parseColor(text: string): Rgb | null {
    const input = text.trim().toLowerCase();
    const hex = input.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/)?.[1];
    if (hex) {
        const full = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex;
        return [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16)) as Rgb;
    }
    const call = input.match(/^(rgb|hsl|oklch)a?\(([^)]+)\)$/);
    if (!call) return named(input);
    const parts = call[2].split(/[\s,/]+/).filter(Boolean).slice(0, 3);
    const numbers = parts.map(parseFloat);
    if (numbers.length !== 3 || numbers.some(Number.isNaN)) return null;
    const [a, b, c] = numbers;
    if (call[1] === 'rgb') return numbers.map((n, i) => Math.round(clamp(parts[i].endsWith('%') ? n * 2.55 : n, 0, 255))) as Rgb;
    if (call[1] === 'hsl') return hslToRgb(a, clamp(b, 0, 100), clamp(c, 0, 100));
    return oklchToRgb(parts[0].endsWith('%') ? a / 100 : a, parts[1].endsWith('%') ? (b / 100) * 0.4 : b, c);
}

/** Names such as "tomato" or "teal". The browser knows them all, so there is no list here. */
function named(input: string): Rgb | null {
    if (typeof document === 'undefined' || !/^[a-z]{3,20}$/.test(input) || input === 'currentcolor') return null;
    const pen = document.createElement('canvas').getContext('2d');
    if (!pen) return null;
    // An unknown name leaves the old value in place. Two different ones tell "unknown" from a colour that happens to be the same.
    const read = (before: string) => { pen.fillStyle = before; pen.fillStyle = input; return String(pen.fillStyle); };
    const found = read('#000000');
    return found === read('#ffffff') && /^#[0-9a-f]{6}$/.test(found) ? parseColor(found) : null;
}

export const toHex = (rgb: Rgb) => `#${rgb.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`;

export function hslToRgb(h: number, s: number, l: number): Rgb {
    const hue = ((h % 360) + 360) % 360;
    const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
    const channel = (n: number) => {
        const k = (n + hue / 30) % 12;
        return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    };
    return [channel(0), channel(8), channel(4)];
}

export function rgbToHsl(rgb: Rgb): [number, number, number] {
    const [r, g, b] = rgb.map((n) => n / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    const l = (max + min) / 2;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    const h = d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [Math.round((h * 60 + 360) % 360), Math.round(s * 100), Math.round(l * 100)];
}

const toLinear = (n: number) => { const c = n / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const fromLinear = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** Lightness 0 to 1, chroma, and hue in degrees. Equal steps look equal, unlike HSL. */
export function rgbToOklch(rgb: Rgb): [number, number, number] {
    const [r, g, b] = rgb.map(toLinear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const C = Math.hypot(A, B);
    return [L, C, C < 0.0005 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

function oklchToLinear(L: number, C: number, H: number) {
    const a = C * Math.cos((H * Math.PI) / 180), b = C * Math.sin((H * Math.PI) / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

/** Colours a screen can't show lose chroma until they fit, so the hue stays the same. */
export function oklchToRgb(L: number, C: number, H: number): Rgb {
    const fits = (chroma: number) => oklchToLinear(L, chroma, H).every((n) => n >= -0.0001 && n <= 1.0001);
    let chroma = C;
    if (!fits(C)) {
        let low = 0;
        for (let i = 0; i < 20; i++) {
            const middle = (low + chroma) / 2;
            if (fits(middle)) low = middle; else chroma = middle;
        }
        chroma = low;
    }
    const rgb = oklchToLinear(L, chroma, H).map((n) => Math.round(clamp(fromLinear(clamp(n)), 0, 255))) as Rgb;
    // Rounding can tint a grey by one step. Keep greys grey.
    return C < 0.0005 ? [rgb[1], rgb[1], rgb[1]] : rgb;
}

const luminance = (rgb: Rgb) => { const [r, g, b] = rgb.map(toLinear); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: Rgb, b: Rgb) {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
}

/** The closest shade of `color` that reaches `target` against `other`, keeping its hue. Null when none does. */
export function nearestPassing(color: Rgb, other: Rgb, target: number): Rgb | null {
    if (contrast(color, other) >= target) return color;
    const [L, C, H] = rgbToOklch(color);
    const at = (lightness: number) => oklchToRgb(lightness, C, H);
    const found = [0, 1].flatMap((end) => {
        if (contrast(at(end), other) < target) return [];
        let near = L, far = end;
        for (let i = 0; i < 24; i++) {
            const middle = (near + far) / 2;
            if (contrast(at(middle), other) >= target) far = middle; else near = middle;
        }
        return [{ rgb: at(far), distance: Math.abs(far - L) }];
    });
    return found.sort((a, b) => a.distance - b.distance)[0]?.rgb ?? null;
}

/** 11 shades from one colour, 50 to 950, with the colour itself at the step it is closest to. */
const STEPS: [number, number][] = [[50, 0.975], [100, 0.945], [200, 0.89], [300, 0.815], [400, 0.72], [500, 0.63], [600, 0.545], [700, 0.465], [800, 0.39], [900, 0.325], [950, 0.24]];
export function shades(color: Rgb): { step: number; rgb: Rgb; isBase: boolean }[] {
    const [L, C, H] = rgbToOklch(color);
    const base = STEPS.reduce((best, step) => (Math.abs(step[1] - L) < Math.abs(best[1] - L) ? step : best))[0];
    // Very light and very dark shades look better with less colour in them.
    const peak = Math.max(C, 0.0001);
    return STEPS.map(([step, lightness]) => ({
        step,
        isBase: step === base,
        rgb: step === base ? color : oklchToRgb(lightness, peak * Math.min(1, 1.15 - Math.abs(lightness - 0.6) * 1.9), H),
    }));
}
