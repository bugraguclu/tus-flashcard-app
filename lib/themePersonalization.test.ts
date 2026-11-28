import initSqlJs from 'sql.js';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveThemeColors } from '../constants/theme';
import { createAppDb } from '../test/sqljsHarness';
import { contrastRatio, isValidHex } from './themeColorMath';
import {
    ANIMATED_THEMES,
    CURATED_PALETTES,
    DEFAULT_CUSTOM_HEX,
    DEFAULT_THEME_PERSONALIZATION,
    describeThemePersonalization,
    filterCuratedPalettes,
    findCuratedPalette,
    getActiveAnimatedTheme,
    normalizeThemePersonalization,
    SOLID_THEMES,
    type PaletteCategory,
    type ThemePersonalization,
} from './themePalettes';
import { studyDataSettingsKey } from './studyDataSettings';

const h = vi.hoisted(() => ({ db: null as any }));
vi.mock('./db', () => ({ getDB: () => h.db, flushDatabaseWrites: async () => {} }));
vi.mock('@react-native-async-storage/async-storage', () => ({
    default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {}, getAllKeys: async () => [] },
}));

describe('theme personalization catalog integrity', () => {
    it('ships 24 curated Color Hunt & community palettes, 12 solid presets, and 10 unique animated themes', () => {
        expect(CURATED_PALETTES).toHaveLength(24);
        expect(SOLID_THEMES).toHaveLength(12);
        expect(ANIMATED_THEMES).toHaveLength(10);

        expect(new Set(CURATED_PALETTES.map((p) => p.id)).size).toBe(24);
        expect(new Set(SOLID_THEMES.map((s) => s.id)).size).toBe(12);
        expect(new Set(ANIMATED_THEMES.map((a) => a.id)).size).toBe(10);
        expect(new Set(ANIMATED_THEMES.map((a) => a.effect)).size).toBe(10);

        for (const palette of CURATED_PALETTES) {
            expect(palette.swatches).toHaveLength(4);
            expect(palette.categories.length).toBeGreaterThanOrEqual(1);
            for (const hex of palette.swatches) expect(isValidHex(hex)).toBe(true);
        }
        for (const solid of SOLID_THEMES) {
            expect(isValidHex(solid.hex)).toBe(true);
        }
        for (const anim of ANIMATED_THEMES) {
            expect(anim.swatches).toHaveLength(4);
            for (const hex of anim.swatches) expect(isValidHex(hex)).toBe(true);
            for (const hex of anim.motionLight) expect(isValidHex(hex)).toBe(true);
            for (const hex of anim.motionDark) expect(isValidHex(hex)).toBe(true);
        }
    });

    it('includes the verified Color Hunt classics and beloved community themes', () => {
        expect(findCuratedPalette('ch-vibrant-pop')?.swatches).toEqual(['#4D96FF', '#6BCB77', '#FFD93D', '#FF6B6B']);
        expect(findCuratedPalette('ch-deep-emerald')?.swatches).toEqual(['#187498', '#36AE7C', '#F9D923', '#EB5353']);
        expect(findCuratedPalette('ch-soft-sage')?.swatches).toEqual(['#73A9AD', '#90C8AC', '#C4DFAA', '#F5F0BB']);
        expect(findCuratedPalette('ch-mint-coral')?.swatches).toEqual(['#95E1D3', '#D6F7AD', '#FCE38A', '#F38181']);
        expect(findCuratedPalette('ch-retro-spring')?.swatches).toEqual(['#70A1D7', '#A1DE93', '#F7F48B', '#F47C7C']);
        expect(findCuratedPalette('tokyo-night')?.swatches).toEqual(['#1A1B26', '#24283B', '#7AA2F7', '#BB9AF7']);
        expect(findCuratedPalette('gruvbox-warm')?.swatches).toEqual(['#282828', '#3C3836', '#D79921', '#FE8019']);
        expect(findCuratedPalette('solarized-teal')?.swatches).toEqual(['#002B36', '#073642', '#2AA198', '#B58900']);
    });

    it('filters curated palettes accurately across every category', () => {
        const categories: PaletteCategory[] = ['all', 'color-hunt', 'dark', 'pastel-nature', 'community'];
        expect(filterCuratedPalettes('all')).toHaveLength(24);
        expect(filterCuratedPalettes('color-hunt')).toHaveLength(17);
        expect(filterCuratedPalettes('community')).toHaveLength(7);

        for (const category of categories) {
            const matches = filterCuratedPalettes(category);
            expect(matches.length).toBeGreaterThan(0);
            if (category !== 'all') {
                for (const palette of matches) {
                    expect(palette.categories).toContain(category);
                }
            }
        }
        expect(filterCuratedPalettes('community').map((p) => p.id)).toEqual(
            expect.arrayContaining(['nord-arctic', 'catppuccin-mocha', 'rose-pine', 'dracula-classic', 'tokyo-night', 'gruvbox-warm', 'solarized-teal']),
        );
    });

    it('normalizes valid, shorthand, 2-color custom gradient, malformed, and unknown personalizations safely', () => {
        expect(normalizeThemePersonalization(undefined)).toEqual(DEFAULT_THEME_PERSONALIZATION);
        expect(normalizeThemePersonalization(null)).toEqual(DEFAULT_THEME_PERSONALIZATION);
        expect(normalizeThemePersonalization('bad')).toEqual(DEFAULT_THEME_PERSONALIZATION);
        expect(normalizeThemePersonalization({ kind: 'palette', paletteId: 'does-not-exist' })).toEqual(DEFAULT_THEME_PERSONALIZATION);
        expect(normalizeThemePersonalization({ kind: 'solid', solidId: 'missing' })).toEqual(DEFAULT_THEME_PERSONALIZATION);
        expect(normalizeThemePersonalization({ kind: 'animated', animatedId: 'missing' })).toEqual(DEFAULT_THEME_PERSONALIZATION);

        expect(normalizeThemePersonalization({ kind: 'palette', paletteId: 'tokyo-night' }))
            .toEqual({ kind: 'palette', paletteId: 'tokyo-night' });
        expect(normalizeThemePersonalization({ kind: 'solid', solidId: 'solid-emerald' }))
            .toEqual({ kind: 'solid', solidId: 'solid-emerald' });
        expect(normalizeThemePersonalization({ kind: 'animated', animatedId: 'anim-aurora' }))
            .toEqual({ kind: 'animated', animatedId: 'anim-aurora' });
        expect(normalizeThemePersonalization({ kind: 'custom', customHex: '#0ab' }))
            .toEqual({ kind: 'custom', customHex: '#00AABB' });
        expect(normalizeThemePersonalization({ kind: 'custom', customHex: 'invalid' }))
            .toEqual({ kind: 'custom', customHex: DEFAULT_CUSTOM_HEX });
        expect(normalizeThemePersonalization({ kind: 'custom', customHex: '#0ab', customSecondaryHex: '#f0a' }))
            .toEqual({ kind: 'custom', customHex: '#00AABB', customSecondaryHex: '#FF00AA' });
        expect(normalizeThemePersonalization({ kind: 'custom', customHex: '#00ADB5', customSecondaryHex: 'bad-hex' }))
            .toEqual({ kind: 'custom', customHex: '#00ADB5' });
        expect(normalizeThemePersonalization({ kind: 'custom', customHex: '#00ADB5', customSecondaryHex: '#00ADB5' }))
            .toEqual({ kind: 'custom', customHex: '#00ADB5', customSecondaryHex: '#00ADB5' });
    });

    it('resolves the active animated theme only when kind is animated with a valid id', () => {
        expect(getActiveAnimatedTheme(DEFAULT_THEME_PERSONALIZATION)).toBeNull();
        expect(getActiveAnimatedTheme({ kind: 'palette', paletteId: 'ch-cyber-teal' })).toBeNull();
        expect(getActiveAnimatedTheme({ kind: 'animated', animatedId: 'anim-starlight' })?.effect).toBe('starlight');
        expect(getActiveAnimatedTheme({ kind: 'animated', animatedId: 'unknown' })).toBeNull();
    });
});

describe('Light and Dark mode contrast compatibility across every theme', () => {
    const allPersonalizations: ThemePersonalization[] = [
        DEFAULT_THEME_PERSONALIZATION,
        ...CURATED_PALETTES.map((p): ThemePersonalization => ({ kind: 'palette', paletteId: p.id })),
        ...SOLID_THEMES.map((s): ThemePersonalization => ({ kind: 'solid', solidId: s.id })),
        ...ANIMATED_THEMES.map((a): ThemePersonalization => ({ kind: 'animated', animatedId: a.id })),
        { kind: 'custom', customHex: '#000000' },
        { kind: 'custom', customHex: '#FFFFFF' },
        { kind: 'custom', customHex: '#FFF83F' },
        { kind: 'custom', customHex: '#00FF00' },
        { kind: 'custom', customHex: '#F70063' },
        { kind: 'custom', customHex: '#112D4E' },
        { kind: 'custom', customHex: '#00ADB5' },
        { kind: 'custom', customHex: '#000000', customSecondaryHex: '#FFFFFF' },
        { kind: 'custom', customHex: '#FFF83F', customSecondaryHex: '#00FF00' },
        { kind: 'custom', customHex: '#705EFF', customSecondaryHex: '#FF6082' },
        { kind: 'custom', customHex: '#00ADB5', customSecondaryHex: '#112D4E' },
    ];

    it('preserves stock LightColors and true-black DarkColors for the default theme', () => {
        const stockLight = resolveThemeColors('light', 'light');
        const defaultLight = resolveThemeColors('light', 'light', undefined, DEFAULT_THEME_PERSONALIZATION);
        expect(defaultLight.colors).toEqual(stockLight.colors);

        const stockDark = resolveThemeColors('dark', 'dark');
        const defaultDark = resolveThemeColors('dark', 'dark', undefined, DEFAULT_THEME_PERSONALIZATION);
        expect(defaultDark.colors).toEqual(stockDark.colors);
        expect(defaultDark.colors.bgPrimary).toBe('#000000');
    });

    it('maintains readable text, card, and accent contrast in BOTH Light and Dark modes for every single theme', () => {
        for (const personalization of allPersonalizations) {
            for (const mode of ['light', 'dark'] as const) {
                const { colors, isDark } = resolveThemeColors(mode, mode, undefined, personalization);
                expect(isDark).toBe(mode === 'dark');

                // Primary & secondary text on cards and primary page stay crisp.
                expect(contrastRatio(colors.textPrimary, colors.bgCard)).toBeGreaterThanOrEqual(7.0);
                expect(contrastRatio(colors.textPrimary, colors.bgPrimary)).toBeGreaterThanOrEqual(7.0);
                expect(contrastRatio(colors.textSecondary, colors.bgCard)).toBeGreaterThanOrEqual(4.5);

                // Interactive accent is legible on cards, and button label on accent clears WCAG AA (4.5:1)
                // (Stock light teal #14998A with white is 3.45:1; every personalized theme enforces >= 4.5:1).
                expect(contrastRatio(colors.accent, colors.bgCard)).toBeGreaterThanOrEqual(3.0);
                if (personalization.kind !== 'default') {
                    expect(contrastRatio(colors.onAccent, colors.accent)).toBeGreaterThanOrEqual(4.5);
                    expect(contrastRatio(colors.clozeText, colors.reviewerCard)).toBeGreaterThanOrEqual(4.5);
                }
            }
        }
    });

    it('reflects the secondary gradient color in surfaces and borders compared to single-color custom mode', () => {
        const singleLight = resolveThemeColors('light', 'light', undefined, { kind: 'custom', customHex: '#00ADB5' }).colors;
        const gradLight = resolveThemeColors('light', 'light', undefined, { kind: 'custom', customHex: '#00ADB5', customSecondaryHex: '#FF6B6B' }).colors;
        expect(gradLight.border).not.toBe(singleLight.border);
        expect(gradLight.bgPrimary).not.toBe(singleLight.bgPrimary);

        const singleDark = resolveThemeColors('dark', 'dark', undefined, { kind: 'custom', customHex: '#00ADB5' }).colors;
        const gradDark = resolveThemeColors('dark', 'dark', undefined, { kind: 'custom', customHex: '#00ADB5', customSecondaryHex: '#FF6B6B' }).colors;
        expect(gradDark.border).not.toBe(singleDark.border);
        expect(gradDark.bgPrimary).not.toBe(singleDark.bgPrimary);
    });

    it('produces localized descriptions for every theme kind including 2-color custom gradients', () => {
        const tr = (t: string) => t;
        const en = (_t: string, e: string) => e;
        expect(describeThemePersonalization(DEFAULT_THEME_PERSONALIZATION, tr).title).toBe('Varsayılan');
        expect(describeThemePersonalization({ kind: 'palette', paletteId: 'tokyo-night' }, en)).toMatchObject({
            title: 'Tokyo Night',
            category: 'Tokyo Night',
        });
        expect(describeThemePersonalization({ kind: 'solid', solidId: 'solid-emerald' }, tr).title).toBe('Zümrüt');
        expect(describeThemePersonalization({ kind: 'custom', customHex: '#705EFF' }, en)).toMatchObject({
            title: '#705EFF',
            category: 'Custom color',
        });
        const gradDesc = describeThemePersonalization({ kind: 'custom', customHex: '#705EFF', customSecondaryHex: '#FF6082' }, tr);
        expect(gradDesc.title).toBe('#705EFF · #FF6082');
        expect(gradDesc.category).toBe('Özel gradyan');
        expect(gradDesc.swatches).toHaveLength(4);
        expect(describeThemePersonalization({ kind: 'animated', animatedId: 'anim-aurora' }, en).title).toBe('Aurora Borealis');
    });
});

describe('settings persistence and study queue isolation', () => {
    let SQL: Awaited<ReturnType<typeof initSqlJs>>;

    beforeAll(async () => {
        SQL = await initSqlJs();
    });

    beforeEach(() => {
        h.db = createAppDb(SQL);
    });

    afterEach(() => {
        h.db?.close?.();
        h.db = null;
    });

    it('persists and reloads palette, solid, custom single/gradient, and animated personalizations through SQLite settings', async () => {
        const { DEFAULT_SETTINGS, defaultSettingsKeepingDeckOptions, loadSettings, saveSettings } = await import('./settingsStore');

        const cases: ThemePersonalization[] = [
            { kind: 'palette', paletteId: 'tokyo-night' },
            { kind: 'palette', paletteId: 'ch-vibrant-pop' },
            { kind: 'solid', solidId: 'solid-violet' },
            { kind: 'custom', customHex: '#F67280' },
            { kind: 'custom', customHex: '#4D96FF', customSecondaryHex: '#FF6B6B' },
            { kind: 'animated', animatedId: 'anim-nebula' },
        ];

        for (const themePersonalization of cases) {
            saveSettings({ ...loadSettings(), themeMode: 'dark', themePersonalization });
            expect(loadSettings().themePersonalization).toEqual(themePersonalization);
            expect(loadSettings().themeMode).toBe('dark');
        }

        // Restoring default settings resets theme personalization back to default.
        const reset = defaultSettingsKeepingDeckOptions(loadSettings());
        expect(reset.themePersonalization).toEqual(DEFAULT_SETTINGS.themePersonalization);
    });

    it('never invalidates the live study queue key when theme personalization changes', async () => {
        const { DEFAULT_SETTINGS } = await import('./settingsStore');
        const before = studyDataSettingsKey(DEFAULT_SETTINGS);
        expect(studyDataSettingsKey({
            ...DEFAULT_SETTINGS,
            themeMode: 'dark',
            themePersonalization: { kind: 'animated', animatedId: 'anim-aurora' },
        })).toBe(before);
        expect(studyDataSettingsKey({
            ...DEFAULT_SETTINGS,
            themePersonalization: { kind: 'custom', customHex: '#705EFF', customSecondaryHex: '#FF6082' },
        })).toBe(before);
    });
});
