import { describe, expect, it } from 'vitest';
import { FIELD_PICTURE_SIZES, fieldPictureSize, isEditablePicture } from './fieldPicture';
import { sanitizeUntrustedHtml } from './templates';

describe('the size of a picture in a note', () => {
    it('names the widths it writes, and calls any other one its own', () => {
        for (const size of FIELD_PICTURE_SIZES) expect(fieldPictureSize(size.width)).toBe(size.key);
        expect(fieldPictureSize(' 50% ')).toBe('medium');
        expect(fieldPictureSize('240px')).toBe('other');
    });

    it('survives the field sanitizer, so the card shows the size that was chosen', () => {
        for (const size of FIELD_PICTURE_SIZES.filter((entry) => entry.width)) {
            const html = `<img src="kalp.jpg" style="width: ${size.width};">`;
            expect(sanitizeUntrustedHtml(html)).toBe(html);
        }
    });
});

describe('which pictures the photo editor takes', () => {
    it('takes a stored photo and nothing it would flatten or cannot read', () => {
        expect(isEditablePicture('kalp.jpg')).toBe(true);
        expect(isEditablePicture('ekg çizimi.PNG')).toBe(true);
        for (const name of ['', 'nabiz.gif', 'sema.SVG', 'https://x.test/a.png', 'data:image/png;base64,AA']) {
            expect(isEditablePicture(name), name).toBe(false);
        }
    });
});
