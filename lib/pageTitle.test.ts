import { describe, expect, it } from 'vitest';
import { SETTINGS_SECTION_IDS } from '../components/settings/settingsCategories';
import { pageTitle } from './pageTitle';

describe('pageTitle', () => {
    it('names a screen before the app', () => {
        expect(pageTitle('/stats', 'tr')).toBe('İstatistikler · TusAnkim');
        expect(pageTitle('/stats', 'en')).toBe('Statistics · TusAnkim');
        expect(pageTitle('/decks/', 'tr')).toBe('Desteler · TusAnkim');
        expect(pageTitle('/sign-in', 'tr')).toBe('Giriş yap · TusAnkim');
        expect(pageTitle('/account', 'en')).toBe('Account · TusAnkim');
    });

    it('keeps the bare app name on the front page and on an unknown address', () => {
        expect(pageTitle('/', 'tr')).toBe('TusAnkim');
        expect(pageTitle('/olmayan-sayfa', 'tr')).toBe('TusAnkim');
    });

    it('names every Settings category by its own title', () => {
        const titles = SETTINGS_SECTION_IDS.map((id) => pageTitle(`/settings/${id}`, 'tr'));
        expect(new Set(titles).size).toBe(SETTINGS_SECTION_IDS.length);
        expect(titles).not.toContain('Ayarlar · TusAnkim');
        expect(pageTitle('/settings/data', 'en')).toBe('Data Management · TusAnkim');
    });

    it('names a page inside a stack after the stack', () => {
        expect(pageTitle('/study-plan-wizard/courses', 'tr')).toBe('Detaylı Plan · TusAnkim');
        expect(pageTitle('/settings/olmayan', 'tr')).toBe('Ayarlar · TusAnkim');
    });
});
