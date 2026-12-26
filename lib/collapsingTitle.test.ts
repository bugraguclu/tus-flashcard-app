import { describe, expect, it } from 'vitest';
import { LARGE_TITLE_DEFAULT_HEIGHT, smallTitleProgress, smallTitleRange } from './collapsingTitle';

describe('collapsing large title', () => {
    it('keeps the small title hidden while the large title is in view', () => {
        expect(smallTitleProgress(0, 60)).toBe(0);
        expect(smallTitleProgress(-80, 60)).toBe(0); // pulled past the top (pull-to-refresh)
        expect(smallTitleProgress(20, 60)).toBe(0);
    });

    it('shows it fully once the large title has gone under the header', () => {
        expect(smallTitleProgress(60, 60)).toBe(1);
        expect(smallTitleProgress(400, 60)).toBe(1);
    });

    it('fades it in over the last part of the large title, following the scroll', () => {
        const [start, end] = smallTitleRange(60);
        expect(start).toBe(33);
        expect(end).toBe(60);
        const middle = smallTitleProgress((start + end) / 2, 60);
        expect(middle).toBeGreaterThan(0.4);
        expect(middle).toBeLessThan(0.6);
    });

    it('falls back to the default height before the large title is measured', () => {
        expect(smallTitleRange(0)).toEqual(smallTitleRange(LARGE_TITLE_DEFAULT_HEIGHT));
        expect(smallTitleRange(Number.NaN)).toEqual(smallTitleRange(LARGE_TITLE_DEFAULT_HEIGHT));
        const [start, end] = smallTitleRange(1);
        expect(end).toBeGreaterThan(start); // never a zero-length range for interpolate
    });
});
