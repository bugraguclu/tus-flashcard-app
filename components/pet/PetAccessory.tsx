import React from 'react';
import Svg, { Path } from 'react-native-svg';
import type { PetAccessory as PetAccessoryId } from '../../lib/pets';
import type { PetFace } from './petAssets';

/** The sprites are drawn on a 384 px canvas in art pixels about 5 px wide; accessories use the same grid. */
const CANVAS = 384;
const P = 5;

type Cell = [x: number, y: number, color: string];

/** Pixel-art palette of the accessories (an illustration: fixed colours in both themes). */
const INK = '#2f2a3a';
const STEEL = '#c7d0da';
const STEEL_DARK = '#8a96a3';
const TUBE = '#3d5a73';
const TUBE_LIGHT = '#5b7c97';
const LENS = '#ffffff';
const CAP = '#4fb3a9';
const CAP_DARK = '#2f857c';
const CAP_LIGHT = '#7fd1c8';
const PAPER = '#fbfbf7';
const CROSS = '#e0475b';

const snap = (value: number) => Math.round(value / P) * P;

/** Cells of the art-pixel grid, keyed so later colours paint over earlier ones. */
class Grid {
    cells = new Map<string, Cell>();
    put(x: number, y: number, color: string) {
        const gx = snap(x);
        const gy = snap(y);
        this.cells.set(`${gx},${gy}`, [gx, gy, color]);
    }
    /** A ring of one art pixel around (cx, cy). */
    ring(cx: number, cy: number, r: number, color: string, fill?: string) {
        for (let y = cy - r - P; y <= cy + r + P; y += P) {
            for (let x = cx - r - P; x <= cx + r + P; x += P) {
                const d = Math.hypot(snap(x) - cx, snap(y) - cy);
                if (fill && d < r - P * 0.5) this.put(x, y, fill);
                else if (d <= r + P * 0.5 && d >= r - P * 0.5) this.put(x, y, color);
            }
        }
    }
    /** A line of art pixels from a to b, `width` cells thick. */
    line(ax: number, ay: number, bx: number, by: number, color: string, width = 1) {
        const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (P * 0.5)));
        for (let i = 0; i <= steps; i += 1) {
            const x = ax + ((bx - ax) * i) / steps;
            const y = ay + ((by - ay) * i) / steps;
            // Thicker lines grow across the line's direction, so a steep tube is as wide as a flat one.
            const steep = Math.abs(by - ay) > Math.abs(bx - ax);
            for (let w = 0; w < width; w += 1) this.put(steep ? x + w * P : x, steep ? y : y + w * P, color);
        }
    }
    /** A quadratic curve a → b bending towards c. */
    curve(ax: number, ay: number, cx: number, cy: number, bx: number, by: number, color: string, width = 1) {
        const steps = 40;
        let px = ax;
        let py = ay;
        for (let i = 1; i <= steps; i += 1) {
            const t = i / steps;
            const x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * cx + t * t * bx;
            const y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * cy + t * t * by;
            this.line(px, py, x, y, color, width);
            px = x;
            py = y;
        }
    }
    /** The part of an ellipse above y = cy, filled, with a one-pixel outline. */
    dome(cx: number, cy: number, rx: number, ry: number, fill: string, outline: string) {
        for (let y = cy - ry - P; y <= cy; y += P) {
            for (let x = cx - rx - P; x <= cx + rx + P; x += P) {
                const gx = snap(x) - cx;
                const gy = snap(y) - cy;
                const d = (gx * gx) / (rx * rx) + (gy * gy) / (ry * ry);
                if (d <= 1) this.put(x, y, fill);
            }
        }
        // Outline: any filled cell with an empty neighbour above or beside it.
        const filled = new Set([...this.cells.values()].filter((c) => c[2] === fill).map((c) => `${c[0]},${c[1]}`));
        for (const key of filled) {
            const [x, y] = key.split(',').map(Number);
            if (!filled.has(`${x},${y - P}`) || !filled.has(`${x - P},${y}`) || !filled.has(`${x + P},${y}`)) this.put(x, y, outline);
        }
    }
}

function stethoscope(face: PetFace): Grid {
    const g = new Grid();
    // The neck as measured, held to the face: a bushy tail or wide arms can make the measured neck
    // too low and too wide, so it hangs from under the eyes, centred between them.
    const cx = (face.eyeL + face.eyeR) / 2;
    const gap = face.eyeR - face.eyeL;
    const neckY = Math.min(face.neckY, face.eyeY + gap * 0.85);
    const neckW = Math.min(face.neckW, gap * 1.35);
    const half = neckW * 0.42;
    const top = neckY - P;
    const low = neckY + neckW * 0.3;
    // The tube round the neck: a U from both shoulders to the middle of the chest, two pixels thick.
    for (const side of [-1, 1]) {
        g.curve(cx + side * half, top, cx + side * half * 0.85, low, cx + side * P, low, TUBE, 2);
        g.curve(cx + side * (half - P), top, cx + side * (half - P) * 0.85, low - P, cx + side * P * 2, low - P, TUBE_LIGHT);
        // The earpieces, tipped up over the shoulders.
        g.line(cx + side * half, top - P * 2, cx + side * half, top, STEEL_DARK);
        g.put(cx + side * half, top - P * 3, INK);
    }
    // One tube down from the U to the chest piece.
    const chestX = cx + neckW * 0.26;
    const chestY = low + neckW * 0.4;
    g.curve(cx, low + P, cx + neckW * 0.3, low + P * 2, chestX, chestY - P * 3, TUBE, 2);
    g.ring(chestX, chestY, P * 2.5, STEEL_DARK, STEEL);
    g.put(chestX - P, chestY - P, LENS);
    return g;
}

/**
 * The head as the accessories use it: centred between the eyes and no wider than the eyes allow,
 * since ear tufts, manes and tails can widen the measured head past the face.
 */
function head(face: PetFace) {
    const gap = face.eyeR - face.eyeL;
    return { cx: (face.eyeL + face.eyeR) / 2, w: Math.min(face.headW, gap * 2.4) };
}

function glasses(face: PetFace): Grid {
    const g = new Grid();
    const gap = face.eyeR - face.eyeL;
    const r = Math.max(P * 2, Math.min(gap * 0.34, head(face).w * 0.13));
    const y = face.eyeY;
    for (const x of [face.eyeL, face.eyeR]) {
        g.ring(x, y, r, INK);
        g.put(x - r * 0.45, y - r * 0.45, LENS);
    }
    // Bridge and the arms to the sides of the head.
    g.line(face.eyeL + r, y - P * 0.5, face.eyeR - r, y - P * 0.5, INK);
    const { cx, w } = head(face);
    const side = w * 0.46;
    g.line(face.eyeL - r, y - P * 0.5, Math.min(face.eyeL - r, cx - side), y - P * 0.5, INK);
    g.line(face.eyeR + r, y - P * 0.5, Math.max(face.eyeR + r, cx + side), y - P * 0.5, INK);
    return g;
}

function headMirror(face: PetFace): Grid {
    const g = new Grid();
    const { cx, w: headW } = head(face);
    const bandY = face.headTop + (face.eyeY - face.headTop) * 0.3;
    const half = headW * 0.38;
    g.line(cx - half, bandY, cx + half, bandY, INK);
    const r = Math.max(P * 2.4, headW * 0.1);
    g.ring(cx, bandY - P, r, STEEL_DARK, STEEL);
    g.ring(cx, bandY - P, r * 0.45, LENS);
    g.put(cx, bandY - P, INK);
    return g;
}

function surgicalCap(face: PetFace): Grid {
    const g = new Grid();
    const { cx, w: headW } = head(face);
    // The cap covers the crown down to halfway to the eyes, round like the head under it.
    const edge = face.headTop + (face.eyeY - face.headTop) * 0.55;
    const rx = headW * 0.38;
    const ry = edge - face.headTop + P * 5;
    g.dome(cx, edge, rx, ry, CAP, CAP_DARK);
    // The folded rim along the edge, and a few light dots of the print.
    g.line(cx - rx + P, edge - P, cx + rx - P, edge - P, CAP_DARK);
    g.line(cx - rx + P * 2, edge - P * 2, cx + rx - P * 2, edge - P * 2, CAP_LIGHT);
    for (const [dx, dy] of [[-0.45, 0.5], [0, 0.72], [0.4, 0.45], [-0.15, 0.35], [0.22, 0.62]]) {
        g.put(cx + rx * dx, edge - ry * dy, CAP_LIGHT);
    }
    return g;
}

function nurseCap(face: PetFace): Grid {
    const g = new Grid();
    const { cx, w: headW } = head(face);
    // A folded paper cap perched on the crown, wider at the top, with a red cross.
    const base = face.headTop + P * 3;
    const w = Math.max(P * 7, headW * 0.27);
    const h = P * 7;
    for (let y = base - h; y <= base; y += P) {
        const inset = ((y - (base - h)) / h) * P * 2;
        for (let x = cx - w + inset; x <= cx + w - inset; x += P) g.put(x, y, PAPER);
        g.put(cx - w + inset, y, STEEL_DARK);
        g.put(cx + w - inset, y, STEEL_DARK);
    }
    g.line(cx - w + P * 2, base, cx + w - P * 2, base, STEEL_DARK);
    g.line(cx - w, base - h, cx + w, base - h, STEEL_DARK);
    g.line(cx - w + P, base - h + P * 2, cx + w - P, base - h + P * 2, STEEL);
    const cy = base - h / 2 + P;
    g.line(cx - P * 1.5, cy, cx + P * 1.5, cy, CROSS);
    g.line(cx, cy - P * 1.5, cx, cy + P * 1.5, CROSS);
    return g;
}

const DRAW: Record<PetAccessoryId, (face: PetFace) => Grid> = {
    stethoscope,
    glasses,
    headMirror,
    surgicalCap,
    nurseCap,
};

/** Per face (the generated constants, so identity is stable) and accessory: one path per colour. */
const drawn = new WeakMap<PetFace, Map<PetAccessoryId, [color: string, d: string][]>>();

function paths(accessory: PetAccessoryId, face: PetFace): [string, string][] {
    let byAccessory = drawn.get(face);
    if (!byAccessory) drawn.set(face, byAccessory = new Map());
    let result = byAccessory.get(accessory);
    if (!result) {
        const byColor = new Map<string, string[]>();
        for (const [x, y, color] of DRAW[accessory](face).cells.values()) {
            // Each cell a square a hair larger than the grid, so neighbours never show a seam.
            const list = byColor.get(color) ?? [];
            list.push(`M${x - P / 2} ${y - P / 2}h${P + 0.5}v${P + 0.5}h${-(P + 0.5)}z`);
            byColor.set(color, list);
        }
        result = [...byColor].map(([color, cells]) => [color, cells.join('')]);
        byAccessory.set(accessory, result);
    }
    return result;
}

/** A medical accessory drawn in art pixels over a pet sprite of `size` points: a handful of paths. */
function PetAccessory({ accessory, face, size }: { accessory: PetAccessoryId; face: PetFace; size: number }) {
    return (
        <Svg
            width={size}
            height={size}
            viewBox={`0 0 ${CANVAS} ${CANVAS}`}
            style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}
        >
            {paths(accessory, face).map(([color, d]) => <Path key={color} d={d} fill={color} />)}
        </Svg>
    );
}

export default React.memo(PetAccessory);
