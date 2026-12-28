/**
 * The app-wide text size the Settings slider snaps between. Screens keep their fixed `FontSize`
 * styles; `components/AppText` multiplies every Text and TextInput by the chosen step, so a new
 * screen scales without doing anything.
 */
export const TEXT_SIZE_LEVELS = ['small', 'default', 'large', 'xlarge'] as const;
export type TextSizeLevel = typeof TEXT_SIZE_LEVELS[number];
export const DEFAULT_TEXT_SIZE_LEVEL: TextSizeLevel = 'default';

const MULTIPLIERS: Record<TextSizeLevel, number> = {
    small: 0.9,
    default: 1,
    large: 1.15,
    xlarge: 1.3,
};

/** React Native's own size for a Text or TextInput that does not set one, on iOS and on web. */
export const DEFAULT_FONT_SIZE = 14;

/** Above this size type is already legible, so it grows less than body copy (as Dynamic Type does). */
const FULL_SCALE_LIMIT = 20;

/**
 * The most text grows, the app's own step and the system text size together. The two multiply, so
 * iOS's largest accessibility size on top of the largest step asked for 4.6 times the designed
 * size: about three letters a line on an iPhone. Twice the designed size is what WCAG 1.4.4 and
 * Apple's Larger Text criteria ask an app to reach, and what every screen is laid out for.
 */
export const MAX_TEXT_SCALE = 2;

/**
 * The narrowest a screen gets, counted in points of the designed text size: a 375-point iPhone at
 * `MAX_TEXT_SCALE`. A 320-point window is an iPhone with Display Zoom, which has already enlarged
 * everything by 375/320, so its text stops at 1.7 and comes out at the same size on the glass.
 */
const MIN_DESIGNED_WIDTH = 375 / MAX_TEXT_SCALE;

/** The smallest type the app draws; a small step or system size never goes under it. */
const MIN_FONT_SIZE = 11;

export function normalizeTextSizeLevel(value: unknown): TextSizeLevel {
    return TEXT_SIZE_LEVELS.includes(value as TextSizeLevel) ? value as TextSizeLevel : DEFAULT_TEXT_SIZE_LEVEL;
}

export function textSizeMultiplier(level: unknown): number {
    return MULTIPLIERS[normalizeTextSizeLevel(level)];
}

/** What text is drawn at: the app's step times the system text size, within what the window holds. */
export function combinedTextScale(step: number, systemScale: number, windowWidth = 0): number {
    const limit = windowWidth > 0
        ? Math.max(1.3, Math.min(MAX_TEXT_SCALE, windowWidth / MIN_DESIGNED_WIDTH))
        : MAX_TEXT_SCALE;
    return Math.min(limit, step * (systemScale > 0 ? systemScale : 1));
}

export function textSizeLevelIndex(level: unknown): number {
    return TEXT_SIZE_LEVELS.indexOf(normalizeTextSizeLevel(level));
}

/** The step nearest to a 0–1 position along the slider track. */
export function textSizeLevelAt(ratio: number): TextSizeLevel {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
    return TEXT_SIZE_LEVELS[Math.round(clamped * (TEXT_SIZE_LEVELS.length - 1))];
}

/**
 * The multiplier one Text applies: none when it opts out of font scaling, and never more than
 * its own `maxFontSizeMultiplier`, which caps the in-app step and the system's size together.
 */
export function effectiveTextMultiplier(
    multiplier: number,
    allowFontScaling: boolean | undefined,
    maxFontSizeMultiplier: number | null | undefined,
): number {
    if (allowFontScaling === false) return 1;
    if (typeof maxFontSizeMultiplier === 'number' && maxFontSizeMultiplier >= 1) {
        return Math.min(multiplier, maxFontSizeMultiplier);
    }
    return multiplier;
}

/** A font size at the given step, rounded to half a point so glyphs stay on the pixel grid. */
export function scaleFontSize(size: number, multiplier: number): number {
    if (multiplier === 1 || !(size > 0)) return size;
    const weight = size <= FULL_SCALE_LIMIT ? 1 : Math.max(0.5, FULL_SCALE_LIMIT / size);
    const scaled = Math.round(size * (1 + (multiplier - 1) * weight) * 2) / 2;
    return multiplier < 1 ? Math.max(scaled, Math.min(size, MIN_FONT_SIZE)) : scaled;
}

type ScalableTextStyle = {
    fontSize?: number;
    lineHeight?: number;
    letterSpacing?: number;
};

/**
 * The style overrides that draw a flattened Text style at the given step. A nested Text that
 * sets no size inherits its parent's already scaled one, so it gets no `fontSize` of its own.
 * Line height and letter spacing follow the font size, keeping the line box and tracking the
 * screen was designed with.
 */
export function scaleTextStyle(
    style: ScalableTextStyle | null | undefined,
    multiplier: number,
    nested = false,
): ScalableTextStyle | null {
    if (multiplier === 1) return null;
    const fontSize = typeof style?.fontSize === 'number' ? style.fontSize : nested ? undefined : DEFAULT_FONT_SIZE;
    const patch: ScalableTextStyle = {};
    let ratio = multiplier;
    if (fontSize !== undefined) {
        patch.fontSize = scaleFontSize(fontSize, multiplier);
        ratio = patch.fontSize / fontSize;
    }
    if (typeof style?.lineHeight === 'number' && style.lineHeight > 0) {
        patch.lineHeight = Math.round(style.lineHeight * ratio * 2) / 2;
    }
    if (typeof style?.letterSpacing === 'number' && style.letterSpacing !== 0) {
        patch.letterSpacing = Math.round(style.letterSpacing * ratio * 100) / 100;
    }
    return patch;
}
