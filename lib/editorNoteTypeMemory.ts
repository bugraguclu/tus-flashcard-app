import { getDbSetting, setDbSetting } from './dbSettings';
const GLOBAL = 'editor_last_note_type_v1';
const key = (deckId: number) => `${GLOBAL}:deck:${deckId}`;
/** Settings › Editing › "Question type for new cards": which side of the Add screen's type switch a new note opens on. */
export type NewCardQuestionType = 'classic' | 'multipleChoice';

/**
 * The note type a new note opens with. The learner's question type picks the side of the type
 * switch: `multipleChoice` opens on the Multiple Choice type while one is available; `classic`
 * opens on the last other type used in the destination deck, else anywhere, else Basic. Without
 * `choiceIds` every remembered type counts, as before the setting existed.
 */
export function getEditorNoteType(
    deckId: number | null,
    availableIds: number[],
    questionType: NewCardQuestionType = 'classic',
    choiceIds: readonly number[] = [],
): number {
    if (questionType === 'multipleChoice') {
        const choice = choiceIds.find((id) => availableIds.includes(id));
        if (choice !== undefined) return choice;
    }
    const classicIds = availableIds.filter((id) => !choiceIds.includes(id));
    const candidates = classicIds.length > 0 ? classicIds : availableIds;
    const deckType = deckId === null ? NaN : Number(getDbSetting(key(deckId)));
    const globalType = Number(getDbSetting(GLOBAL));
    if (candidates.includes(deckType)) return deckType;
    if (candidates.includes(globalType)) return globalType;
    return candidates.includes(1) ? 1 : candidates[0] ?? 1;
}
/** Called inside the successful Add mutation, before its durable flush. */
export function rememberEditorNoteType(deckId: number, noteTypeId: number): () => void {
    const previousDeck = getDbSetting(key(deckId));
    const previousGlobal = getDbSetting(GLOBAL);
    setDbSetting(key(deckId), String(noteTypeId));
    setDbSetting(GLOBAL, String(noteTypeId));
    return () => {
        setDbSetting(key(deckId), previousDeck ?? "");
        setDbSetting(GLOBAL, previousGlobal ?? "");
    };
}
