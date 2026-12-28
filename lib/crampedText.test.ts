import { describe, expect, it } from 'vitest';
import { isCrampedText } from './crampedText';
import { textSizeMultiplier } from './textScale';

describe('a window too narrow for its text', () => {
    it('is the narrowest iPhone with a large text step', () => {
        expect(isCrampedText(320, textSizeMultiplier('large'))).toBe(true);
        expect(isCrampedText(320, textSizeMultiplier('xlarge'))).toBe(true);
    });

    it('is never the designed text size, nor an ordinary iPhone at any step of ours', () => {
        expect(isCrampedText(320, 1)).toBe(false);
        for (const width of [375, 390, 393, 440, 1024]) expect(isCrampedText(width, textSizeMultiplier('xlarge'))).toBe(false);
    });

    it('counts the system text size too', () => {
        expect(isCrampedText(393, 1.3 * 1.35)).toBe(true);
    });

    it('takes the width a fuller row needs', () => {
        expect(isCrampedText(320, 1, 350)).toBe(true);
        expect(isCrampedText(375, 1, 350)).toBe(false);
        expect(isCrampedText(375, 1.15, 350)).toBe(true);
    });

    it('waits for a window that has a size', () => {
        expect(isCrampedText(0, 1.3)).toBe(false);
    });
});
