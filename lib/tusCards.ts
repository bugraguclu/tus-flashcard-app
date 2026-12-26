import {
    generateGuid,
    checksumField,
    BUILTIN_NOTE_TYPES,
    subjectToDeckId,
    type Note,
    type AnkiCard,
} from './models';
import { firstFieldChecksums, sortFieldText } from './noteChecksum';
import { clozeNumbersForNote, shouldGenerateCard } from './templates';
import { getDB } from './db';
import { TUS_CARDS } from './data';
import { resolveSubjectDeckId } from './subjects';
import { isCatalogCard, isCatalogNote, PaidCatalogProtectionError } from './catalogProtection';
import { translateActive } from './i18n';
import { getNoteType } from './noteTypeStore';
import { updateAnkiCardData } from './fsrsCardData';
import { learningLeftAfterDeckMove } from './deckPresetSteps';
import { filteredCardAtHome } from './filteredCardHome';
import {
    createCardForNote,
    notePositionForPass,
    createNote,
    deleteNote,
    getAnkiCard,
    getCardsForNote,
    getNote,
    saveAnkiCard,
    saveNote,
} from './noteStore';

/**
 * TUS-card shaped note writes: the note editor's create, update and delete path, the first-field
 * lookup the legacy importer dedupes by, and the one-time migration of the bundled TUS cards.
 */

/** Converts the original bundled TUS cards into notes. */
export function migrateTusCardsToNotes(): { notesCreated: number; cardsCreated: number } {
    const db = getDB();

    // Check if already migrated
    const existingCount = db.getFirstSync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM notes');
    if (existingCount && existingCount.cnt > 0) {
        return { notesCreated: 0, cardsCreated: 0 };
    }

    let notesCreated = 0;
    let cardsCreated = 0;

    // Legacy bundled questions now enter the collection as Anki's stock Basic type.
    const basicNoteType = getNoteType(1) ?? BUILTIN_NOTE_TYPES.find(nt => nt.id === 1)!;

    db.execSync('BEGIN TRANSACTION;');
    try {
        for (const oldCard of TUS_CARDS) {
            const deckId = subjectToDeckId(oldCard.subject);
            const fields = [oldCard.question, oldCard.answer];
            const sfld = fields[0];

            const note: Note = {
                id: oldCard.id * 1000, // avoid collisions
                guid: generateGuid(),
                noteTypeId: basicNoteType.id,
                mod: Math.floor(Date.now() / 1000),
                usn: -1,
                tags: [oldCard.subject, oldCard.topic.replace(/\s+/g, '-')],
                fields,
                sfld,
                csum: checksumField(sfld),
                flags: 0,
            };

            saveNote(note);
            notesCreated++;

            // Create one card per template
            for (let ord = 0; ord < basicNoteType.templates.length; ord++) {
                const ankiCard: AnkiCard = {
                    id: note.id + ord,
                    noteId: note.id,
                    deckId,
                    ord,
                    mod: note.mod,
                    usn: -1,
                    type: 0,
                    queue: 0,
                    due: oldCard.id, // position
                    ivl: 0,
                    factor: 0,       // new cards have no ease until they graduate
                    reps: 0,
                    lapses: 0,
                    left: 0,
                    odue: 0,
                    odid: 0,
                    flags: 0,
                    lastReview: 0,
                };
                saveAnkiCard(ankiCard);
                cardsCreated++;
            }
        }
        db.execSync('COMMIT;');
    } catch (e) {
        db.execSync('ROLLBACK;');
        throw e;
    }

    return { notesCreated, cardsCreated };
}

/**
 * Find an existing bundled/basic card by its question (first field), matching how Anki dedupes text imports
 * (first field within a note type). Returns the primary card id of the first match, or null.
 * The `csum` filter narrows candidates in SQL, accepting Anki's checksum and the legacy local one;
 * the exact trimmed compare then rejects hash collisions, exactly like the import path.
 */
export function findTusCardIdByFirstField(question: string): number | null {
    const db = getDB();
    const target = question.trim();
    const rows = firstFieldChecksums(question).flatMap((csum) => db.getAllSync<{ cardId: number; noteData: string }>(
        `SELECT c.id AS cardId, n.data AS noteData
         FROM notes n
         JOIN anki_cards c ON c.noteId = n.id
         WHERE n.csum = ? AND n.noteTypeId IN (1, 4)
         ORDER BY c.ord`,
        csum,
    ));

    for (const row of rows) {
        try {
            const field0 = (JSON.parse(row.noteData) as { fields?: string[] }).fields?.[0];
            if (typeof field0 === 'string' && field0.trim() === target) {
                return row.cardId;
            }
        } catch {
            // Skip a note row whose data blob will not parse.
        }
    }

    return null;
}

export function createTusCard(input: {
    /** Legacy grouping metadata. New Anki-style editor cards use deckId instead. */
    subject?: string;
    topic?: string;
    tags?: string[];
    question: string;
    answer: string;
    /** Explicit target deck (Anki's add-dialog deck picker); legacy calls may omit it. */
    deckId?: number;
    /** Anki stock note type id. Defaults to Basic (1). */
    noteTypeId?: number;
    /** Value for Anki's Add Reverse field (type 7); legacy type 6 keeps its old override. */
    reverseAnswer?: string;
    /** Complete field list supplied by an external add-note integration or dynamic editor. */
    fieldValues?: string[];
}): { note: Note; card: AnkiCard; cards: AnkiCard[] } {
    const noteTypeId = input.noteTypeId ?? 1;
    const noteType = getNoteType(noteTypeId) ?? BUILTIN_NOTE_TYPES.find((entry) => entry.id === noteTypeId);
    if (!noteType) throw new Error(`Unknown note type: ${noteTypeId}`);
    const topic = input.topic?.trim() ?? '';
    const deckId = input.deckId ?? (input.subject ? resolveSubjectDeckId(input.subject) : 1);
    const tags = input.tags ?? [
        input.subject,
        topic ? topic.replace(/\s+/g, '-') : undefined,
    ].filter((tag): tag is string => Boolean(tag));

    const fields = noteType.fields.map((_, index) => input.fieldValues?.[index] ?? '');
    if (Array.isArray(input.fieldValues) && input.fieldValues.length > 0) {
        input.fieldValues.forEach((val, index) => {
            if (index < fields.length) fields[index] = val;
        });
    } else {
        fields[0] = input.question;
        if (fields.length > 1) fields[1] = input.answer;
        if (noteTypeId === 7 && fields.length > 2) fields[2] = (input.reverseAnswer ?? '').trim();
        if ([4, 5, 6].includes(noteTypeId) && fields.length > 2) fields[2] = topic;
        if (noteTypeId === 6 && fields.length > 3) fields[3] = (input.reverseAnswer ?? '').trim();
    }

    const { note, cards } = createNote(noteType, fields, deckId, tags);

    return { note, card: cards[0], cards };
}

/** What a save from the note editor may change; `fieldValues` gives every field in order. */
export interface TusCardEdit {
    subject?: string;
    topic?: string;
    tags?: string[];
    question: string;
    answer: string;
    reverseAnswer?: string;
    deckId?: number;
    fieldValues?: string[];
}

export interface TusCardEditResult {
    note: Note;
    card: AnkiCard;
    /**
     * The save added a card (a new cloze number or template) or moved this one to another deck.
     * Otherwise only the note changed, and a study session keeps its queue (as Anki's does).
     */
    cardsChanged: boolean;
}

/**
 * Saves an edited note: its fields and tags, the cards the new text asks for, and the deck. All of
 * it lands or none does, so a full device cannot leave the new text without its card behind a
 * "could not save" message.
 */
export function updateTusCardByCardId(cardId: number, input: TusCardEdit): TusCardEditResult | null {
    const db = getDB();
    // A savepoint also works inside a caller's own transaction, as Find and Replace uses.
    db.execSync('SAVEPOINT update_note');
    try {
        const result = writeCardEdit(cardId, input);
        db.execSync('RELEASE update_note');
        return result;
    } catch (error) {
        db.execSync('ROLLBACK TO update_note; RELEASE update_note');
        throw error;
    }
}

function writeCardEdit(cardId: number, input: TusCardEdit): TusCardEditResult | null {
    const card = getAnkiCard(cardId);
    if (!card) return null;

    const note = getNote(card.noteId);
    if (!note) return null;

    if (isCatalogCard(card) || isCatalogNote(note)) {
        if (input.deckId !== undefined && input.deckId !== card.deckId) {
            throw new PaidCatalogProtectionError(translateActive('catalog.cardsNotMovable'));
        }
        if (input.subject !== undefined && resolveSubjectDeckId(input.subject) !== card.deckId) {
            throw new PaidCatalogProtectionError(translateActive('catalog.cardsNotMovable'));
        }
    }

    const noteType = getNoteType(note.noteTypeId);
    // The legacy question/answer shape needs two fields. Values given field by field set the
    // count themselves, so a note of a one-field type keeps its one field: padding it to two left
    // the note with a field its type does not have.
    const byField = Array.isArray(input.fieldValues) && input.fieldValues.length > 0;
    const fieldCount = Math.max(
        noteType?.fields.length ?? 2,
        note.fields.length,
        input.fieldValues?.length ?? 0,
        byField ? 1 : 2,
    );
    const fields = [...note.fields];
    fields.length = fieldCount;
    for (let i = 0; i < fieldCount; i++) fields[i] = fields[i] ?? '';

    if (Array.isArray(input.fieldValues) && input.fieldValues.length > 0) {
        input.fieldValues.forEach((val, i) => {
            fields[i] = val;
        });
    } else {
        fields[0] = input.question;
        fields[1] = input.answer;
        if (input.topic !== undefined && (note.noteTypeId === 4 || note.noteTypeId === 5 || note.noteTypeId === 6)) {
            fields[2] = input.topic;
        }
        if (note.noteTypeId === 6 && input.reverseAnswer !== undefined) fields[3] = input.reverseAnswer.trim();
        if (note.noteTypeId === 7 && input.reverseAnswer !== undefined) fields[2] = input.reverseAnswer.trim();
    }

    note.fields = fields;
    note.sfld = sortFieldText(fields, noteType?.sortFieldIdx ?? 0);
    note.csum = checksumField(fields[0]);
    if (input.tags) {
        note.tags = input.tags;
    } else if (input.subject !== undefined || input.topic !== undefined) {
        note.tags = [
            input.subject,
            input.topic?.trim() ? input.topic.trim().replace(/\s+/g, '-') : undefined,
        ].filter((tag): tag is string => Boolean(tag));
    }
    note.mod = Math.floor(Date.now() / 1000);
    note.usn = -1;
    saveNote(note);

    const destinationDeckId = input.deckId
        ?? (input.subject ? resolveSubjectDeckId(input.subject) : card.deckId);
    let cardsChanged = false;

    // Edits add missing ordinals and preserve every existing card and its scheduling.
    if (noteType) {
        const requiredOrds = noteType.kind === 'cloze'
            ? clozeNumbersForNote(noteType, note).map((number) => number - 1)
            : noteType.templates
                .filter((template) => shouldGenerateCard(noteType, note, template.ord))
                .map((template) => template.ord);
        const existingByOrd = new Map(getCardsForNote(note.id).map((sibling) => [sibling.ord, sibling]));

        const position = notePositionForPass([...existingByOrd.values()]);
        for (const ord of requiredOrds) {
            if (existingByOrd.has(ord)) continue;
            createCardForNote(note, destinationDeckId, ord, position());
            cardsChanged = true;
        }
        // Empty siblings remain until the learner explicitly runs Empty Cards.
    }

    // Fields belong to the note; deck placement belongs to each generated card. An unchanged
    // picker value is not a request to gather siblings that may live in other decks.
    // Moving the card is Change Deck: as moveCardsToDeck does, take it out of an imported filtered
    // deck first, drop the FSRS memory state (the destination may use another preset) and remap
    // the remaining learning steps.
    if (destinationDeckId !== card.deckId && getAnkiCard(cardId)) {
        cardsChanged = true;
        const home = card.odid ? filteredCardAtHome(card) : card;
        saveAnkiCard({
            ...home,
            deckId: destinationDeckId,
            ankiData: updateAnkiCardData(home.ankiData, { stability: null, difficulty: null, desiredRetention: null, decay: null }),
            left: learningLeftAfterDeckMove(home, home.deckId, destinationDeckId),
            mod: Math.floor(Date.now() / 1000),
            usn: -1,
        });
    }
    const updatedCard = getAnkiCard(cardId) ?? getCardsForNote(note.id)[0] ?? card;

    return { note, card: updatedCard, cardsChanged };
}

export function deleteTusCardByCardId(cardId: number) {
    const card = getAnkiCard(cardId);
    if (!card) return;
    return deleteNote(card.noteId);
}
