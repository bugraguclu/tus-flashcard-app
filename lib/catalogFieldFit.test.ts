import { describe, expect, it } from 'vitest';
import { fitFieldsToNoteType } from './catalogFieldFit';

describe('fitFieldsToNoteType', () => {
    it('returns a note that fits as it is', () => {
        expect(fitFieldsToNoteType(['Metin', 'Ek'], 2)).toEqual(['Metin', 'Ek']);
        expect(fitFieldsToNoteType(['Metin'], 2)).toEqual(['Metin']);
    });

    it('drops trailing fields that hold nothing', () => {
        expect(fitFieldsToNoteType(['Metin', 'Ek', '', '<br>', '<div><br></div>', '&nbsp; '], 2)).toEqual(['Metin', 'Ek']);
    });

    it('moves the text of dropped fields under the last field kept, in order', () => {
        expect(fitFieldsToNoteType(['Metin', 'Ek', '', 'Bir', '', 'İki'], 2)).toEqual(['Metin', 'Ek<br><br>Bir<br><br>İki']);
        expect(fitFieldsToNoteType(['Metin', '', 'Bir'], 2)).toEqual(['Metin', 'Bir']);
    });

    it('treats an image or a sound alone as content', () => {
        expect(fitFieldsToNoteType(['Metin', '', '<img src="a.png">', '[sound:b.mp3]'], 2))
            .toEqual(['Metin', '<img src="a.png"><br><br>[sound:b.mp3]']);
    });

    it('never touches the first field of a two-field note type, so cloze cards stay as generated', () => {
        const fitted = fitFieldsToNoteType(['{{c1::A}} {{c2::B}}', '', '{{c3::C}}'], 2);
        expect(fitted[0]).toBe('{{c1::A}} {{c2::B}}');
    });

    it('leaves the fields alone when the note type cannot be read', () => {
        expect(fitFieldsToNoteType(['Metin', 'Ek', 'Üç'], 0)).toEqual(['Metin', 'Ek', 'Üç']);
    });
});
