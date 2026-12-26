import { describe, expect, it } from 'vitest';
import { CARET_MARGIN, caretRevealOffset } from './caretReveal';

/** An iPhone 17 with the keyboard up: the form shows from 100 down to the toolbar at 455. */
const view = { offset: 0, viewTop: 100, viewBottom: 455 };

describe('keeping the typed line above the keyboard', () => {
    it('leaves the form alone while the line is in view', () => {
        expect(caretRevealOffset({ ...view, caretTop: 300, caretBottom: 322 })).toBeNull();
    });

    it('scrolls a line under the toolbar up to just above it', () => {
        expect(caretRevealOffset({ ...view, caretTop: 500, caretBottom: 522 })).toBe(522 + CARET_MARGIN - 455);
        expect(caretRevealOffset({ ...view, offset: 80, caretTop: 460, caretBottom: 482 })).toBe(80 + 482 + CARET_MARGIN - 455);
    });

    it('brings back a line scrolled off the top, never past the start of the form', () => {
        expect(caretRevealOffset({ ...view, offset: 200, caretTop: 60, caretBottom: 82 })).toBe(200 - (100 + CARET_MARGIN - 60));
        expect(caretRevealOffset({ ...view, offset: 10, caretTop: 60, caretBottom: 82 })).toBe(0);
        expect(caretRevealOffset({ ...view, offset: 0, caretTop: 105, caretBottom: 127 })).toBeNull();
    });

    it('shows the end of a line taller than the area, and does not swing back', () => {
        const once = caretRevealOffset({ ...view, offset: 40, caretTop: 200, caretBottom: 900 })!;
        const moved = once - 40;
        expect(moved).toBe(900 + CARET_MARGIN - 455);
        expect(caretRevealOffset({ ...view, offset: once, caretTop: 200 - moved, caretBottom: 900 - moved })).toBeNull();
    });

    it('does nothing before the form has a size', () => {
        expect(caretRevealOffset({ offset: 0, viewTop: 0, viewBottom: 0, caretTop: 10, caretBottom: 30 })).toBeNull();
    });
});
