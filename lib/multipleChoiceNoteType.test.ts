import { describe, expect, it } from 'vitest';
import { BUILTIN_NOTE_TYPES, type Note } from './models';
import {
    bindMultipleChoicePickReporter,
    isMultipleChoiceNoteType,
    MULTIPLE_CHOICE_NOTE_TYPE,
    MULTIPLE_CHOICE_NOTE_TYPE_ID,
    MULTIPLE_CHOICE_PICK_REPORTER,
    multipleChoiceAnswerLetter,
    multipleChoiceAnswerValue,
    multipleChoiceAutoGrade,
    multipleChoiceProblem,
    multipleChoiceProblemField,
    parseMultipleChoicePickMessage,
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

    it('names the field a refused note is corrected in', () => {
        expect(multipleChoiceProblemField(['Q', 'Bir', '<br>', '', '', '', 'A', ''], 'options')).toBe(2);
        expect(multipleChoiceProblemField(['Q', 'Bir', 'İki', '', '', '', '', ''], 'answer')).toBe(6);
        expect(multipleChoiceProblemField(['Q', 'Bir', 'İki', '', '', '', 'D', ''], 'emptyAnswerOption')).toBe(4);
    });
});

describe('multiple-choice automatic grading', () => {
    it('gives Good for a correct first pick and Again for a wrong pick or none', () => {
        expect(multipleChoiceAutoGrade('B', 'B')).toEqual({ outcome: 'correct', grade: 3 });
        expect(multipleChoiceAutoGrade('b', '<b>B</b>')).toEqual({ outcome: 'correct', grade: 3 });
        expect(multipleChoiceAutoGrade('C', 'B')).toEqual({ outcome: 'wrong', grade: 1 });
        expect(multipleChoiceAutoGrade(null, 'B')).toEqual({ outcome: 'none', grade: 1 });
        // A note whose answer is not a letter can never be picked correctly.
        expect(multipleChoiceAutoGrade('A', 'Sefazolin')).toEqual({ outcome: 'wrong', grade: 1 });
    });

    it('reads the Answer field by name and the bridge message by its prefix', () => {
        expect(multipleChoiceAnswerValue(MULTIPLE_CHOICE_NOTE_TYPE, FIELDS)).toBe('B');
        expect(parseMultipleChoicePickMessage('MCQ:d')).toBe('D');
        expect(parseMultipleChoicePickMessage('MCQ:F')).toBeNull();
        expect(parseMultipleChoicePickMessage('TAP:0.5:0.5')).toBeNull();
    });

    it('reports the letter of a picked option, and nothing for any other field', () => {
        let listener: ((event: Event) => void) | null = null;
        const doc = { addEventListener: (_type: string, handler: (event: Event) => void) => { listener = handler; } } as unknown as Document;
        const picks: string[] = [];
        bindMultipleChoicePickReporter(doc, (letter) => picks.push(letter));
        const input = (className: string, checked: boolean) => ({
            classList: { contains: (name: string) => name === className },
            checked,
            nextElementSibling: { getAttribute: () => 'D' },
        });
        listener!({ target: input('mcq-input', true) } as unknown as Event);
        listener!({ target: input('mcq-input', false) } as unknown as Event);
        listener!({ target: input('other', true) } as unknown as Event);
        expect(picks).toEqual(['D']);
        // The native script reads the same markup the template draws.
        expect(MULTIPLE_CHOICE_PICK_REPORTER).toContain("'MCQ:' + letter");
        expect(renderCardHtml(MULTIPLE_CHOICE_NOTE_TYPE, note(FIELDS), 0, 'question'))
            .toContain('<input class="mcq-input" type="radio" name="mcq" id="mcq-d"><label class="mcq-option" for="mcq-d" data-letter="D">');
    });
});
