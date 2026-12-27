// Where the web build's focus ring goes on each kind of control.
import { describe, expect, it } from 'vitest';
import { FOCUS_RING_CSS, focusShapeOf } from './webFocusRing';

const PAGE = { left: 0, top: 0, right: 390, bottom: 800 };
const box = (left: number, top: number, width: number, height: number) => ({ left, top, right: left + width, bottom: top + height });

describe('focusShapeOf', () => {
    it('rings a filled button outside, clear of its face', () => {
        expect(focusShapeOf({ rect: box(20, 100, 350, 50), clip: PAGE, faced: true, textField: false })).toBe('face');
    });

    it('moves the ring inside a face that something would cut', () => {
        expect(focusShapeOf({ rect: box(2, 100, 350, 50), clip: PAGE, faced: true, textField: false })).toBe('clipped');
        expect(focusShapeOf({ rect: box(20, 754, 350, 44), clip: PAGE, faced: true, textField: false })).toBe('clipped');
    });

    it('rings a row or an icon button inside its touch area, wherever it stands', () => {
        expect(focusShapeOf({ rect: box(0, 100, 390, 56), clip: PAGE, faced: false, textField: false })).toBe('plain');
        expect(focusShapeOf({ rect: box(100, 100, 44, 44), clip: PAGE, faced: false, textField: false })).toBe('plain');
    });

    it('rings words that are too low to hold a ring just around them', () => {
        expect(focusShapeOf({ rect: box(100, 100, 80, 20), clip: PAGE, faced: false, textField: false })).toBe('words');
        // At the window's edge even a small one keeps its whole ring, inside.
        expect(focusShapeOf({ rect: box(1, 80, 32, 42), clip: PAGE, faced: false, textField: false })).toBe('plain');
    });

    it('rings a button whose words reach its edges outside, unless that would be cut', () => {
        const link = { rect: box(100, 100, 82, 44), clip: PAGE, faced: false, textField: false };
        expect(focusShapeOf({ ...link, inner: 0 })).toBe('words');
        expect(focusShapeOf({ ...link, inner: 12 })).toBe('plain');
        expect(focusShapeOf({ ...link, rect: box(0, 100, 390, 44), inner: 0 })).toBe('plain');
    });

    it('rings a field over its border and leaves a bare one to its caret', () => {
        expect(focusShapeOf({ rect: box(0, 100, 390, 44), clip: PAGE, faced: true, textField: true })).toBe('field');
        expect(focusShapeOf({ rect: box(0, 100, 390, 44), clip: PAGE, faced: false, textField: true })).toBeNull();
    });
});

describe('FOCUS_RING_CSS', () => {
    it('has one width and one colour', () => {
        const outlines = [...FOCUS_RING_CSS.matchAll(/outline: ([^;]+);/g)].map((match) => match[1]);
        expect(new Set(outlines)).toEqual(new Set(['none !important', '2px solid var(--tus-focus-ring) !important']));
    });
});
