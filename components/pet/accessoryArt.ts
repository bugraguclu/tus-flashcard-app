/**
 * The study pet's medical accessories as pixel art, fitted to each sprite's face. Pure: it returns
 * cells on the sprites' 384 px canvas, which `PetAccessory` draws (and a preview script can render).
 * Each piece is drawn in art pixels 5 px wide, the sprites' own grid, with a dark outline like the
 * sprites have, shading from the top left, and the details a real one has: the stethoscope's ear tips
 * and chest piece, the head mirror's centre hole, the mask's pleats and nose wire.
 *
 * Every piece is symmetric about the face's midline (halfway between the eyes, as wear.py measures them) and drawn on a grid
 * whose middle column sits exactly on it, so it is centred to the pixel on every animal. Every size
 * comes from that animal's own measurements (the eyes' distance, the head's and the neck's widths),
 * so a piece is as big on a small head as on a large one, in proportion.
 *
 * Imports types only, so it runs without the app (see `assets/stopwatch-animals/_pipeline/wear.py`).
 */
import type { PetAccessory } from '../../lib/pets';

export const ART_CANVAS = 384;
export const ART_PIXEL = 5;
const P = ART_PIXEL;

/** A cell of the art-pixel grid: its centre on the canvas, in canvas px, and its colour. */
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
    mask: '#a9d8ec', maskHi: '#d6f0fa', maskLo: '#86bfd8', maskFold: '#6fa9c4', maskTape: '#e8f6fb', maskEdge: '#3f7f9c',
    wire: '#ffffff', loop: '#eef3f6',
    // head band, head mirror, head lamp
    band: '#3b3e48', bandHi: '#5d616d',
    lamp: '#41454f', lampHi: '#6d7380', bulb: '#ffe07a', bulbWarm: '#fff4c2', bulbHot: '#ffffff', glow: 'rgba(255, 228, 120, 0.6)',
    // ID badge on a lanyard
    strap: '#2f9e8f', strapLo: '#1f7268', card: '#ffffff', cardText: '#dbe9f6', cardLo: '#dfe5ea', header: '#2f6fb2', photo: '#9cb6cc', photoHi: '#d7e4ee', text: '#9aa6b2',
} as const;

/** Cells on a grid whose column 0 lies exactly on the face's midline; rows follow the canvas grid. */
class Grid {
    cells = new Map<string, ArtCell>();
    readonly mid: number;
    constructor(mid: number) {
        this.mid = mid;
    }
    /** Puts a cell at column i from the midline, row j (art pixels). */
    put(i: number, j: number, color: string) {
        this.cells.set(`${i},${j}`, [this.mid + i * P, j * P, color]);
    }
    /** The cell and its mirror image across the midline. */
    pair(i: number, j: number, color: string) {
        this.put(i, j, color);
        this.put(-i, j, color);
    }
    has(i: number, j: number) {
        return this.cells.has(`${i},${j}`);
    }
    /** A line of cells between two grid points. */
    line(i0: number, j0: number, i1: number, j1: number, color: string) {
        const steps = Math.max(Math.abs(i1 - i0), Math.abs(j1 - j0), 1);
        for (let s = 0; s <= steps; s += 1) {
            this.put(round(i0 + ((i1 - i0) * s) / steps), round(j0 + ((j1 - j0) * s) / steps), color);
        }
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
    /** A disc of radius r (art pixels) centred on (ci, cj), chrome-shaded from the top left. */
    disc(ci: number, cj: number, r: number, colors: { hi: string; mid: string; lo: string; rim: string }) {
        const n = Math.ceil(r);
        for (let dj = -n; dj <= n; dj += 1) {
            for (let di = -n; di <= n; di += 1) {
                const d = Math.hypot(di, dj);
                if (d > r) continue;
                const lit = di + dj;
                const color = d > r - 1 ? colors.rim : lit < -r * 0.7 ? colors.hi : lit > r * 0.6 ? colors.lo : colors.mid;
                this.put(ci + di, cj + dj, color);
            }
        }
    }
}

/** Rounds half away from zero, so a value and its mirror image round to mirror images. */
const round = (value: number) => Math.sign(value) * Math.round(Math.abs(value));
const g = (value: number) => round(value / P);

/**
 * The face as the accessories use it: its midline, the eyes' distance (the unit every size is taken
 * from) and the head's half width, held to the face where ears, manes and tails widen what was measured.
 */
function frame(face: ArtFace) {
    const gap = face.eyeR - face.eyeL;
    const mid = (face.eyeL + face.eyeR) / 2;
    const side = Math.min(mid - face.sideL, face.sideR - mid, gap * 1.1);
    /** Art pixels for a length of `k` eye distances, never below `min`. */
    const u = (k: number, min = 1) => Math.max(min, Math.round((gap * k) / P));
    return { gap, mid, side, u };
}

/** The neck: where things hang from, under the chin, and how wide it is. */
function neck(face: ArtFace) {
    const { gap } = frame(face);
    return { y: Math.min(face.neckY, face.eyeY + gap * 0.85), w: Math.min(face.neckW, gap * 1.35) };
}

// --- Neck -------------------------------------------------------------------------------------

/** A tube following a quadratic curve, in canvas px relative to the midline. */
function tube(grid: Grid, a: [number, number], c: [number, number], b: [number, number], color: string) {
    const steps = 60;
    for (let s = 0; s <= steps; s += 1) {
        const t = s / steps;
        const x = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0];
        const y = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1];
        grid.put(round(x / P), g(y), color);
    }
}

function stethoscope(face: ArtFace): Grid {
    const { mid } = frame(face);
    const nk = neck(face);
    const half = nk.w * 0.4;
    const top = nk.y - P;
    const yokeY = top + Math.max(P * 3, nk.w * 0.22);
    const grid = new Grid(mid);
    // Worn round the neck: the tubing runs from both shoulders down to the yoke under the chin, then
    // on down the middle to the chest piece.
    const tubing = new Grid(mid);
    for (const side of [-1, 1]) tube(tubing, [side * half, top], [side * half * 0.9, yokeY], [0, yokeY], C.tube);
    const yj = g(yokeY);
    const endJ = yj + Math.max(4, Math.round((nk.w * 0.3) / P));
    for (let j = yj; j <= endJ; j += 1) tubing.put(0, j, C.tube);
    const body = new Set(tubing.cells.keys());
    for (const key of body) {
        const [i, j] = key.split(',').map(Number);
        if (!tubing.has(i, j - 1) && i !== 0) tubing.put(i, j, C.tubeHi);
    }
    tubing.outline(C.tubeLo, body);
    grid.merge(tubing);
    // At each shoulder the chrome ear tube rises up and out, ending in a black ear tip.
    const metal = new Grid(mid);
    const ti = Math.round(half / P);
    const tj = g(top);
    const rise = Math.max(3, Math.round((nk.w * 0.12) / P));
    for (let k = 1; k <= rise; k += 1) metal.pair(ti + Math.floor(k / 2), tj - k, k > rise / 2 ? C.chromeHi : C.chrome);
    metal.outline(C.ink);
    grid.merge(metal);
    const tipI = ti + Math.floor(rise / 2);
    for (const [di, dj] of [[0, 1], [1, 1], [0, 2], [1, 2]]) grid.pair(tipI + di, tj - rise - dj, C.tip);
    // The chest piece: a chrome stem into a bell round a pale diaphragm, catching the light.
    const r = Math.max(3, (nk.w * 0.16) / P);
    const piece = new Grid(mid);
    piece.put(0, endJ + 1, C.chrome);
    const cj = endJ + 1 + Math.ceil(r);
    piece.disc(0, cj, r, { hi: C.chromeHi, mid: C.diaphragm, lo: C.chromeLo, rim: C.chromeLo });
    piece.outline(C.ink);
    grid.merge(piece);
    return grid;
}

function idBadge(face: ArtFace): Grid {
    const { mid } = frame(face);
    const nk = neck(face);
    const half = nk.w * 0.36;
    const top = nk.y - P * 1.5;
    const clipJ = g(top + Math.max(P * 5, nk.w * 0.36));
    const straps = new Grid(mid);
    for (const side of [-1, 1]) {
        straps.line(side * g(half), g(top), side, clipJ, C.strap);
        straps.line(side * (g(half) - 1), g(top), 0, clipJ, C.strap);
    }
    straps.outline(C.strapLo);
    const grid = new Grid(mid);
    grid.merge(straps);
    // The card: a blue header, the photo and two lines of text, in proportion to the face.
    const hw = Math.max(3, Math.round((nk.w * 0.19) / P));
    const j0 = clipJ + 2;
    // Never past the bottom of the canvas, for an animal whose neck sits low.
    const h = Math.max(5, Math.min(Math.round(hw * 2.6), g(ART_CANVAS) - 2 - j0));
    const card = new Grid(mid);
    for (let dj = 0; dj <= h; dj += 1) {
        for (let di = -hw; di <= hw; di += 1) {
            card.put(di, j0 + dj, dj < Math.max(2, Math.round(h * 0.2)) ? C.header : dj === h ? C.cardLo : C.card);
        }
    }
    const pj = j0 + Math.max(2, Math.round(h * 0.2)) + 1;
    const ph = Math.max(2, Math.round(h * 0.35));
    const pw = Math.max(2, Math.round(hw * 0.8));
    for (let dj = 0; dj < ph; dj += 1) for (let di = 0; di < pw; di += 1) card.put(-hw + 1 + di, pj + dj, dj === 0 && di === 1 ? C.photoHi : C.photo);
    for (let di = -hw + pw + 2; di <= hw - 1; di += 1) { card.put(di, pj + 1, C.text); card.put(di, pj + ph - 1, C.text); }
    for (let di = -hw + 1; di <= hw - 1; di += 1) if (pj + ph + 1 < j0 + h) card.put(di, pj + ph + 1, C.text);
    for (let di = -1; di <= 1; di += 1) card.put(di, j0 + 1 > j0 + Math.max(2, Math.round(h * 0.2)) - 1 ? j0 : j0 + 1, C.cardText);
    card.outline(C.ink);
    grid.merge(card);
    // The chrome clip joining the lanyard to the card.
    grid.put(0, j0 - 1, C.chromeHi);
    grid.put(0, j0, C.chrome);
    grid.pair(1, j0 - 1, C.ink);
    return grid;
}

// --- Face -------------------------------------------------------------------------------------

function glasses(face: ArtFace): Grid {
    const { gap, mid, side } = frame(face);
    const grid = new Grid(mid);
    // The lenses are centred on the eyes, mirrored across the midline, sized to the eyes' distance.
    const ex = Math.round(gap / 2 / P);
    const r = Math.max(2.6, Math.min(gap * 0.3, face.eyeSize + P * 1.6) / P);
    const ri = Math.round(r);
    const j = g(face.eyeY);
    for (let dj = -ri; dj <= ri; dj += 1) {
        for (let di = -ri; di <= ri; di += 1) {
            const d = Math.pow(Math.abs(di) / (r + 0.3), 2.6) + Math.pow(Math.abs(dj) / (r * 0.86 + 0.3), 2.6);
            if (d <= 1) grid.pair(ex + di, j + dj, C.lens);
        }
    }
    const glass = new Set(grid.cells.keys());
    grid.outline(C.frame, glass);
    // The frame's top catches the light; a glint across each lens.
    for (const s of [-1, 1]) {
        const ci = s * ex;
        // The light falls on the frame's top just left of the middle (only where the frame is).
        for (let dj = -ri - 1; dj < 0; dj += 1) {
            if (grid.cells.get(`${ci - 1},${j + dj}`)?.[2] === C.frame && !grid.has(ci - 1, j + dj - 1)) { grid.put(ci - 1, j + dj, C.frameHi); break; }
        }
        grid.put(ci - ri + 2, j - 1, C.glint);
        grid.put(ci - ri + 3, j - 2, C.glint);
        grid.put(ci + ri - 2, j + 1, 'rgba(255, 255, 255, 0.55)');
    }
    // A keyhole bridge, and the arms back to the sides of the head.
    const bridgeJ = j - Math.max(1, Math.round(r * 0.35));
    for (let i = 0; i <= ex - ri - 1; i += 1) grid.pair(i, bridgeJ - (i === 0 ? 1 : 0), C.frame);
    const reach = Math.max(1, Math.round(side / P) - ex - ri - 1);
    for (let k = 1; k <= reach; k += 1) grid.pair(ex + ri + k, bridgeJ, C.frame);
    return grid;
}

function surgicalMask(face: ArtFace): Grid {
    const { mid, side, u } = frame(face);
    const grid = new Grid(mid);
    // A pleated surgical mask from the bridge of the nose to under the chin, as wide as the cheeks.
    const w = Math.max(5, Math.min(u(0.66), Math.round((side * 0.9) / P)));
    const top = g(face.eyeY + Math.max(face.eyeSize * 0.8, P * 2) + P);
    const h = Math.max(6, Math.min(u(0.5), g(neck(face).y) - top));
    const body = new Grid(mid);
    // The nose wire lifts the middle of the top edge; the fabric hangs a little lower under the chin.
    const topAt = (di: number) => top + (Math.abs(di) > w * 0.42 ? 1 : 0);
    const bottomAt = (di: number) => top + h - (Math.abs(di) > w * 0.62 ? 1 : 0) - (Math.abs(di) === w ? 1 : 0);
    const folds = [0.34, 0.58, 0.8].map((k) => Math.round(h * k));
    for (let di = -w; di <= w; di += 1) {
        const edge = Math.abs(di) === w;
        // Round the cheeks: the sides turn away from the light and darken.
        const away = Math.abs(di) / w;
        for (let j = topAt(di); j <= bottomAt(di); j += 1) {
            const dj = j - top;
            let color: string = away > 0.78 ? C.maskLo : di < -w * 0.35 && di > -w * 0.78 ? C.maskHi : C.mask;
            if (folds.includes(dj)) color = C.maskFold;
            else if (folds.includes(dj + 1) && !edge) color = C.maskHi;
            if (edge) color = C.maskTape;
            body.put(di, j, color);
        }
    }
    // The nose wire along the lifted middle of the top edge.
    for (let di = -w; di <= w; di += 1) if (Math.abs(di) <= w * 0.42 && Math.abs(di) < w - 1) body.put(di, top, C.wire);
    body.outline(C.maskEdge);
    // Elastic ear loops from the top and bottom corners, round to the sides of the head.
    const reach = Math.max(w + 2, Math.round(side / P) - 1);
    const earJ = g(face.eyeY) + 1;
    const loop = (from: number) => {
        const a: [number, number] = [(w + 1) * P, from * P];
        const b: [number, number] = [reach * P, earJ * P];
        tube(grid, a, [b[0], a[1]], b, C.loop);
        tube(grid, [-a[0], a[1]], [-b[0], a[1]], [-b[0], b[1]], C.loop);
    };
    loop(topAt(w) + 1);
    loop(bottomAt(w) - 1);
    grid.merge(body);
    return grid;
}

// --- Head -------------------------------------------------------------------------------------

/** A band round the forehead, as wide as the head, curving down towards its sides. */
function headBand(grid: Grid, face: ArtFace) {
    const { gap, side } = frame(face);
    const j = g(face.crown + (face.eyeY - face.crown) * 0.45);
    const half = Math.max(4, Math.round((Math.min(side, gap * 1.05) * 0.96) / P));
    for (let di = 0; di <= half; di += 1) {
        const dj = Math.round(Math.pow(di / half, 2) * 2);
        grid.pair(di, j + dj, C.bandHi);
        grid.pair(di, j + dj + 1, C.band);
    }
    return j;
}

function headMirror(face: ArtFace): Grid {
    const { mid, gap } = frame(face);
    const grid = new Grid(mid);
    const j = headBand(grid, face);
    // The concave mirror in the middle of the band: a chrome disc with a darker rim, lit from the top
    // left, and the peep hole at its centre.
    const R = Math.max(3.5, (gap * 0.32) / P);
    const cj = j - Math.round(R) + 2;
    const disc = new Grid(mid);
    disc.disc(0, cj, R, { hi: C.chromeHi, mid: C.chrome, lo: C.chromeLo, rim: C.chromeLo });
    disc.put(0, cj, C.tip);
    disc.put(-Math.round(R * 0.45), cj - Math.round(R * 0.2), C.chromeHi);
    disc.put(-Math.round(R * 0.2), cj - Math.round(R * 0.45), C.chromeHi);
    disc.outline(C.ink);
    grid.merge(disc);
    return grid;
}

function headLamp(face: ArtFace): Grid {
    const { mid, u } = frame(face);
    const grid = new Grid(mid);
    const j = headBand(grid, face);
    // The lamp on the middle of the band: a dark housing round a bright lens, in proportion.
    const hw = Math.max(3, u(0.17, 3));
    const hh = Math.max(3, Math.round(hw * 0.75));
    const cj = j;
    const lamp = new Grid(mid);
    for (let dj = -hh; dj <= hh; dj += 1) {
        for (let di = -hw; di <= hw; di += 1) {
            if (Math.abs(di) === hw && Math.abs(dj) === hh) continue;
            const lr = Math.max(1, hw - 2);
            const lens = Math.pow(di / (lr + 0.4), 2) + Math.pow(dj / (Math.max(1, hh - 1) + 0.4), 2);
            const color = dj === -hh ? C.lampHi : lens <= 0.3 ? C.bulbHot : lens <= 0.65 ? C.bulbWarm : lens <= 1 ? C.bulb : C.lamp;
            lamp.put(di, cj + dj, color);
        }
    }
    lamp.outline(C.ink);
    // A soft halo round it.
    for (const key of [...lamp.cells.keys()]) {
        const [i, jj] = key.split(',').map(Number);
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!lamp.has(i + di, jj + dj) && !grid.has(i + di, jj + dj)) grid.put(i + di, jj + dj, C.glow);
    }
    grid.merge(lamp);
    return grid;
}

function surgicalCap(face: ArtFace): Grid {
    const { mid, gap, side } = frame(face);
    const cap = new Grid(mid);
    // A scrub cap pulled down over the skull to the brow: a full, flat-topped dome as wide as the head,
    // the same shape on every animal and sized from its face, with a turned-up band across the forehead.
    const rim = g(face.eyeY - Math.max(gap * 0.36, face.eyeSize + P * 1.5));
    const widest = Math.max(5, Math.round((Math.min(side, gap * 1.06) * 1.02) / P));
    // It reaches the top of the head, but no higher than a well-proportioned dome (a mane stays outside).
    const topJ = Math.max(g(face.crown) - 1, rim - Math.round(widest * 1.05));
    const tall = rim - topJ;
    const halves: number[] = [];
    for (let j = topJ; j <= rim; j += 1) {
        const t = (rim - j) / (tall + 0.6);
        halves.push(Math.max(2, Math.round(widest * Math.pow(1 - Math.pow(t, 2.6), 1 / 2.6))));
    }
    halves.forEach((half, n) => {
        const j = topJ + n;
        for (let di = -half; di <= half; di += 1) {
            const lit = di < -half * 0.2 && di > -half * 0.8 && j < rim - 3;
            const shade = j >= rim - 1 ? C.capBand : lit ? C.capHi : di > half * 0.6 ? C.capLo : C.cap;
            cap.put(di, j, shade);
        }
    });
    // The band's top edge catches the light; its ends tuck round the sides.
    for (let di = -widest; di <= widest; di += 1) if (cap.has(di, rim - 2)) cap.put(di, rim - 2, C.capHi);
    cap.pair(widest, rim, C.capLo);
    // Gathered folds at the top, where the fabric is drawn together.
    const crownHalf = halves[Math.min(1, halves.length - 1)];
    for (const k of [0.35, 0.72]) {
        const i = Math.max(1, Math.round(crownHalf * k));
        for (let j = topJ + 1; j <= topJ + 2; j += 1) if (cap.has(i, j) && cap.has(-i, j)) cap.pair(i, j, C.capLo);
    }
    // A print of small crosses, mirrored about the middle, on the body of the cap only.
    const plus = (i: number, j: number) => {
        const spots = [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]];
        const inside = spots.every(([di, dj]) => cap.has(i + di * 2, j + dj) && j + dj < rim - 2 && cap.has(-i - di * 2, j + dj));
        if (inside) for (const [di, dj] of spots) cap.pair(i + di, j + dj, C.print);
    };
    for (let j = topJ + 3, row = 0; j <= rim - 4; j += 4, row += 1) {
        for (let i = row % 2 ? 3 : 0; i <= widest - 2; i += 6) plus(i, j);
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
