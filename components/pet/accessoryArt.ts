/**
 * The study pet's medical accessories as pixel art, fitted to each sprite's face. Pure: it returns
 * cells on the sprites' 384 px canvas, which `PetAccessory` draws (and a preview script can render).
 * Each piece is drawn in art pixels 5 px wide, the sprites' own grid, with a dark outline like the
 * sprites have, shading from the top left, and the details a real one has: the stethoscope's ear tips
 * and chest piece, the head mirror's centre hole, the cap's tie, the mask's pleats and nose wire.
 *
 * Imports types only, so it runs without the app (see `assets/stopwatch-animals/_pipeline/wear.py`).
 */
import type { PetAccessory } from '../../lib/pets';

export const ART_CANVAS = 384;
export const ART_PIXEL = 5;
const P = ART_PIXEL;

/** A cell of the art-pixel grid: its top-left corner on the canvas, in canvas px, and its colour. */
export type ArtCell = [x: number, y: number, color: string];

/** The sprite's landmarks on the 384 px canvas (`PET_FACE` and `PET_WEAR_POINTS` together). */
export interface ArtFace {
    eyeY: number; eyeL: number; eyeR: number; eyeSize: number;
    neckY: number; neckW: number; headW: number;
    crown: number; browL: number; browR: number; sideL: number; sideR: number;
    /** Half widths of the skull from the crown down, every 5 px. */
    skull: readonly number[];
}

/** Fixed illustration colours (the same in both themes, like the sprites). */
const C = {
    ink: '#2b2230',
    // stethoscope: dark tubing, chrome
    tube: '#a3304f', tubeHi: '#d0587a', tubeLo: '#5a1428',
    chrome: '#c9d3de', chromeHi: '#f6f9fc', chromeLo: '#8995a3', diaphragm: '#e3e9f0',
    tip: '#1d1a22',
    // glasses
    frame: '#2e2630', frameHi: '#6a5560', lens: 'rgba(205, 232, 255, 0.30)', glint: '#ffffff',
    // surgical cap: ceil blue with a white cross print
    cap: '#5c9ad6', capHi: '#8fbdea', capLo: '#3f78b5', capBand: '#4a86c4', print: '#e8f3fd',
    // surgical mask
    mask: '#b7e0f0', maskHi: '#dff3fa', maskLo: '#8cc6dc', maskEdge: '#5b98b3', wire: '#f4fafc', loop: '#f2f6f8',
    // head band, head mirror, head lamp
    band: '#3b3e48', bandHi: '#5d616d',
    lamp: '#41454f', lampHi: '#6d7380', bulb: '#ffe07a', bulbWarm: '#fff4c2', bulbHot: '#ffffff', glow: 'rgba(255, 228, 120, 0.6)',
    // ID badge on a lanyard
    strap: '#2f9e8f', strapLo: '#1f7268', card: '#ffffff', cardText: '#dbe9f6', cardLo: '#dfe5ea', header: '#2f6fb2', photo: '#9cb6cc', photoHi: '#d7e4ee', text: '#9aa6b2',
} as const;

class Grid {
    cells = new Map<string, ArtCell>();
    /** Puts a cell at grid column i, row j (art pixels). */
    put(i: number, j: number, color: string) {
        this.cells.set(`${i},${j}`, [i * P, j * P, color]);
    }
    has(i: number, j: number) {
        return this.cells.has(`${i},${j}`);
    }
    /** A line of cells between two grid points. */
    line(i0: number, j0: number, i1: number, j1: number, color: string) {
        const steps = Math.max(Math.abs(i1 - i0), Math.abs(j1 - j0), 1);
        for (let s = 0; s <= steps; s += 1) {
            this.put(Math.round(i0 + ((i1 - i0) * s) / steps), Math.round(j0 + ((j1 - j0) * s) / steps), color);
        }
    }
    /** Stamps a drawing: one string per row, one character per cell, '.' empty. */
    stamp(rows: readonly string[], i0: number, j0: number, palette: Record<string, string>) {
        rows.forEach((row, dj) => [...row].forEach((ch, di) => {
            if (ch !== '.') this.put(i0 + di, j0 + dj, palette[ch]);
        }));
    }
    /** Every empty cell next to a cell of `of` (or any cell) gets the outline colour. */
    outline(color: string, of?: Set<string>) {
        const keys = [...(of ?? this.cells.keys())];
        for (const key of keys) {
            const [i, j] = key.split(',').map(Number);
            for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                if (!this.has(i + di, j + dj)) this.put(i + di, j + dj, color);
            }
        }
    }
    merge(other: Grid) {
        for (const [key, cell] of other.cells) this.cells.set(key, cell);
    }
}

const g = (value: number) => Math.round(value / P);

/** The face as the accessories use it, in grid units, with the head's widths held to the face. */
function frame(face: ArtFace) {
    const gap = face.eyeR - face.eyeL;
    const mid = (face.eyeL + face.eyeR) / 2;
    // Ears, manes and bushy tails can widen what was measured; the face itself is no wider than this.
    const brow = Math.min((face.browR - face.browL) / 2, gap * 1.05, face.headW * 0.5);
    const side = Math.min(mid - face.sideL, face.sideR - mid, gap * 1.1);
    return { gap, mid, brow, side };
}

/** Half the skull's width at canvas row y, no wider than the face allows. */
function skullHalf(face: ArtFace, y: number) {
    const { skull } = face;
    const k = Math.max(0, Math.min(skull.length - 1, Math.round((y - face.crown) / P)));
    return Math.min(skull[k], (face.eyeR - face.eyeL) * 1.1);
}

// --- Neck -------------------------------------------------------------------------------------

/** A tube, one art pixel of colour with a light edge on top, following a quadratic curve. */
function tube(grid: Grid, a: [number, number], c: [number, number], b: [number, number]) {
    const steps = 60;
    for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const x = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0];
        const y = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1];
        grid.put(g(x), g(y), C.tube);
    }
}

const CHEST_PIECE = [
    '..kkkkk..',
    '.kSwwSSk.',
    'kSwddddLk',
    'kSwddddLk',
    'kSdddddLk',
    'kSddddLLk',
    'kLdddLLLk',
    '.kLLLLLk.',
    '..kkkkk..',
];

function stethoscope(face: ArtFace): Grid {
    const { gap, mid } = frame(face);
    const neckW = Math.min(face.neckW, gap * 1.35);
    const neckY = Math.min(face.neckY, face.eyeY + gap * 0.85);
    const half = neckW * 0.42;
    const top = neckY - P * 0.5;
    const drop = Math.max(P * 5, neckW * 0.3);
    const tubes = new Grid();
    // Round the neck under the chin, so it reads as worn and not as braces...
    tube(tubes, [mid - half, top], [mid, top + P * 4], [mid + half, top]);
    // ...then on the left down to the yoke of the ear tubes...
    const yoke: [number, number] = [mid - half - P * 0.5, top + drop];
    tube(tubes, [mid - half, top], [mid - half - P * 1.5, top + drop * 0.5], yoke);
    // ...and on the right down to the chest piece.
    const stem: [number, number] = [mid + half, top + drop + P];
    tube(tubes, [mid + half, top], [mid + half + P * 1.5, top + drop * 0.55], stem);
    const body = new Set(tubes.cells.keys());
    // A light edge along the top of the loop.
    for (const key of body) {
        const [i, j] = key.split(',').map(Number);
        if (!tubes.has(i, j - 1) && !tubes.has(i - 1, j)) tubes.put(i, j, C.tubeHi);
    }
    tubes.outline(C.tubeLo, body);
    const grid = new Grid();
    grid.merge(tubes);
    // The two chrome ear tubes spreading from the yoke, with black ear tips.
    const yi = g(yoke[0]);
    const yj = g(yoke[1]);
    const metal = new Grid();
    metal.put(yi, yj + 1, C.chromeHi);
    for (let d = 2; d <= 5; d += 1) {
        const spread = Math.floor(d / 2);
        metal.put(yi - spread, yj + d, C.chrome);
        metal.put(yi + spread, yj + d, C.chromeLo);
    }
    metal.outline(C.ink);
    grid.merge(metal);
    for (const di of [-3, 3]) {
        grid.put(yi + di, yj + 6, C.tip);
        grid.put(yi + di + (di < 0 ? 1 : -1), yj + 6, C.tip);
        grid.put(yi + di, yj + 7, C.tip);
        grid.put(yi + di + (di < 0 ? 1 : -1), yj + 7, C.tip);
    }
    // The chest piece: a chrome stem into a diaphragm with its rim, catching the light.
    const si = g(stem[0]);
    const sj = g(stem[1]);
    grid.put(si, sj + 1, C.chrome);
    grid.put(si - 1, sj + 1, C.ink);
    grid.put(si + 1, sj + 1, C.ink);
    grid.stamp(CHEST_PIECE, si - 4, sj + 2, { k: C.ink, S: C.chrome, w: C.chromeHi, d: C.diaphragm, L: C.chromeLo });
    return grid;
}

const BADGE = [
    '...kkk...',
    '..kSsSk..',
    '.kkkSkkk.',
    'kbbbbbbbk',
    'kbWWWbbbk',
    'kwwwwwwwk',
    'kwpppwwwk',
    'kwpPpwllk',
    'kwpppwwwk',
    'kwwwwwwwk',
    'kwlllllwk',
    'kLLLLLLLk',
    '.kkkkkkk.',
];

function idBadge(face: ArtFace): Grid {
    const { gap, mid } = frame(face);
    const neckW = Math.min(face.neckW, gap * 1.35);
    const neckY = Math.min(face.neckY, face.eyeY + gap * 0.85);
    const half = neckW * 0.36;
    const top = neckY - P * 1.5;
    const clipJ = g(top + Math.max(P * 6, neckW * 0.38));
    const ci = g(mid);
    const straps = new Grid();
    straps.line(g(mid - half), g(top), ci - 1, clipJ, C.strap);
    straps.line(g(mid - half) + 1, g(top), ci, clipJ, C.strap);
    straps.line(g(mid + half), g(top), ci + 1, clipJ, C.strap);
    straps.line(g(mid + half) - 1, g(top), ci, clipJ, C.strap);
    straps.outline(C.strapLo);
    const grid = new Grid();
    grid.merge(straps);
    grid.stamp(BADGE, ci - 4, clipJ - 1, {
        k: C.ink, S: C.chrome, s: C.chromeHi, b: C.header, W: C.cardText, w: C.card, p: C.photo, P: C.photoHi, l: C.text, L: C.cardLo,
    });
    return grid;
}

// --- Face -------------------------------------------------------------------------------------

function glasses(face: ArtFace): Grid {
    const { gap, side } = frame(face);
    const grid = new Grid();
    const r = Math.max(2.6, Math.min(gap * 0.3, face.eyeSize + P * 1.6) / P);
    const j = g(face.eyeY);
    const lenses: number[] = [];
    for (const x of [face.eyeL, face.eyeR]) {
        const ci = g(x);
        lenses.push(ci);
        // A soft rounded-square lens: tinted glass inside a one-pixel frame.
        const ri = Math.round(r);
        for (let dj = -ri; dj <= ri; dj += 1) {
            for (let di = -ri; di <= ri; di += 1) {
                const d = Math.pow(Math.abs(di) / (r + 0.3), 2.6) + Math.pow(Math.abs(dj) / (r * 0.86 + 0.3), 2.6);
                if (d <= 1) grid.put(ci + di, j + dj, C.lens);
            }
        }
    }
    const glass = new Set(grid.cells.keys());
    grid.outline(C.frame, glass);
    // The frame's top catches the light; a glint across each lens.
    for (const ci of lenses) {
        const ri = Math.round(r);
        grid.put(ci - 1, j - Math.round(r * 0.86) - 1, C.frameHi);
        grid.put(ci - ri + 2, j - 1, C.glint);
        grid.put(ci - ri + 3, j - 2, C.glint);
        grid.put(ci + ri - 2, j + 1, 'rgba(255, 255, 255, 0.55)');
    }
    // A keyhole bridge, and the arms back to the sides of the head.
    const [l, rr] = lenses;
    const ri = Math.round(r);
    const bridgeJ = j - Math.max(1, Math.round(r * 0.35));
    for (let i = l + ri + 1; i <= rr - ri - 1; i += 1) grid.put(i, bridgeJ - (i === Math.round((l + rr) / 2) ? 1 : 0), C.frame);
    const reach = Math.max(1, Math.round(side / P) - Math.round((gap / 2) / P) - ri - 1);
    for (let k = 1; k <= reach; k += 1) {
        grid.put(l - ri - k, bridgeJ, C.frame);
        grid.put(rr + ri + k, bridgeJ, C.frame);
    }
    return grid;
}

function surgicalMask(face: ArtFace): Grid {
    const { gap, mid, side } = frame(face);
    const grid = new Grid();
    const ci = g(mid);
    const w = Math.max(5, Math.round((gap * 0.6) / P));
    const top = g(face.eyeY + Math.max(face.eyeSize, P * 2) + P * 1.2);
    const h = Math.max(5, Math.min(Math.round((gap * 0.46) / P), g(face.neckY) - top - 1));
    const body = new Grid();
    for (let dj = 0; dj <= h; dj += 1) {
        // The mask is a little narrower at the top (over the nose) and rounds off at the chin.
        const inset = dj === 0 ? 1 : dj === h ? 2 : dj === h - 1 ? 1 : 0;
        for (let di = -w + inset; di <= w - inset; di += 1) {
            const pleat = dj > 0 && dj < h && dj % 2 === 0;
            const shade = dj >= h - 1 ? C.maskLo : di < -w + 2 + inset ? C.maskHi : pleat ? C.maskLo : C.mask;
            body.put(ci + di, top + dj, shade);
        }
    }
    // The nose wire along the top.
    for (let di = -w + 2; di <= w - 2; di += 1) body.put(ci + di, top, C.wire);
    body.outline(C.maskEdge);
    // Ear loops from the corners to the sides of the head, at the eye line.
    const reachL = g(mid - side) + 1;
    const reachR = g(mid + side) - 1;
    const earJ = g(face.eyeY) + 1;
    grid.line(ci - w - 1, top, reachL, earJ, C.loop);
    grid.line(ci - w - 1, top + h, reachL, earJ, C.loop);
    grid.line(ci + w + 1, top, reachR, earJ, C.loop);
    grid.line(ci + w + 1, top + h, reachR, earJ, C.loop);
    grid.merge(body);
    return grid;
}

// --- Head -------------------------------------------------------------------------------------

/** Where a band round the forehead runs, and how far it reaches. */
function bandRow(face: ArtFace) {
    const { mid, gap, side } = frame(face);
    const y = face.crown + (face.eyeY - face.crown) * 0.45;
    return { j: g(y), ci: g(mid), half: Math.max(4, g(Math.min(side, gap * 1.05) * 0.96)) };
}

/** A band round the forehead, curving down towards the sides of the head. */
function headBand(grid: Grid, face: ArtFace) {
    const { j, ci, half } = bandRow(face);
    for (let di = -half; di <= half; di += 1) {
        const dj = Math.round(Math.pow(Math.abs(di) / half, 2) * 2);
        grid.put(ci + di, j + dj, C.bandHi);
        grid.put(ci + di, j + dj + 1, C.band);
    }
    return { j, ci };
}

function headMirror(face: ArtFace): Grid {
    const grid = new Grid();
    const { j, ci: mi } = headBand(grid, face);
    const { gap } = frame(face);
    // The concave mirror on the band, a little to the left: a chrome disc with a darker rim, lit from
    // the top left, and the peep hole in the middle.
    const R = Math.max(4.5, Math.min(6.5, gap / P / 3.2));
    const ci = mi - Math.round(gap / P / 6);
    const cj = j - Math.round(R) + 2;
    const disc = new Grid();
    const r = Math.ceil(R);
    for (let dj = -r; dj <= r; dj += 1) {
        for (let di = -r; di <= r; di += 1) {
            const d = Math.hypot(di, dj);
            if (d > R) continue;
            const lit = di + dj;
            const color = d > R - 1 ? C.chromeLo : lit < -R * 0.7 ? C.chromeHi : lit > R * 0.6 ? C.chromeLo : C.chrome;
            disc.put(ci + di, cj + dj, color);
        }
    }
    disc.put(ci, cj, C.tip);
    disc.put(ci - Math.round(R * 0.45), cj - Math.round(R * 0.2), C.chromeHi);
    disc.put(ci - Math.round(R * 0.2), cj - Math.round(R * 0.45), C.chromeHi);
    disc.outline(C.ink);
    grid.merge(disc);
    return grid;
}

const LAMP = [
    '.kkkkkkk.',
    'kHHHHHHHk',
    'kDDDDDDDk',
    'kDyYYYyDk',
    'kDYWWWYDk',
    'kDyYYYyDk',
    'kDDDDDDDk',
    '.kkkkkkk.',
];

function headLamp(face: ArtFace): Grid {
    const grid = new Grid();
    const { j, ci } = headBand(grid, face);
    const top = j - 4;
    // A soft halo round the lamp, then the lamp itself on the middle of the band.
    for (let dj = -1; dj <= 8; dj += 1) {
        for (let di = -1; di <= 9; di += 1) {
            const ring = dj === -1 || dj === 8 || di === -1 || di === 9;
            const corner = (dj === -1 || dj === 8) && (di === -1 || di === 9);
            if (ring && !corner) grid.put(ci - 4 + di, top + dj, C.glow);
        }
    }
    grid.stamp(LAMP, ci - 4, top, { k: C.ink, H: C.lampHi, D: C.lamp, y: C.bulb, Y: C.bulbWarm, W: C.bulbHot });
    return grid;
}

function surgicalCap(face: ArtFace): Grid {
    const cap = new Grid();
    const ci = g(frame(face).mid);
    // It fits the skull from just above the crown down over the upper forehead, one art pixel proud
    // of the head like fabric, with a folded band at the rim.
    const rim = g(face.crown + (face.eyeY - face.crown) * 0.44);
    const topJ = g(face.crown) - 1;
    const { gap, side } = frame(face);
    const rx = Math.min(side, gap * 1.05) * 0.96;
    const ry = (rim - topJ + 0.6) * P;
    let widest = 0;
    for (let j = topJ; j <= rim; j += 1) {
        // A dome: round over the crown, as wide as the head at the rim.
        const t = Math.min(1, ((rim + 0.6) * P - j * P) / ry);
        const half = Math.max(2, Math.round((rx * Math.sqrt(1 - t * t)) / P));
        widest = Math.max(widest, half);
        for (let di = -half; di <= half; di += 1) {
            const lit = di < -half * 0.3 && j < rim - 3;
            const shade = j >= rim - 1 ? C.capBand : lit ? C.capHi : di > half * 0.55 ? C.capLo : C.cap;
            cap.put(ci + di, j, shade);
        }
    }
    // The band's lighter fold.
    for (let di = -widest; di <= widest; di += 1) if (cap.has(ci + di, rim - 2)) cap.put(ci + di, rim - 1, C.capHi);
    // A print of little white crosses, staggered.
    for (let j = topJ + 2; j <= rim - 4; j += 4) {
        const row = (j - topJ - 2) / 4;
        for (let i = ci - widest + 2 + (row % 2 ? 3 : 0); i <= ci + widest - 2; i += 6) {
            const inside = [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]].every(([di, dj]) => cap.has(i + di * 2, j + dj * 2));
            if (!inside) continue;
            for (const [di, dj] of [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]]) cap.put(i + di, j + dj, C.print);
        }
    }
    // The tie at the back, peeking out on the right under the band.
    const ti = ci + g(skullHalf(face, rim * P));
    for (const [di, dj, color] of [[0, 0, C.capLo], [1, 1, C.cap], [1, 2, C.capLo], [2, 2, C.cap], [2, 3, C.capLo], [0, 1, C.cap], [0, 2, C.capLo]] as const) {
        cap.put(ti + di, rim + dj, color);
    }
    cap.outline(C.ink);
    return cap;
}

const DRAW: Record<PetAccessory, (face: ArtFace) => Grid> = {
    stethoscope,
    idBadge,
    glasses,
    surgicalMask,
    surgicalCap,
    headMirror,
    headLamp,
};

/** The accessory's cells over a sprite with these landmarks. */
export function accessoryArt(accessory: PetAccessory, face: ArtFace): ArtCell[] {
    return [...DRAW[accessory](face).cells.values()];
}
