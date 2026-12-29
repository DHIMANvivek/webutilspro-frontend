'use client';

import { memo } from 'react';
import { countryName, DOTS, place, VIEW } from '@/lib/world';

export interface MapPoint { latitude: number; longitude: number; label: string; colour: string }

interface WorldMapProps {
    label: string;
    /** Colour of a country's dots. */
    colour?: (code: string) => string;
    /** Added to the country's name in the tooltip. */
    note?: (code: string) => string;
    onPick?: (code: string) => void;
    points?: MapPoint[];
    /** Draws a curve between the first two points. */
    line?: boolean;
}

function WorldMap({ label, colour = () => '#4e8579', note, onPick, points = [], line = false }: WorldMapProps) {
    const spots = points.map(({ latitude, longitude }) => place(latitude, longitude));
    const [from, to] = spots;
    const bend = from && to ? Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.22 : 0;

    return (
        <svg viewBox={`${VIEW.left} 0 ${VIEW.width} ${VIEW.height}`} role="img" aria-label={label} className="block w-full">
            <g fill="none" strokeLinecap="round">
                {DOTS.map(([code, path]) => (
                    <g key={code} onClick={onPick && code !== '--' ? () => onPick(code) : undefined} className={onPick && code !== '--' ? 'cursor-pointer' : undefined}>
                        <path d={path} stroke={code === '--' ? '#4e8579' : colour(code)} strokeWidth={VIEW.dot} />
                        <path d={path} stroke="transparent" strokeWidth={VIEW.step * 1.25}>{code !== '--' && <title>{`${countryName(code)}${note ? `: ${note(code)}` : ''}`}</title>}</path>
                    </g>
                ))}
            </g>
            {line && from && to && <path d={`M${from.join(' ')}Q${(from[0] + to[0]) / 2} ${Math.max(6, (from[1] + to[1]) / 2 - bend)} ${to.join(' ')}`} fill="none" stroke="#ffffff" strokeWidth="2" strokeDasharray="5 5" />}
            {spots.map(([x, y], index) => {
                const { label: text, colour: fill } = points[index];
                const left = x > VIEW.left + VIEW.width * 0.75;
                return (
                    <g key={text + index}>
                        <circle cx={x} cy={y} r="8" fill={fill} stroke="#ffffff" strokeWidth="2.5" />
                        <text x={left ? x - 14 : x + 14} y={y + 6} textAnchor={left ? 'end' : 'start'} fontSize="19" fontWeight="700" fill="#ffffff" stroke="#0b3f37" strokeWidth="5" paintOrder="stroke">{text}</text>
                    </g>
                );
            })}
        </svg>
    );
}

export default memo(WorldMap);
