import { beforeEach, describe, expect, it, vi } from 'vitest';
import initSqlJs from 'sql.js';

const holder = vi.hoisted(() => ({
    db: null as any,
}));

vi.mock('./db', async (importOriginal) => {
    const actual = await importOriginal<typeof import('./db')>();
    return {
        ...actual,
        getDB: () => holder.db,
    };
});

import { initAnkiData } from './ankiInit';
import { createDeck, getAllDecks, getDeckByName, renameDeck } from './deckManager';
import { enableFsrsForFreshCollection } from './freshCollectionDefaults';
import { createNote, getAllNotes, getNoteType } from './noteManager';
import { loadSettings, saveCollectionDeckOptions } from './settingsStore';
import { removeUntouchedStarterDemoDecks } from './starterDemoCleanup';
import {
    STARTER_DEMO_BASIC_DECK,
    STARTER_DEMO_CLINICAL_DECK,
    seedStarterDemoDecksIfFresh,
    starterDemoSeedNotes,
} from './starterDemoDecks';

async function createMemoryDb() {
    const SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' });
    const raw = new SQL.Database();
    raw.run(`
        CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE deck_configs (id INTEGER PRIMARY KEY, data TEXT NOT NULL);
        CREATE TABLE decks (id INTEGER PRIMARY KEY, name TEXT NOT NULL, data TEXT NOT NULL, updated_at INTEGER, usn INTEGER, tombstone INTEGER DEFAULT 0);
        CREATE TABLE note_types (id INTEGER PRIMARY KEY, name TEXT NOT NULL, data TEXT NOT NULL, updated_at INTEGER, usn INTEGER, tombstone INTEGER DEFAULT 0);
        CREATE TABLE notes (id INTEGER PRIMARY KEY, noteTypeId INTEGER NOT NULL, sfld TEXT, csum INTEGER, tags TEXT, data TEXT NOT NULL, updated_at INTEGER, usn INTEGER, tombstone INTEGER DEFAULT 0);
        CREATE TABLE anki_cards (
            id INTEGER PRIMARY KEY, noteId INTEGER NOT NULL, deckId INTEGER NOT NULL,
            ord INTEGER DEFAULT 0, type INTEGER DEFAULT 0, queue INTEGER DEFAULT 0,
            due INTEGER DEFAULT 0, ivl INTEGER DEFAULT 0, factor INTEGER DEFAULT 2500,
            reps INTEGER DEFAULT 0, lapses INTEGER DEFAULT 0, "left" INTEGER DEFAULT 0,
            flags INTEGER DEFAULT 0, data TEXT NOT NULL, updated_at INTEGER, created_at INTEGER,
            usn INTEGER, tombstone INTEGER DEFAULT 0
        );
        CREATE TABLE revlog (id INTEGER PRIMARY KEY, cardId INTEGER, usn INTEGER, ease INTEGER, ivl INTEGER, lastIvl INTEGER, factor INTEGER, time INTEGER, type INTEGER);
        CREATE TABLE cards_fts (card_id TEXT, deck TEXT, front TEXT, back TEXT, tags TEXT);
        CREATE TABLE graves (oid INTEGER, type INTEGER, usn INTEGER);
        CREATE TABLE deleted_notes (id INTEGER PRIMARY KEY, deleted_at INTEGER, data TEXT);
        CREATE TABLE deleted_cards (id INTEGER PRIMARY KEY, deleted_at INTEGER, data TEXT);
        CREATE TABLE deleted_decks (id INTEGER PRIMARY KEY, deleted_at INTEGER, data TEXT);
    `);

    return {
        execSync(sql: string) {
            raw.exec(sql);
        },
        runSync(sql: string, ...params: any[]) {
            raw.run(sql, params);
        },
        getAllSync<T = any>(sql: string, ...params: any[]): T[] {
            const result = raw.exec(sql, params.length ? params : undefined);
            if (!result.length) return [];
            return result[0].values.map((values) => Object.fromEntries(
                result[0].columns.map((column, index) => [column, values[index]]),
            ) as T);
        },
        getFirstSync<T = any>(sql: string, ...params: any[]): T | null {
            return this.getAllSync<T>(sql, ...params)[0] ?? null;
        },
    };
}

const deckNames = () => getAllDecks().map((deck) => deck.name).sort();
const cardOf = (noteId: number) => holder.db.getFirstSync('SELECT id, deckId FROM anki_cards WHERE noteId = ?', noteId);

describe('a new collection starts on FSRS', () => {
    beforeEach(async () => {
        holder.db = await createMemoryDb();
        initAnkiData();
    });

    it('turns FSRS on when nothing was saved and nothing was reviewed', () => {
        expect(loadSettings().fsrsEnabled).toBe(false);
        expect(enableFsrsForFreshCollection()).toBe(true);
        expect(loadSettings().fsrsEnabled).toBe(true);
    });

    it('leaves a collection whose settings were saved on the scheduler it has', () => {
        const current = loadSettings();
        saveCollectionDeckOptions({
            newCardsIgnoreReviewLimit: current.newCardsIgnoreReviewLimit,
            limitsStartFromTop: current.limitsStartFromTop,
        });
        expect(enableFsrsForFreshCollection()).toBe(false);
        expect(loadSettings().fsrsEnabled).toBe(false);
    });

    it('leaves a collection with review history on the scheduler it has', () => {
        holder.db.runSync('INSERT INTO revlog (id, cardId, usn, ease, ivl, lastIvl, factor, time, type) VALUES (1, 1, -1, 3, 1, 0, 2500, 4000, 0)');
        expect(enableFsrsForFreshCollection()).toBe(false);
        expect(loadSettings().fsrsEnabled).toBe(false);
    });

    it('does not switch a learner back who turned FSRS off', () => {
        expect(enableFsrsForFreshCollection()).toBe(true);
        const current = loadSettings();
        saveCollectionDeckOptions({
            newCardsIgnoreReviewLimit: current.newCardsIgnoreReviewLimit,
            limitsStartFromTop: current.limitsStartFromTop,
            fsrsEnabled: false,
        });
        expect(enableFsrsForFreshCollection()).toBe(false);
        expect(loadSettings().fsrsEnabled).toBe(false);
    });
});

describe('starter decks once the card pack is installed', () => {
    beforeEach(async () => {
        holder.db = await createMemoryDb();
        initAnkiData();
        expect(seedStarterDemoDecksIfFresh().seeded).toBe(true);
    });

    it('removes every untouched sample and both starter trees', () => {
        expect(removeUntouchedStarterDemoDecks()).toEqual({ notesRemoved: 44, decksRemoved: 13 });
        expect(getAllNotes()).toHaveLength(0);
        expect(deckNames()).toEqual(['Varsayılan']);
        // The removals are recorded for sync like any other deletion.
        expect(holder.db.getFirstSync('SELECT COUNT(*) AS n FROM graves WHERE type = 1')?.n).toBe(44);
        expect(holder.db.getFirstSync('SELECT COUNT(*) AS n FROM graves WHERE type = 2')?.n).toBe(13);
    });

    it('is safe to call again and on a collection that never had the samples', () => {
        removeUntouchedStarterDemoDecks();
        expect(removeUntouchedStarterDemoDecks()).toEqual({ notesRemoved: 0, decksRemoved: 0 });
    });

    it('keeps a sample the learner answered, with its deck and that deck\'s parent', () => {
        const [first] = starterDemoSeedNotes();
        holder.db.runSync('UPDATE anki_cards SET type = 1, queue = 1, reps = 1 WHERE id = ?', first.cardId);
        holder.db.runSync('INSERT INTO revlog (id, cardId, usn, ease, ivl, lastIvl, factor, time, type) VALUES (1, ?, -1, 3, 1, 0, 2500, 4000, 0)', first.cardId);

        expect(removeUntouchedStarterDemoDecks()).toEqual({ notesRemoved: 43, decksRemoved: 11 });
        expect(getAllNotes().map((note) => note.id)).toEqual([first.noteId]);
        expect(deckNames()).toEqual([STARTER_DEMO_BASIC_DECK, `${STARTER_DEMO_BASIC_DECK}::Anatomi`, 'Varsayılan']);
    });

    it('keeps a sample whose review history survives a reset to new', () => {
        const [first] = starterDemoSeedNotes();
        holder.db.runSync('INSERT INTO revlog (id, cardId, usn, ease, ivl, lastIvl, factor, time, type) VALUES (1, ?, -1, 3, 1, 0, 2500, 4000, 0)', first.cardId);
        removeUntouchedStarterDemoDecks();
        expect(getAllNotes().map((note) => note.id)).toEqual([first.noteId]);
    });

    it('keeps a sample the learner edited, retagged, flagged or moved', () => {
        const [edited, retagged, flagged, moved] = starterDemoSeedNotes();
        const stored = JSON.parse(holder.db.getFirstSync('SELECT data FROM notes WHERE id = ?', edited.noteId).data);
        stored.fields[1] = 'Kendi notum';
        holder.db.runSync('UPDATE notes SET data = ? WHERE id = ?', JSON.stringify(stored), edited.noteId);
        holder.db.runSync("UPDATE notes SET tags = ' zor ' WHERE id = ?", retagged.noteId);
        holder.db.runSync('UPDATE anki_cards SET flags = 1 WHERE id = ?', flagged.cardId);
        const own = createDeck('Kendi Destem');
        holder.db.runSync('UPDATE anki_cards SET deckId = ? WHERE id = ?', own.id, moved.cardId);

        expect(removeUntouchedStarterDemoDecks().notesRemoved).toBe(40);
        expect(getAllNotes().map((note) => note.id).sort()).toEqual(
            [edited.noteId, retagged.noteId, flagged.noteId, moved.noteId].sort(),
        );
        expect(cardOf(moved.noteId).deckId).toBe(own.id);
    });

    it('keeps a starter deck that holds the learner\'s own card or was renamed', () => {
        const anatomy = getDeckByName(`${STARTER_DEMO_BASIC_DECK}::Anatomi`)!;
        const own = createNote(getNoteType(1)!, ['Kendi sorum', 'Kendi cevabım'], anatomy.id).note;
        renameDeck(getDeckByName(STARTER_DEMO_CLINICAL_DECK)!.id, 'Stajlar');

        removeUntouchedStarterDemoDecks();
        expect(getAllNotes().map((note) => note.id)).toEqual([own.id]);
        expect(deckNames()).toContain(`${STARTER_DEMO_BASIC_DECK}::Anatomi`);
        expect(deckNames()).toContain(STARTER_DEMO_BASIC_DECK);
        // Its courses were renamed with it, so they are no longer the decks the seed made.
        expect(deckNames()).toContain('Stajlar');
        expect(deckNames()).toContain('Stajlar::Dahiliye');
    });
});
