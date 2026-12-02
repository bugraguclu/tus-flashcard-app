// Short captions sized to their room on the web, where adjustsFontSizeToFit does nothing: the
// dock's "Kronometre" and the subject picker's "Mikrobiyoloji" at 375 points.
import { describe, expect, it } from 'vitest';
import { CAPTION_EM_WIDTH, fitCaptionFontSize, longestCaptionWord, subjectGridFit, SUBJECT_TILE_INSET, SUBJECT_TILE_SHARE } from './captionFit';

describe('caption fit', () => {
    it('shrinks a caption only as far as its width needs, never above the designed size', () => {
        expect(fitCaptionFontSize('Ayarlar', 60, 11)).toBe(11);
        const size = fitCaptionFontSize('Kronometre', 60, 11);
        expect(size).toBeLessThan(11);
        expect(size * CAPTION_EM_WIDTH * 10).toBeLessThanOrEqual(60);
        expect(fitCaptionFontSize('Kronometre', 0, 11)).toBe(11);
    });

    it('finds the word a caption must not break inside', () => {
        expect(longestCaptionWord(['Karışık', 'Kadın Doğum', 'Mikrobiyoloji', 'Genel Cerrahi'])).toBe('Mikrobiyoloji');
    });
});

describe('subject picker grid', () => {
    const base = 12;
    // A 375-point phone: the picker card's 16-point gutters on both sides of the grid.
    const phoneGrid = 375 - 2 * 16 - 2 * 16;

    it('keeps three columns on a 375-point phone with "Mikrobiyoloji" whole on its line', () => {
        const fit = subjectGridFit(phoneGrid, 'Mikrobiyoloji', base);
        expect(fit.columns).toBe(3);
        expect(fit.fontSize * CAPTION_EM_WIDTH * 13).toBeLessThanOrEqual(phoneGrid * SUBJECT_TILE_SHARE[3] - SUBJECT_TILE_INSET);
        expect(fit.fontSize).toBeGreaterThanOrEqual(base * 0.8);
    });

    it('drops to two columns on a narrower grid or at a large text size', () => {
        expect(subjectGridFit(240, 'Mikrobiyoloji', base).columns).toBe(2);
        expect(subjectGridFit(phoneGrid, 'Mikrobiyoloji', base, 1.3).columns).toBe(2);
    });

    it('keeps the designed size on a wide grid and before the grid is measured', () => {
        expect(subjectGridFit(448, 'Mikrobiyoloji', base)).toEqual({ columns: 3, fontSize: base });
        expect(subjectGridFit(0, 'Mikrobiyoloji', base)).toEqual({ columns: 3, fontSize: base });
    });
});
