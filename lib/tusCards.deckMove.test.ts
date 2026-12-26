// The editor's deck picker moves a card like the browser's Change Deck:
// https://docs.ankiweb.net/browsing.html#cards (Change Deck); FSRS memory is re-derived later.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import initSqlJs from 'sql.js';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';
const holder = vi.hoisted(() => ({ db: null as any }));
vi.mock('./db', () => ({ getDB: () => holder.db, dbUpsertFtsCard: () => {} }));
import { BUILTIN_NOTE_TYPES, DEFAULT_DECK_CONFIG } from './models';
import { createNote, getAnkiCard, getCardsForNote, getNote, saveAnkiCard } from './noteStore';
import { createDeck } from './deckStore';
import { assignDeckConfig, saveDeckConfig } from './deckPresets';
import { updateTusCardByCardId } from './tusCards';
import { memoryStateFromCardData, parseAnkiCardData, withFsrsMemoryState } from './fsrsCardData';
import { recomputeMemoryAfterDeckMove } from './fsrsMaintenance';
import { DEFAULT_SETTINGS } from './settingsStore';

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let db: SyncDb;
beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });
beforeEach(() => { db = createAppDb(SQL); holder.db = db; });
afterEach(() => db.close());

function reviewedCard(deckId: number) {
    const { cards } = createNote(BUILTIN_NOTE_TYPES[0], ['Front', 'Back'], deckId);
    const ankiData = withFsrsMemoryState(undefined, { stability: 12, difficulty: 5 }, 0.9, 0.2);
    saveAnkiCard({ ...cards[0], type: 2, queue: 2, ivl: 12, reps: 4, ankiData });
    return getAnkiCard(cards[0].id)!;
}
const memory = (id: number) => memoryStateFromCardData(parseAnkiCardData(getAnkiCard(id)?.ankiData));

describe('editor deck change', () => {
    it('clears the FSRS memory state like Change Deck and keeps the schedule', () => {
        const from = createDeck('From');
        const to = createDeck('To');
        const card = reviewedCard(from.id);
        expect(memory(card.id)).toEqual({ stability: 12, difficulty: 5 });
        updateTusCardByCardId(card.id, { question: 'Front', answer: 'Back', deckId: to.id });
        expect(getAnkiCard(card.id)).toMatchObject({ deckId: to.id, ivl: 12, reps: 4, due: card.due });
        expect(memory(card.id)).toBeNull();
    });

    it('keeps the memory state when the deck is unchanged', () => {
        const deck = createDeck('Same');
        const card = reviewedCard(deck.id);
        updateTusCardByCardId(card.id, { question: 'Front edited', answer: 'Back', deckId: deck.id });
        expect(memory(card.id)).toEqual({ stability: 12, difficulty: 5 });
    });

    it('remaps remaining learning steps for a destination preset with other steps', () => {
        saveDeckConfig({ ...DEFAULT_DECK_CONFIG, learningSteps: [1, 10] });
        saveDeckConfig({ ...DEFAULT_DECK_CONFIG, id: 2, learningSteps: [1, 10, 60] });
        const from = createDeck('From');
        const to = createDeck('To');
        assignDeckConfig(to.id, 2);
        const { cards } = createNote(BUILTIN_NOTE_TYPES[0], ['Front', 'Back'], from.id);
        saveAnkiCard({ ...cards[0], type: 1, queue: 1, left: 1 });
        updateTusCardByCardId(cards[0].id, { question: 'Front', answer: 'Back', deckId: to.id });
        expect(getAnkiCard(cards[0].id)?.left).toBe(2);
    });

    it('with FSRS on, derives the memory state of the moved card at once with the destination preset', () => {
        const from = createDeck('From');
        const to = createDeck('To');
        const card = reviewedCard(from.id);
        saveAnkiCard({ ...getAnkiCard(card.id)!, factor: 2500 });
        const day = 86_400_000;
        for (const [daysAgo, ease, ivl, lastIvl, type] of [[30, 3, 0, 0, 0], [29, 3, 3, 0, 0], [26, 3, 12, 3, 1]]) {
            db.runSync('INSERT INTO revlog (id, cardId, usn, ease, ivl, lastIvl, factor, time, type) VALUES (?, ?, -1, ?, ?, ?, 2500, 5000, ?)',
                Date.now() - daysAgo * day, card.id, ease, ivl, lastIvl, type);
        }
        updateTusCardByCardId(card.id, { question: 'Front', answer: 'Back', deckId: to.id });
        expect(memory(card.id)).toBeNull();
        expect(recomputeMemoryAfterDeckMove({ ...DEFAULT_SETTINGS, fsrsEnabled: true }, from.id, to.id)).toBe(true);
        expect(memory(card.id)).not.toBeNull();
        expect(getAnkiCard(card.id)).toMatchObject({ deckId: to.id, ivl: 12, reps: 4, due: card.due });
    });

    it('computes nothing with FSRS off or when the deck did not change', () => {
        const from = createDeck('From');
        const to = createDeck('To');
        const card = reviewedCard(from.id);
        updateTusCardByCardId(card.id, { question: 'Front', answer: 'Back', deckId: to.id });
        expect(recomputeMemoryAfterDeckMove({ ...DEFAULT_SETTINGS, fsrsEnabled: false }, from.id, to.id)).toBe(false);
        expect(recomputeMemoryAfterDeckMove({ ...DEFAULT_SETTINGS, fsrsEnabled: true }, to.id, to.id)).toBe(false);
        expect(memory(card.id)).toBeNull();
    });
});

// Anki keeps a study session's queue across an edit that changed only the note, and builds it
// again when cards changed: https://github.com/ankitects/anki/blob/main/rslib/src/ops.rs
// (`requires_study_queue_rebuild`).
describe('what an editor save touched', () => {
    it('reports no card change for a text or tag edit', () => {
        const deck = createDeck('Deck');
        const card = reviewedCard(deck.id);
        const saved = updateTusCardByCardId(card.id, { question: 'Front, fixed', answer: 'Back', tags: ['t'], deckId: deck.id });
        expect(saved?.cardsChanged).toBe(false);
        expect(getAnkiCard(card.id)).toEqual(card);
    });

    it('reports a card change for a deck move and for a new cloze card', () => {
        const from = createDeck('From');
        const to = createDeck('To');
        const card = reviewedCard(from.id);
        expect(updateTusCardByCardId(card.id, { question: 'Front', answer: 'Back', deckId: to.id })?.cardsChanged).toBe(true);

        const cloze = BUILTIN_NOTE_TYPES.find((type) => type.kind === 'cloze')!;
        const { cards } = createNote(cloze, ['{{c1::one}}', ''], from.id);
        const fields = ['{{c1::one}} {{c2::two}}', ''];
        const saved = updateTusCardByCardId(cards[0].id, { question: fields[0], answer: '', fieldValues: fields, deckId: from.id });
        expect(saved?.cardsChanged).toBe(true);
    });
});

describe('an edit that cannot be finished', () => {
    it('leaves the note as it was when a card of the new text cannot be written', () => {
        const deck = createDeck('Deck');
        const cloze = BUILTIN_NOTE_TYPES.find((type) => type.kind === 'cloze')!;
        const { note, cards } = createNote(cloze, ['{{c1::bir}}', ''], deck.id);
        const real = db.runSync;
        vi.spyOn(db, 'runSync').mockImplementation((sql, ...params) => {
            if (/INTO anki_cards/.test(sql)) throw new Error('database or disk is full');
            real(sql, ...params);
        });
        const fields = ['{{c1::bir}} {{c2::iki}}', ''];
        expect(() => updateTusCardByCardId(cards[0].id, { question: fields[0], answer: '', fieldValues: fields })).toThrow('disk is full');
        vi.restoreAllMocks();
        expect(getNote(note.id)?.fields[0]).toBe('{{c1::bir}}');
        // Nothing is left open: the next save goes through.
        expect(updateTusCardByCardId(cards[0].id, { question: fields[0], answer: '', fieldValues: fields })?.cardsChanged).toBe(true);
        expect(getCardsForNote(note.id)).toHaveLength(2);
    });
});
