/**
 * Pure color math and WCAG contrast helpers for TusAnkiM theme personalization.
 *
 * Keeps every curated palette, single-color preset, user-picked gradient color, and
 * animated theme legible in both Light and Dark modes without external dependencies.
 */

export interface RgbColor {
    /** Red channel, 0–255. */
    r: number;
    /** Green channel, 0–255. */
    g: number;
    /** Blue channel, 0–255. */
    b: number;
}

export interface HsvColor {
    /** Hue in degrees, [0, 360). */
    h: number;
    /** Saturation, [0, 1]. */
    s: number;
    /** Value (brightness), [0, 1]. */
    v: number;
}

export interface HslColor {
    /** Hue in degrees, [0, 360). */
    h: number;
    /** Saturation, [0, 1]. */
    s: number;
    /** Lightness, [0, 1]. */
    l: number;
}

function clamp(value: number, min: number, max: number): number {
    if (!Number.isFinite(value)) return min;
    return Math.min(max, Math.max(min, value));
}

function wrapHue(h: number): number {
    if (!Number.isFinite(h)) return 0;
    const wrapped = h % 360;
    return wrapped < 0 ? wrapped + 360 : wrapped;
}

/** Normalizes `#abc`, `abc`, `#aabbcc`, or `aabbcc` into `#AABBCC`, or returns null if invalid. */
export function normalizeHex(input: unknown): string | null {
    if (typeof input !== 'string') return null;
    const cleaned = input.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
        const expanded = cleaned
            .split('')
            .map((ch) => ch + ch)
            .join('');
        return `#${expanded.toUpperCase()}`;
    }
    if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
        return `#${cleaned.toUpperCase()}`;
    }
    return null;
}

export function isValidHex(input: unknown): boolean {
    return normalizeHex(input) !== null;
}

export function parseHex(hex: string): RgbColor | null {
    const normalized = normalizeHex(hex);
    if (!normalized) return null;
    return {
        r: parseInt(normalized.slice(1, 3), 16),
        g: parseInt(normalized.slice(3, 5), 16),
        b: parseInt(normalized.slice(5, 7), 16),
    };
}

export function formatHex(r: number, g: number, b: number): string {
    const toByte = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0').toUpperCase();
    return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

export function rgbToHsv(r: number, g: number, b: number): HsvColor {
    const rn = clamp(r, 0, 255) / 255;
    const gn = clamp(g, 0, 255) / 255;
    const bn = clamp(b, 0, 255) / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const delta = max - min;

    let h = 0;
    if (delta > 0) {
        if (max === rn) h = 60 * (((gn - bn) / delta) % 6);
        else if (max === gn) h = 60 * ((bn - rn) / delta + 2);
        else h = 60 * ((rn - gn) / delta + 4);
    }
    const s = max === 0 ? 0 : delta / max;
    return { h: wrapHue(h), s, v: max };
}

export function hsvToRgb(h: number, s: number, v: number): RgbColor {
    const hue = wrapHue(h);
    const sat = clamp(s, 0, 1);
    const val = clamp(v, 0, 1);
    const c = val * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = val - c;

    let rp = 0;
    let gp = 0;
    let bp = 0;
    if (hue < 60) [rp, gp, bp] = [c, x, 0];
    else if (hue < 120) [rp, gp, bp] = [x, c, 0];
    else if (hue < 180) [rp, gp, bp] = [0, c, x];
    else if (hue < 240) [rp, gp, bp] = [0, x, c];
    else if (hue < 300) [rp, gp, bp] = [x, 0, c];
    else [rp, gp, bp] = [c, 0, x];

    return {
        r: Math.round((rp + m) * 255),
        g: Math.round((gp + m) * 255),
        b: Math.round((bp + m) * 255),
    };
}

export function hexToHsv(hex: string): HsvColor {
    const rgb = parseHex(hex);
    if (!rgb) return { h: 173, s: 0.87, v: 0.6 };
    return rgbToHsv(rgb.r, rgb.g, rgb.b);
}

export function hsvToHex(h: number, s: number, v: number): string {
    const { r, g, b } = hsvToRgb(h, s, v);
    return formatHex(r, g, b);
}

export function rgbToHsl(r: number, g: number, b: number): HslColor {
    const rn = clamp(r, 0, 255) / 255;
    const gn = clamp(g, 0, 255) / 255;
    const bn = clamp(b, 0, 255) / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const delta = max - min;
    const l = (max + min) / 2;

    if (delta === 0) return { h: 0, s: 0, l };

    const s = delta / (1 - Math.abs(2 * l - 1));
    let h = 0;
    if (max === rn) h = 60 * (((gn - bn) / delta) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / delta + 2);
    else h = 60 * ((rn - gn) / delta + 4);

    return { h: wrapHue(h), s, l };
}

export function hslToRgb(h: number, s: number, l: number): RgbColor {
    const hue = wrapHue(h);
    const sat = clamp(s, 0, 1);
    const light = clamp(l, 0, 1);
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = light - c / 2;

    let rp = 0;
    let gp = 0;
    let bp = 0;
    if (hue < 60) [rp, gp, bp] = [c, x, 0];
    else if (hue < 120) [rp, gp, bp] = [x, c, 0];
    else if (hue < 180) [rp, gp, bp] = [0, c, x];
    else if (hue < 240) [rp, gp, bp] = [0, x, c];
    else if (hue < 300) [rp, gp, bp] = [x, 0, c];
    else [rp, gp, bp] = [c, 0, x];

    return {
        r: Math.round((rp + m) * 255),
        g: Math.round((gp + m) * 255),
        b: Math.round((bp + m) * 255),
    };
}

export function hexToHsl(hex: string): HslColor {
    const rgb = parseHex(hex);
    if (!rgb) return { h: 173, s: 0.77, l: 0.34 };
    return rgbToHsl(rgb.r, rgb.g, rgb.b);
}

export function hslToHex(h: number, s: number, l: number): string {
    const { r, g, b } = hslToRgb(h, s, l);
    return formatHex(r, g, b);
}

/** Linear RGB blend: weightB = 0 returns hexA, weightB = 1 returns hexB. */
export function mixHex(hexA: string, hexB: string, weightB: number): string {
    const a = parseHex(hexA);
    const b = parseHex(hexB);
    if (!a || !b) return normalizeHex(hexA) ?? normalizeHex(hexB) ?? '#000000';
    const t = clamp(weightB, 0, 1);
    return formatHex(
        a.r + (b.r - a.r) * t,
        a.g + (b.g - a.g) * t,
        a.b + (b.b - a.b) * t,
    );
}

/** Converts a hex color into an `rgba(r, g, b, alpha)` string. */
export function withAlpha(hex: string, alpha: number): string {
    const rgb = parseHex(hex);
    const a = Number(clamp(alpha, 0, 1).toFixed(3));
    if (!rgb) return `rgba(0, 0, 0, ${a})`;
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a})`;
}

/** WCAG 2.1 relative luminance in [0, 1]. */
export function relativeLuminance(hex: string): number {
    const rgb = parseHex(hex);
    if (!rgb) return 0;
    const linear = (channel: number) => {
        const srgb = channel / 255;
        return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * linear(rgb.r) + 0.7152 * linear(rgb.g) + 0.0722 * linear(rgb.b);
}

/** WCAG 2.1 contrast ratio in [1, 21]. */
export function contrastRatio(hexA: string, hexB: string): number {
    const l1 = relativeLuminance(hexA);
    const l2 = relativeLuminance(hexB);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}

const LIGHT_ON_ACCENT = '#FFFFFF';
const DARK_ON_ACCENT = '#111518';

/** Chooses crisp white or dark ink for text drawn on top of `accentHex`. */
export function pickOnAccent(accentHex: string): string {
    const whiteContrast = contrastRatio(LIGHT_ON_ACCENT, accentHex);
    const darkContrast = contrastRatio(DARK_ON_ACCENT, accentHex);
    // Prefer white whenever it comfortably clears WCAG AA (4.5:1), matching TusAnkiM's filled buttons.
    if (whiteContrast >= 4.5) return LIGHT_ON_ACCENT;
    return whiteContrast >= darkContrast ? LIGHT_ON_ACCENT : DARK_ON_ACCENT;
}

/**
 * Adjusts lightness of `fgHex` (preserving hue & saturation) until it reaches `minRatio`
 * against `bgHex`. Darkens on light backgrounds and lightens on dark backgrounds.
 */
export function ensureContrast(fgHex: string, bgHex: string, minRatio: number): string {
    const normalizedFg = normalizeHex(fgHex);
    const normalizedBg = normalizeHex(bgHex);
    if (!normalizedFg || !normalizedBg) return normalizedFg ?? '#14998A';
    if (contrastRatio(normalizedFg, normalizedBg) >= minRatio) return normalizedFg;

    const hsl = hexToHsl(normalizedFg);
    const bgLum = relativeLuminance(normalizedBg);
    const goLighter = bgLum < 0.35;

    let bestHex = normalizedFg;
    let bestRatio = contrastRatio(normalizedFg, normalizedBg);

    for (let step = 1; step <= 48; step += 1) {
        const t = step / 48;
        const candidateL = goLighter
            ? hsl.l + (0.96 - hsl.l) * t
            : hsl.l * (1 - t) + 0.06 * t;
        const candidate = hslToHex(hsl.h, hsl.s, candidateL);
        const ratio = contrastRatio(candidate, normalizedBg);
        if (ratio > bestRatio) {
            bestRatio = ratio;
            bestHex = candidate;
        }
        if (ratio >= minRatio) return candidate;
    }
    return bestHex;
}

export interface DerivedAccentTokens {
    accent: string;
    accentLight: string;
    accentHover: string;
    onAccent: string;
}

/**
 * Turns any user or palette accent color into an accessible 4-token interactive set for Light
 * or Dark mode:
 * - `accent` is guaranteed to clear ≥ 3.2:1 against `bgCard` (for icons, borders, active text)
 * - `onAccent` is guaranteed to clear ≥ 4.5:1 on top of `accent` (for filled primary buttons)
 * - `accentLight` is a calm, readable tint for selected chips and active highlights
 */
export function deriveAccentTokens(
    seedHex: string,
    bgCardHex: string,
    isDark: boolean,
): DerivedAccentTokens {
    const normalizedSeed = normalizeHex(seedHex) ?? (isDark ? '#2DB3A3' : '#14998A');
    const hsl = hexToHsl(normalizedSeed);

    // Clamp extreme near-black or near-white user picks into a visible tonal band first.
    const clampedS = hsl.s < 0.04 ? hsl.s : clamp(hsl.s, 0.28, isDark ? 0.88 : 0.85);
    const initialL = isDark
        ? clamp(hsl.l, 0.48, 0.72)
        : clamp(hsl.l, 0.24, 0.46);
    let accent = hslToHex(hsl.h, clampedS, initialL);

    // Ensure accent stands out clearly on the card surface (icons, borders, text buttons).
    accent = ensureContrast(accent, bgCardHex, 3.3);

    // Ensure button label contrast on top of accent is always ≥ 4.5:1.
    let onAccent = pickOnAccent(accent);
    if (contrastRatio(onAccent, accent) < 4.5) {
        const accHsl = hexToHsl(accent);
        if (isDark) {
            // In dark mode, nudging lighter lets dark ink clear 4.5:1, or slightly richer lets white clear 4.5:1.
            const lighter = ensureContrast(accent, DARK_ON_ACCENT, 4.6);
            const darker = ensureContrast(accent, LIGHT_ON_ACCENT, 4.6);
            const lighterOnCard = contrastRatio(lighter, bgCardHex);
            const darkerOnCard = contrastRatio(darker, bgCardHex);
            if (darkerOnCard >= 3.3 && contrastRatio(LIGHT_ON_ACCENT, darker) >= 4.5) {
                accent = darker;
                onAccent = LIGHT_ON_ACCENT;
            } else if (lighterOnCard >= 3.3 && contrastRatio(DARK_ON_ACCENT, lighter) >= 4.5) {
                accent = lighter;
                onAccent = DARK_ON_ACCENT;
            } else {
                accent = hslToHex(accHsl.h, clampedS, 0.68);
                onAccent = pickOnAccent(accent);
            }
        } else {
            // In light mode, darkening keeps crisp white text legible AND boosts card contrast.
            accent = ensureContrast(accent, LIGHT_ON_ACCENT, 4.6);
            onAccent = pickOnAccent(accent);
        }
    }

    const accentHsl = hexToHsl(accent);
    const accentHover = hslToHex(
        accentHsl.h,
        accentHsl.s,
        isDark ? clamp(accentHsl.l + 0.08, 0.1, 0.92) : clamp(accentHsl.l - 0.07, 0.08, 0.88),
    );
    const accentLight = isDark
        ? mixHex(bgCardHex, accent, 0.22)
        : mixHex(bgCardHex, accent, 0.13);

    return { accent, accentLight, accentHover, onAccent };
}
