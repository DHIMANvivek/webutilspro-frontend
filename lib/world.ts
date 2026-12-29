// A world map made of dots. Every dot belongs to one country, so no borders are drawn.
// Made from Natural Earth outlines (public domain) in the Equal Earth projection.
import map from './world-dots.json';

const ROW = (map.step * Math.sqrt(3)) / 2;
export const VIEW = { left: map.left, width: map.width, height: map.height, dot: map.step * 0.77, step: map.step };

/** For each country code a path of zero-length lines, which round line ends turn into dots. */
export const DOTS: [string, string][] = Object.entries(map.cells).map(([code, rows]) => [code, rows.split(' ').map((part) => {
    const [row, runs] = part.split(':');
    const y = (Number(row) * ROW + map.step / 2).toFixed(1);
    return runs.split(',').map((run) => {
        const [from, to = from] = run.split('-').map(Number);
        return Array.from({ length: to - from + 1 }, (_, index) => `M${((from + index + (Number(row) % 2 ? 1 : 0.5)) * map.step).toFixed(1)} ${y}h0`).join('');
    }).join('');
}).join('')]);

const [A1, A2, A3, A4] = [1.340264, -0.081106, 0.000893, 0.003796];
const RAD = Math.PI / 180;

/** Where a place lies on the map. */
export function place(latitude: number, longitude: number): [number, number] {
    const lambda = ((((longitude - map.rotate + 540) % 360) + 360) % 360 - 180) * RAD;
    const l = Math.asin((Math.sqrt(3) / 2) * Math.sin(latitude * RAD));
    const l2 = l * l;
    const l6 = l2 ** 3;
    return [
        map.x + (map.scale * lambda * Math.cos(l)) / ((Math.sqrt(3) / 2) * (A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2))),
        map.y - map.scale * l * (A1 + A2 * l2 + l6 * (A3 + A4 * l2)),
    ];
}

/** Distance over the ground in kilometres. */
export function distance([lat1, lon1]: [number, number], [lat2, lon2]: [number, number]) {
    const h = Math.sin(((lat2 - lat1) * RAD) / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(((lon2 - lon1) * RAD) / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const names = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
const OWN: Record<string, string> = { HK: 'Hong Kong', MO: 'Macao', PS: 'Palestine', CI: 'Ivory Coast', CD: 'DR Congo', CG: 'Congo', MM: 'Myanmar', TR: 'Türkiye', VA: 'Vatican City' };
export const countryName = (code: string) => OWN[code] ?? names?.of(code) ?? code;
