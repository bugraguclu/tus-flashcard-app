import { checksumFieldText } from './noteChecksum';
import { stripTags } from './linearHtml';

export interface EditorDraftState {
    question?: string;
    answer?: string;
    reverseAnswer?: string;
    fields?: string[];
    cardTypeId: number;
    deckId: number | null;
    tags: string[];
}

/**
 * Anki refuses to add a note whose first field holds no text ("The first field is empty"): that
 * field is the note's sort field and the key its duplicate check uses. Markup, `&nbsp;` and
 * spaces are not text; a picture or a sound is. Editing an existing note is not held to it.
 * https://docs.ankiweb.net/editing.html#adding-cards-and-notes
 */
export function isFirstFieldEmpty(value: string | undefined): boolean {
    return checksumFieldText(value ?? '').trim() === '';
}

/**
 * Returns true if a field has no visible user content or media attachments.
 * Empty strings, whitespace, and empty HTML container tags (<p></p>, <br>, <div></div>, &nbsp;)
 * are considered blank so that browser/WebKit artifacts do not register as dirty card edits.
 */
export function isFieldContentBlank(value: string | undefined): boolean {
    if (!value || typeof value !== 'string') return true;
    if (/\[sound:[^\]]+\]/i.test(value)) return false;
    if (/<\s*(?:img|video|audio)\b/i.test(value)) return false;
    const plainText = stripTags(value)
        .replace(/&nbsp;/gi, ' ')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&amp;/gi, '&')
        .trim();
    return plainText.length === 0;
}

export function isDraftContentBlank(draft: EditorDraftState): boolean {
    if (Array.isArray(draft.fields)) {
        return draft.fields.every((field) => isFieldContentBlank(field));
    }
    return isFieldContentBlank(draft.question)
        && isFieldContentBlank(draft.answer)
        && (draft.cardTypeId !== 7 || isFieldContentBlank(draft.reverseAnswer));
}

function normalizeField(value: string): string {
    if (isFieldContentBlank(value)) return '';
    return value
        .normalize('NFC')
        .replace(/\r\n?/g, '\n')
        .trim();
}

function normalizeTags(tags: string[]): string[] {
    return [...new Set(
        tags
            .map((tag) => tag.normalize('NFC').trim())
            .filter(Boolean),
    )].sort();
}

/**
 * Returns a stable representation of the card values that are persisted by the editor.
 * In add mode (!isEditing), destination deck selection is a destination picker, not an edit to
 * card content. Selecting a deck or changing note types on an empty card does not create dirty
 * card state.
 */
export function editorDraftKey(state: EditorDraftState, isEditing = false): string {
    const rawFields = Array.isArray(state.fields)
        ? state.fields
        : (state.cardTypeId === 7
            ? [state.question ?? '', state.answer ?? '', state.reverseAnswer ?? '']
            : [state.question ?? '', state.answer ?? '']);

    return JSON.stringify({
        fields: rawFields.map(normalizeField),
        cardTypeId: state.cardTypeId,
        deckId: isEditing ? state.deckId : null,
        tags: normalizeTags(state.tags),
    });
}

export function hasEditorDraftChanged(
    initialKey: string | null,
    current: EditorDraftState,
    isEditing = false,
): boolean {
    if (initialKey === null) return false;

    // In add mode, if card content is blank, never treat the draft as dirty.
    // Changing decks or note types on an empty new card must never prompt to discard changes.
    if (!isEditing && isDraftContentBlank(current)) {
        return false;
    }

    return initialKey !== editorDraftKey(current, isEditing);
}

/**
 * Once a note has been added, ✓ on the cleared Add screen means "done": with nothing typed into
 * an unpinned field it closes the screen rather than refusing an empty note. Pinned fields keep
 * the last note's text on purpose, so they are not new content; when every field is pinned the
 * save goes ahead as usual.
 */
export function isAddScreenFinished(
    fields: readonly string[],
    pinned: readonly boolean[],
    notesAdded: number,
): boolean {
    if (notesAdded <= 0) return false;
    const unpinned = fields.filter((_, index) => !pinned[index]);
    return unpinned.length > 0 && unpinned.every((value) => isFieldContentBlank(value));
}
