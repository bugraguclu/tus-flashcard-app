import React from 'react';
import Svg, { Rect } from 'react-native-svg';

/**
 * The study pet's little pixel pictures: a heart when it is petted, a Z while it sleeps and the
 * confetti of a reached goal. An illustration: fixed colours in both themes, in the sprites' style.
 */

const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
const ZED = ['#####', '...#.', '..#..', '.#...', '#####'];

const HEART_FILL = '#f0587a';
const HEART_SHINE = '#ffc2d0';
const ZED_FILL = '#7d89b8';
export const CONFETTI_COLORS = ['#f6c344', '#f0587a', '#5ec2b7', '#8f7ae8', '#6aa8f0'] as const;

function Bitmap({ rows, size, color, shine }: { rows: string[]; size: number; color: string; shine?: string }) {
    const width = rows[0].length;
    const cell = size / Math.max(width, rows.length);
    return (
        <Svg width={width * cell} height={rows.length * cell}>
            {rows.flatMap((row, y) => [...row].map((mark, x) => (mark === '#'
                ? <Rect key={`${x},${y}`} x={x * cell} y={y * cell} width={cell + 0.3} height={cell + 0.3} fill={shine && x === 1 && y === 1 ? shine : color} />
                : null)))}
        </Svg>
    );
}

export function PixelHeart({ size }: { size: number }) {
    return <Bitmap rows={HEART} size={size} color={HEART_FILL} shine={HEART_SHINE} />;
}

export function PixelZed({ size }: { size: number }) {
    return <Bitmap rows={ZED} size={size} color={ZED_FILL} />;
}

export function ConfettiBit({ size, color }: { size: number; color: string }) {
    return (
        <Svg width={size} height={size * 0.6}>
            <Rect x={0} y={0} width={size} height={size * 0.6} fill={color} />
        </Svg>
    );
}
