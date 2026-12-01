/**
 * The starter decks once the full card pack is installed.
 *
 * A new collection starts with 44 sample cards in "Temel Bilimler" and "Klinik Bilimler"
 * (lib/starterDemoDecks.ts). The pack brings the same courses under the same two names, so a
 * learner who installs it would see every sample twice and two pairs of same-named decks. The
 * samples have done their job by then: the ones nobody touched are removed, and a starter deck
 * left empty goes with them.
 *
 * Whatever the learner did is theirs and stays: a sample that was answered, edited, retagged or
 * moved, any card they added to a starter deck, and a starter deck they renamed.
 */

import { getDB } from './db';
import { deleteDeck } from './deckStore';
import { deleteNotes } from './noteStore';
import { STARTER_DEMO_TAG, starterDemoSeedDecks, starterDemoSeedNotes } from './starterDemoDecks';

export interface StarterDemoCleanupResult {
    notesRemoved: number;
    decksRemoved: number;
}

interface StoredNote {
    id: number;
    tags: string | null;
    data: string;
}

function untouchedSampleNoteIds(): number[] {
    const db = getDB();
    const seedDeckIds = new Set(starterDemoSeedDecks().map((deck) => deck.id));
    const untouched: number[] = [];
    for (const seed of starterDemoSeedNotes()) {
        const note = db.getFirstSync<StoredNote>('SELECT id, tags, data FROM notes WHERE id = ?', seed.noteId);
        if (!note || !` ${note.tags ?? ''} `.includes(` ${STARTER_DEMO_TAG} `)) continue;
        let fields: unknown;
        try { fields = (JSON.parse(note.data) as { fields?: unknown }).fields; } catch { continue; }
        if (!Array.isArray(fields) || fields[0] !== seed.fields[0] || (fields[1] ?? '') !== seed.fields[1]) continue;

        const cards = db.getAllSync<{ id: number; deckId: number; type: number; queue: number; reps: number; flags: number }>(
            'SELECT id, deckId, type, queue, reps, flags FROM anki_cards WHERE noteId = ?', seed.noteId,
        );
        const asSeeded = cards.length === 1 && cards.every((card) => Number(card.id) === seed.cardId
            && seedDeckIds.has(Number(card.deckId))
            && Number(card.type) === 0 && Number(card.queue) === 0 && Number(card.reps) === 0 && Number(card.flags) === 0);
        if (!asSeeded) continue;
        const answered = db.getFirstSync<{ found: number }>(
            'SELECT EXISTS(SELECT 1 FROM revlog WHERE cardId = ?) AS found', seed.cardId,
        )?.found;
        if (!answered) untouched.push(seed.noteId);
    }
    return untouched;
}

function removeEmptyStarterDecks(): number {
    const db = getDB();
    let removed = 0;
    // Courses come first in the list, so a parent is judged after its courses are gone.
    for (const seed of starterDemoSeedDecks()) {
        const deck = db.getFirstSync<{ name: string }>('SELECT name FROM decks WHERE id = ?', seed.id);
        if (!deck || deck.name !== seed.name) continue;
        const occupied = db.getFirstSync<{ found: number }>(
            `SELECT EXISTS(
                 SELECT 1 FROM anki_cards WHERE deckId = ? OR COALESCE(json_extract(data, '$.odid'), 0) = ?
             ) OR EXISTS(
                 SELECT 1 FROM decks WHERE id != ? AND instr(name, ?) = 1
             ) AS found`,
            seed.id, seed.id, seed.id, `${seed.name}::`,
        )?.found;
        if (occupied) continue;
        deleteDeck(seed.id);
        removed += 1;
    }
    return removed;
}

/** Remove the untouched samples and the starter decks they leave empty. Safe to call again. */
export function removeUntouchedStarterDemoDecks(): StarterDemoCleanupResult {
    const noteIds = untouchedSampleNoteIds();
    if (noteIds.length) deleteNotes(noteIds);
    return { notesRemoved: noteIds.length, decksRemoved: removeEmptyStarterDecks() };
}
