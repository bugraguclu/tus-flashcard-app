/**
 * The app's own "Multiple Choice" note type: a question with five options (A–E), the letter of
 * the correct one and an optional explanation, laid out the way TUS asks its questions.
 *
 * It is an ordinary standard note type built only from Anki template syntax, HTML and CSS, so a
 * deck exported to Anki shows the same card there. Card templates run no script here (the
 * sanitizer in lib/templateSecurity.ts strips it), so choosing an option on the question side is
 * a hidden radio button and its label, and the colours come from CSS: the card carries the
 * correct letter in `data-answer`, and a rule per letter marks that option.
 */

import type { NoteType } from './models';

/** This app's id for the built-in copy; one imported from a package keeps its own id. */
export const MULTIPLE_CHOICE_NOTE_TYPE_ID = 10;
export const MULTIPLE_CHOICE_NOTE_TYPE_NAME = 'Multiple Choice';

export const MULTIPLE_CHOICE_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
export type MultipleChoiceLetter = typeof MULTIPLE_CHOICE_LETTERS[number];

/** The field that holds the correct option's letter. */
export const MULTIPLE_CHOICE_ANSWER_FIELD = 'Answer';
const FIELD_NAMES = ['Question', ...MULTIPLE_CHOICE_LETTERS, MULTIPLE_CHOICE_ANSWER_FIELD, 'Explanation'] as const;

function optionRows(interactive: boolean): string {
    return MULTIPLE_CHOICE_LETTERS.map((letter) => {
        const id = `mcq-${letter.toLowerCase()}`;
        const body = `<span class="mcq-letter">${letter}</span><span class="mcq-text">{{${letter}}}</span>`;
        const row = interactive
            ? `<input class="mcq-input" type="radio" name="mcq" id="${id}"><label class="mcq-option" for="${id}" data-letter="${letter}">${body}</label>`
            : `<div class="mcq-option" data-letter="${letter}">${body}</div>`;
        return `{{#${letter}}}${row}{{/${letter}}}`;
    }).join('\n');
}

function card(side: 'question' | 'answer'): string {
    const className = side === 'answer' ? 'mcq mcq-revealed' : 'mcq';
    return `<div class="${className}" data-answer="{{text:${MULTIPLE_CHOICE_ANSWER_FIELD}}}">\n`
        + '<div class="mcq-stem">{{Question}}</div>\n'
        + `<div class="mcq-options">\n${optionRows(side === 'question')}\n</div>\n`
        + '</div>';
}

const QUESTION = card('question');
const ANSWER = `${card('answer')}\n\n<hr id=answer>\n\n`
    + '{{#Explanation}}<div class="mcq-explanation">{{Explanation}}</div>{{/Explanation}}';

/** The correct option: chosen and shown green on the question side, marked on the answer side. */
function correctRules(): string {
    return MULTIPLE_CHOICE_LETTERS.map((letter) => {
        const id = `#mcq-${letter.toLowerCase()}`;
        const answer = `.mcq[data-answer="${letter}" i]`;
        const option = `.mcq-option[data-letter="${letter}"]`;
        return `${answer} ${id}:checked + ${option},\n${answer}:has(.mcq-input:checked) ${option},\n${answer}.mcq-revealed ${option}`;
    }).join(',\n');
}

const CSS = `.card { font-family: arial; font-size: 20px; text-align: center; color: black; background-color: white; }
.mcq { text-align: left; max-width: 640px; margin: 0 auto; }
.mcq-stem { margin-bottom: 16px; line-height: 1.4; }
.mcq-options { display: flex; flex-direction: column; gap: 8px; }
.mcq-input { position: absolute; opacity: 0; pointer-events: none; }
.mcq-option { display: flex; align-items: flex-start; gap: 12px; padding: 10px 12px; border: 1px solid rgba(128, 128, 128, 0.35); border-radius: 12px; cursor: pointer; line-height: 1.35; }
.mcq-letter { flex: none; width: 26px; height: 26px; border-radius: 13px; border: 1px solid rgba(128, 128, 128, 0.5); display: inline-flex; align-items: center; justify-content: center; font-size: 15px; font-weight: bold; }
.mcq-text { flex: 1; min-width: 0; padding-top: 1px; }
.mcq-revealed .mcq-option { cursor: default; }
.mcq-input:checked + .mcq-option { border-color: #d93025; background-color: rgba(217, 48, 37, 0.10); }
.mcq-input:checked + .mcq-option .mcq-letter { border-color: #d93025; background-color: #d93025; color: white; }
${correctRules()} { border-color: #1e8e3e; background-color: rgba(30, 142, 62, 0.12); }
${correctRules().split(',\n').map((selector) => `${selector} .mcq-letter`).join(',\n')} { border-color: #1e8e3e; background-color: #1e8e3e; color: white; }
.mcq-explanation { text-align: left; max-width: 640px; margin: 0 auto; line-height: 1.45; }
.nightMode .mcq-input:checked + .mcq-option { background-color: rgba(242, 139, 130, 0.16); }`;

export const MULTIPLE_CHOICE_NOTE_TYPE: NoteType = {
    id: MULTIPLE_CHOICE_NOTE_TYPE_ID,
    name: MULTIPLE_CHOICE_NOTE_TYPE_NAME,
    kind: 'standard',
    fields: FIELD_NAMES.map((name, ord) => ({ name, ord, sticky: false, rtl: false })),
    templates: [{ name: 'Card 1', ord: 0, qfmt: QUESTION, afmt: ANSWER }],
    css: CSS,
    sortFieldIdx: 0,
    mod: 0,
};

/** Whether a note type is the multiple-choice type, by id or by its stock shape (a copy, an import). */
export function isMultipleChoiceNoteType(noteType: Pick<NoteType, 'id' | 'kind' | 'fields'> | null | undefined): boolean {
    if (!noteType || noteType.kind !== 'standard') return false;
    if (noteType.id === MULTIPLE_CHOICE_NOTE_TYPE_ID) return true;
    const names = noteType.fields.map((field) => field.name);
    return names.length === FIELD_NAMES.length && FIELD_NAMES.every((name, index) => names[index] === name);
}

/** The letter a stored answer field names, read the way the card's CSS reads it; null if none. */
export function multipleChoiceAnswerLetter(value: string): MultipleChoiceLetter | null {
    const text = value.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim().toUpperCase();
    return (MULTIPLE_CHOICE_LETTERS as readonly string[]).includes(text) ? text as MultipleChoiceLetter : null;
}

/** Why a multiple-choice note cannot be added as it stands, or null when it can. */
export type MultipleChoiceProblem = 'options' | 'answer' | 'emptyAnswerOption';

/**
 * A question needs at least two options and a correct letter whose option has text; a picture
 * counts as text. Fields are in the note type's order (Question, A–E, Answer, Explanation).
 */
export function multipleChoiceProblem(fields: readonly string[]): MultipleChoiceProblem | null {
    const filled = (value: string | undefined) => Boolean(value)
        && (/<(?:img|audio|video)\b/i.test(value!) || value!.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim() !== '');
    const options = MULTIPLE_CHOICE_LETTERS.map((_, index) => fields[index + 1]);
    if (options.filter(filled).length < 2) return 'options';
    const letter = multipleChoiceAnswerLetter(fields[MULTIPLE_CHOICE_LETTERS.length + 1] ?? '');
    if (!letter) return 'answer';
    if (!filled(options[MULTIPLE_CHOICE_LETTERS.indexOf(letter)])) return 'emptyAnswerOption';
    return null;
}
