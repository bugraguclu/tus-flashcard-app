import { describe, expect, it } from 'vitest';
import { accessoryArt, ART_CANVAS, type ArtCell } from '../components/pet/accessoryArt';
import { PET_FACE } from '../components/pet/petAssets';
import { PET_WEAR_POINTS } from '../components/pet/petWearPoints';
import { PET_ACCESSORIES, PET_ANIMALS, PET_VERSIONS } from './pets';

const every = PET_ANIMALS.flatMap((animal) => PET_VERSIONS.map((version) => ({
    name: `${animal.id} ${version}`,
    face: { ...PET_FACE[animal.id][version], ...PET_WEAR_POINTS[animal.id][version] },
})));

const ys = (cells: ArtCell[]) => cells.map(([, y]) => y);

describe('the study pet’s accessories', () => {
    it('are measured for every animal and look', () => {
        for (const { name, face } of every) {
            expect(face.crown, name).toBeLessThan(face.eyeY);
            expect(face.skull.length, name).toBeGreaterThan(3);
        }
    });

    it('draw something on the canvas for every animal and look', () => {
        for (const { name, face } of every) {
            for (const { id } of PET_ACCESSORIES) {
                const cells = accessoryArt(id, face);
                expect(cells.length, `${id} on ${name}`).toBeGreaterThan(20);
                for (const [x, y] of cells) {
                    expect(x, `${id} on ${name}`).toBeGreaterThanOrEqual(0);
                    expect(x, `${id} on ${name}`).toBeLessThanOrEqual(ART_CANVAS);
                    expect(y, `${id} on ${name}`).toBeGreaterThanOrEqual(0);
                    expect(y, `${id} on ${name}`).toBeLessThanOrEqual(ART_CANVAS);
                }
            }
        }
    });

    it('sit where they are worn: head things above the eyes, neck things under the chin', () => {
        for (const { name, face } of every) {
            for (const id of ['surgicalCap', 'headMirror', 'headLamp'] as const) {
                expect(Math.max(...ys(accessoryArt(id, face))), `${id} on ${name}`).toBeLessThan(face.eyeY - face.eyeSize / 2);
            }
            for (const id of ['stethoscope', 'idBadge'] as const) {
                expect(Math.min(...ys(accessoryArt(id, face))), `${id} on ${name}`).toBeGreaterThan(face.eyeY + face.eyeSize);
            }
            // The mask starts under the eyes; the glasses' lenses are centred on them.
            expect(Math.min(...ys(accessoryArt('surgicalMask', face))), name).toBeGreaterThan(face.eyeY);
            const glasses = ys(accessoryArt('glasses', face));
            expect(Math.min(...glasses), name).toBeLessThan(face.eyeY);
            expect(Math.max(...glasses), name).toBeGreaterThan(face.eyeY);
        }
    });

    it('are centred on the face: every cell has its mirror image across the midline', () => {
        for (const { name, face } of every) {
            const mid = (face.eyeL + face.eyeR) / 2;
            for (const { id } of PET_ACCESSORIES) {
                const cells = accessoryArt(id, face);
                const at = new Set(cells.map(([x, y]) => `${Math.round((x - mid) * 2)},${y}`));
                const lopsided = cells.filter(([x, y]) => !at.has(`${Math.round((mid - x) * 2)},${y}`));
                expect(lopsided.length, `${id} on ${name}`).toBe(0);
            }
        }
    });

    it('grow and shrink with the animal: a wider neck or head gets a wider piece', () => {
        const width = (cells: ArtCell[]) => Math.max(...cells.map(([x]) => x)) - Math.min(...cells.map(([x]) => x));
        const base = every[0].face;
        for (const id of ['stethoscope', 'idBadge', 'surgicalCap', 'headLamp'] as const) {
            const wide = { ...base, neckW: base.neckW * 1.3, eyeL: base.eyeL - 15, eyeR: base.eyeR + 15, sideL: base.sideL - 30, sideR: base.sideR + 30 };
            expect(width(accessoryArt(id, wide)), id).toBeGreaterThan(width(accessoryArt(id, base)));
        }
    });
});
