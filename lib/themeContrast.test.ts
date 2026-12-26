import { describe, expect, it } from 'vitest';
import { resolveThemeColors, type ColorScheme } from '../constants/theme';

/** WCAG 2.2 relative luminance and contrast ratio. https://www.w3.org/TR/WCAG22/#contrast-minimum */
function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5].map((at) => {
        const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
        return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
    const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (light + 0.05) / (dark + 0.05);
}

const SURFACES = [
    'bgPrimary', 'bgSecondary', 'bgCard', 'bgSidebar', 'bgInput', 'reviewerCard', 'rowPressed',
    'accentLight', 'dangerBg', 'warningBg', 'successBg', 'infoBg',
] as const satisfies readonly (keyof ColorScheme)[];

describe.each(['light', 'dark'] as const)('small grey text in the %s theme', (mode) => {
    const { colors } = resolveThemeColors(mode, mode);

    it.each(SURFACES)('reads on %s', (surface) => {
        expect(contrast(colors.textMuted, colors[surface])).toBeGreaterThanOrEqual(4.5);
        expect(contrast(colors.textSecondary, colors[surface])).toBeGreaterThanOrEqual(4.5);
    });

    it('stays a step quieter than secondary text', () => {
        expect(contrast(colors.textMuted, colors.bgCard)).toBeLessThan(contrast(colors.textSecondary, colors.bgCard) - 0.5);
    });
});
