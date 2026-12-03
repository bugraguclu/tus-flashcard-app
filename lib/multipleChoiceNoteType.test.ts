import { describe, expect, it } from 'vitest';
import { BUILTIN_NOTE_TYPES, type Note } from './models';
import {
    isMultipleChoiceNoteType,
    MULTIPLE_CHOICE_NOTE_TYPE,
    MULTIPLE_CHOICE_NOTE_TYPE_ID,
    multipleChoiceAnswerLetter,
    multipleChoiceProblem,
} from './multipleChoiceNoteType';
import { countCardsForNote, renderCardHtml } from './templates';

function note(fields: string[]): Note {
    return {
        id: 1, guid: 'g', noteTypeId: MULTIPLE_CHOICE_NOTE_TYPE_ID, mod: 0, usn: -1, tags: [],
        fields, sfld: fields[0], csum: 0, flags: 0,
    };
}

/** The rendered side without the stylesheet in front of it. */
function body(html: string): string {
    return html.slice(html.lastIndexOf('</style>'));
}

const FIELDS = ['Hangisi bir beta-laktamdır?', 'Gentamisin', 'Sefazolin', 'Klindamisin', 'Vankomisin', 'Linezolid', 'B', 'Sefalosporinler beta-laktamdır.'];

describe('multiple-choice note type', () => {
    it('is a built-in with a question, five options, the answer letter and an explanation', () => {
        expect(BUILTIN_NOTE_TYPES).toContain(MULTIPLE_CHOICE_NOTE_TYPE);
        expect(MULTIPLE_CHOICE_NOTE_TYPE.fields.map((field) => field.name))
            .toEqual(['Question', 'A', 'B', 'C', 'D', 'E', 'Answer', 'Explanation']);
        expect(countCardsForNote(MULTIPLE_CHOICE_NOTE_TYPE, note(FIELDS))).toBe(1);
    });

    it('asks with every option as a radio choice and names the correct letter for the CSS', () => {
        const html = renderCardHtml(MULTIPLE_CHOICE_NOTE_TYPE, note(FIELDS), 0, 'question');
        expect(html).toContain('data-answer="B"');
        expect(html.match(/type="radio"/g)).toHaveLength(5);
        expect(html).toContain('Sefazolin');
        expect(html).not.toContain('Sefalosporinler beta-laktamdır.');
        expect(body(html)).not.toContain('mcq-revealed');
    });

    it('answers with the correct option marked and the explanation under it', () => {
        const html = renderCardHtml(MULTIPLE_CHOICE_NOTE_TYPE, note(FIELDS), 0, 'answer');
        expect(html).toContain('class="mcq mcq-revealed" data-answer="B"');
        expect(html).not.toContain('type="radio"');
        expect(html).toContain('<hr id=answer>');
        expect(html).toContain('Sefalosporinler beta-laktamdır.');
        expect(html).toContain('.mcq[data-answer="B" i].mcq-revealed .mcq-option[data-letter="B"]');
    });

    it('leaves out an empty option, as a test with four choices has', () => {
        const fields = [...FIELDS];
        fields[5] = '';
        const html = renderCardHtml(MULTIPLE_CHOICE_NOTE_TYPE, note(fields), 0, 'question');
        expect(html.match(/type="radio"/g)).toHaveLength(4);
        expect(body(html)).not.toContain('data-letter="E"');
    });

    it('reads the answer letter the way the card does', () => {
        expect(multipleChoiceAnswerLetter('c')).toBe('C');
        expect(multipleChoiceAnswerLetter('<b>D</b>&nbsp;')).toBe('D');
        expect(multipleChoiceAnswerLetter('F')).toBeNull();
        expect(multipleChoiceAnswerLetter('')).toBeNull();
    });

    it('is recognised by id or by its field layout, never by a look-alike', () => {
        expect(isMultipleChoiceNoteType(MULTIPLE_CHOICE_NOTE_TYPE)).toBe(true);
        expect(isMultipleChoiceNoteType({ ...MULTIPLE_CHOICE_NOTE_TYPE, id: 123456 })).toBe(true);
        expect(isMultipleChoiceNoteType(BUILTIN_NOTE_TYPES[0])).toBe(false);
        expect(isMultipleChoiceNoteType({ ...MULTIPLE_CHOICE_NOTE_TYPE, id: 123456, kind: 'cloze' })).toBe(false);
    });

    it('refuses a note without two options, a correct letter, or text in the chosen option', () => {
        expect(multipleChoiceProblem(FIELDS)).toBeNull();
        expect(multipleChoiceProblem(['Q', 'Bir', '', '', '', '', 'A', ''])).toBe('options');
        expect(multipleChoiceProblem(['Q', 'Bir', 'İki', '', '', '', '', ''])).toBe('answer');
        expect(multipleChoiceProblem(['Q', 'Bir', 'İki', '', '', '', 'D', ''])).toBe('emptyAnswerOption');
        expect(multipleChoiceProblem(['Q', '<img src="a.png">', 'İki', '', '', '', 'a', ''])).toBeNull();
    });
});
