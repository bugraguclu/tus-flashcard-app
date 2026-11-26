import { describe, expect, it } from 'vitest';
import {
    contrastRatio,
    deriveAccentTokens,
    ensureContrast,
    formatHex,
    hexToHsl,
    hexToHsv,
    hslToHex,
    hsvToHex,
    isValidHex,
    mixHex,
    normalizeHex,
    parseHex,
    pickOnAccent,
    relativeLuminance,
    withAlpha,
} from './themeColorMath';

describe('hex normalization and parsing', () => {
    it('normalizes 3-digit and 6-digit hex codes with or without leading hash', () => {
        expect(normalizeHex('#00adb5')).toBe('#00ADB5');
        expect(normalizeHex('3f72af')).toBe('#3F72AF');
        expect(normalizeHex('#0ab')).toBe('#00AABB');
        expect(normalizeHex(' f0a ')).toBe('#FF00AA');
    });

    it('rejects malformed or non-string values', () => {
        expect(normalizeHex('')).toBeNull();
        expect(normalizeHex('#12')).toBeNull();
        expect(normalizeHex('#12345')).toBeNull();
        expect(normalizeHex('#GGGGGG')).toBeNull();
        expect(normalizeHex(null)).toBeNull();
        expect(normalizeHex(undefined)).toBeNull();
        expect(normalizeHex(123456)).toBeNull();
        expect(isValidHex('#ABCDEF')).toBe(true);
        expect(isValidHex('not-a-color')).toBe(false);
    });

    it('parses and formats RGB boundaries cleanly', () => {
        expect(parseHex('#000000')).toEqual({ r: 0, g: 0, b: 0 });
        expect(parseHex('#FFFFFF')).toEqual({ r: 255, g: 255, b: 255 });
        expect(parseHex('#00ADB5')).toEqual({ r: 0, g: 173, b: 181 });
        expect(formatHex(-10, 173.4, 300)).toBe('#00ADFF');
    });
});

describe('HSV and HSL color space conversions', () => {
    it('round-trips colors across all six hue sectors and greys', () => {
        const samples = [
            '#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF',
            '#00ADB5', '#3F72AF', '#E493B3', '#B5552B', '#000000', '#FFFFFF', '#808080',
        ];
        for (const sample of samples) {
            const hsv = hexToHsv(sample);
            expect(hsvToHex(hsv.h, hsv.s, hsv.v)).toBe(sample);
            const hsl = hexToHsl(sample);
            expect(hslToHex(hsl.h, hsl.s, hsl.l)).toBe(sample);
        }
    });

    it('handles negative, overflow, and non-finite inputs without NaN', () => {
        expect(hsvToHex(-60, 1, 1)).toBe('#FF00FF');
        expect(hsvToHex(420, 1, 1)).toBe('#FFFF00');
        expect(hsvToHex(Number.NaN, Number.POSITIVE_INFINITY, -1)).toBe('#000000');
        expect(hslToHex(720, 1, 0.5)).toBe('#FF0000');
    });
});

describe('blending, alpha, and WCAG contrast guarantees', () => {
    it('blends hex colors linearly and emits rgba alpha strings', () => {
        expect(mixHex('#000000', '#FFFFFF', 0)).toBe('#000000');
        expect(mixHex('#000000', '#FFFFFF', 1)).toBe('#FFFFFF');
        expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe('#808080');
        expect(withAlpha('#00ADB5', 0.25)).toBe('rgba(0, 173, 181, 0.25)');
    });

    it('computes exact WCAG luminance and contrast bounds', () => {
        expect(relativeLuminance('#000000')).toBe(0);
        expect(relativeLuminance('#FFFFFF')).toBe(1);
        expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
        expect(contrastRatio('#14998A', '#14998A')).toBeCloseTo(1, 5);
    });

    it('adjusts low-contrast foreground colors to meet WCAG targets', () => {
        const adjustedOnWhite = ensureContrast('#EEEEEE', '#FFFFFF', 4.5);
        expect(contrastRatio(adjustedOnWhite, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);

        const adjustedOnBlack = ensureContrast('#1A1A22', '#0D1014', 7.0);
        expect(contrastRatio(adjustedOnBlack, '#0D1014')).toBeGreaterThanOrEqual(7.0);
    });

    it('derives accessible accent + onAccent tokens for extreme picks in both Light and Dark modes', () => {
        const extremeSeeds = ['#000000', '#FFFFFF', '#FFF83F', '#00FF00', '#FF0066', '#112D4E', '#00ADB5', '#E493B3'];
        for (const seed of extremeSeeds) {
            const light = deriveAccentTokens(seed, '#FFFFFF', false);
            expect(contrastRatio(light.accent, '#FFFFFF')).toBeGreaterThanOrEqual(3.2);
            expect(contrastRatio(light.onAccent, light.accent)).toBeGreaterThanOrEqual(4.5);
            expect(pickOnAccent(light.accent)).toBe(light.onAccent);

            const dark = deriveAccentTokens(seed, '#161A1C', true);
            expect(contrastRatio(dark.accent, '#161A1C')).toBeGreaterThanOrEqual(3.2);
            expect(contrastRatio(dark.onAccent, dark.accent)).toBeGreaterThanOrEqual(4.5);
            expect(pickOnAccent(dark.accent)).toBe(dark.onAccent);
        }
    });
});
