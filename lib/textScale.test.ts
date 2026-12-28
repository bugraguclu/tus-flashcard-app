import { describe, expect, it } from 'vitest';
import {
    combinedTextScale,
    DEFAULT_TEXT_SIZE_LEVEL,
    effectiveTextMultiplier,
    MAX_TEXT_SCALE,
    normalizeTextSizeLevel,
    scaleFontSize,
    scaleTextStyle,
    TEXT_SIZE_LEVELS,
    textSizeLevelAt,
    textSizeLevelIndex,
    textSizeMultiplier,
} from './textScale';
import { DEFAULT_SETTINGS, validateSettings } from './settingsStore';

describe('text size steps', () => {
    it('offers four steps around the designed size, growing in order', () => {
        expect(TEXT_SIZE_LEVELS).toHaveLength(4);
        expect(DEFAULT_TEXT_SIZE_LEVEL).toBe('default');
        expect(textSizeMultiplier('default')).toBe(1);
        const multipliers = TEXT_SIZE_LEVELS.map(textSizeMultiplier);
        expect([...multipliers].sort((a, b) => a - b)).toEqual(multipliers);
        expect(new Set(multipliers).size).toBe(4);
    });

    it('reads a missing or unknown stored step as the designed size', () => {
        expect(normalizeTextSizeLevel(undefined)).toBe('default');
        expect(normalizeTextSizeLevel('huge')).toBe('default');
        expect(normalizeTextSizeLevel(2)).toBe('default');
        expect(normalizeTextSizeLevel('xlarge')).toBe('xlarge');
        expect(textSizeMultiplier('nonsense')).toBe(1);
        expect(textSizeLevelIndex('large')).toBe(2);
    });

    it('snaps a slider position to the nearest step and clamps outside the track', () => {
        expect(textSizeLevelAt(0)).toBe('small');
        expect(textSizeLevelAt(0.16)).toBe('small');
        expect(textSizeLevelAt(0.17)).toBe('default');
        expect(textSizeLevelAt(0.5)).toBe('large');
        expect(textSizeLevelAt(0.84)).toBe('xlarge');
        expect(textSizeLevelAt(1)).toBe('xlarge');
        expect(textSizeLevelAt(-3)).toBe('small');
        expect(textSizeLevelAt(7)).toBe('xlarge');
        expect(textSizeLevelAt(Number.NaN)).toBe('small');
    });

    it('is a validated preference that defaults to the designed size', () => {
        expect(DEFAULT_SETTINGS.textSizeLevel).toBe('default');
        expect(validateSettings({ ...DEFAULT_SETTINGS, textSizeLevel: 'large' }).textSizeLevel).toBe('large');
        expect(validateSettings({ ...DEFAULT_SETTINGS, textSizeLevel: 'giant' }).textSizeLevel).toBe('default');
    });
});

describe('scaled font sizes', () => {
    it('leaves the designed size untouched', () => {
        expect(scaleFontSize(14, 1)).toBe(14);
        expect(scaleTextStyle({ fontSize: 14, lineHeight: 20 }, 1)).toBeNull();
    });

    it('scales body copy by the full step, on the half-point grid', () => {
        expect(scaleFontSize(14, 1.3)).toBe(18);
        expect(scaleFontSize(12, 1.15)).toBe(14);
        expect(scaleFontSize(16, 0.9)).toBe(14.5);
        expect(scaleFontSize(20, 1.3)).toBe(26);
    });

    it('grows headings and big numbers less than body copy, but never shrinks them', () => {
        const growth = (size: number) => scaleFontSize(size, 1.3) / size;
        expect(growth(28)).toBeLessThan(growth(14));
        expect(growth(56)).toBeLessThan(growth(28));
        expect(scaleFontSize(56, 1.3)).toBeGreaterThan(56);
        // Each step still reads as larger than the one below it, at every size.
        for (const size of [10, 14, 22, 32, 64]) {
            const sizes = TEXT_SIZE_LEVELS.map((level) => scaleFontSize(size, textSizeMultiplier(level)));
            expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
        }
    });

    it('keeps the line box and tracking in proportion to the new size', () => {
        expect(scaleTextStyle({ fontSize: 14, lineHeight: 20, letterSpacing: 0.5 }, 1.3)).toEqual({
            fontSize: 18,
            lineHeight: 25.5,
            letterSpacing: 0.64,
        });
    });

    it('gives a top-level Text without a size the scaled default, and a nested one none', () => {
        expect(scaleTextStyle({}, 1.3)).toEqual({ fontSize: 18 });
        expect(scaleTextStyle(undefined, 1.3)).toEqual({ fontSize: 18 });
        expect(scaleTextStyle({ fontWeight: 'bold' } as never, 1.3, true)).toEqual({});
        expect(scaleTextStyle({ lineHeight: 20 }, 1.3, true)).toEqual({ lineHeight: 26 });
    });
});

describe('opting out and capping', () => {
    it('drops the step for Text that opts out of font scaling', () => {
        expect(effectiveTextMultiplier(1.3, false, undefined)).toBe(1);
        expect(effectiveTextMultiplier(1.3, true, undefined)).toBe(1.3);
        expect(effectiveTextMultiplier(0.9, undefined, undefined)).toBe(0.9);
    });

    it('lets maxFontSizeMultiplier cap the step and the system size, together', () => {
        expect(effectiveTextMultiplier(1.3, undefined, 1.2)).toBe(1.2);
        expect(effectiveTextMultiplier(1.15, undefined, 1.2)).toBe(1.15);
        expect(effectiveTextMultiplier(1.3, undefined, 0)).toBe(1.3);
    });
});

describe('the app step and the system text size together', () => {
    // iOS's text sizes as React Native reports them: xSmall … xxxLarge, then the five accessibility sizes.
    const SYSTEM = [0.823, 0.882, 0.941, 1, 1.118, 1.235, 1.353, 1.786, 2.143, 2.643, 3.143, 3.571];
    const STEPS = TEXT_SIZE_LEVELS.map(textSizeMultiplier);
    // Every iPhone iOS 16.4 and later runs on, an iPhone with Display Zoom (320), and iPads.
    const WIDTHS = [320, 375, 390, 393, 402, 420, 428, 430, 440, 744, 820, 834, 1024, 1194, 1366];

    it('multiplies them up to twice the designed size', () => {
        expect(combinedTextScale(1, 1, 390)).toBe(1);
        expect(combinedTextScale(1.15, 1.118, 390)).toBeCloseTo(1.286);
        expect(combinedTextScale(1.3, 3.571, 390)).toBe(MAX_TEXT_SCALE);
        // A device that reports no system size draws the app's own step.
        expect(combinedTextScale(1.15, 0, 390)).toBe(1.15);
        expect(combinedTextScale(1.15, Number.NaN, 390)).toBe(1.15);
    });

    it('never leaves a line with less room than a 375-point iPhone has at the largest size', () => {
        for (const width of WIDTHS) for (const step of STEPS) for (const system of SYSTEM) {
            const scale = combinedTextScale(step, system, width);
            expect(width / scale).toBeGreaterThanOrEqual(187.4);
            expect(scale).toBeLessThanOrEqual(MAX_TEXT_SCALE);
        }
    });

    it('never makes text smaller when the learner asks for a larger size', () => {
        for (const width of WIDTHS) for (const step of STEPS) {
            const scales = SYSTEM.map((system) => combinedTextScale(step, system, width));
            expect([...scales].sort((a, b) => a - b)).toEqual(scales);
        }
    });

    it('keeps the largest step of the app itself on the narrowest window', () => {
        expect(combinedTextScale(1.3, 1, 200)).toBe(1.3);
    });

    it('draws nothing under 11 points because of a small step or system size', () => {
        for (const size of [11, 12, 13, 14]) {
            expect(scaleFontSize(size, combinedTextScale(0.9, 0.823, 390))).toBeGreaterThanOrEqual(11);
        }
        // Type designed smaller than that is left as it is, never enlarged by a smaller size.
        expect(scaleFontSize(10, 0.74)).toBe(10);
    });
});
