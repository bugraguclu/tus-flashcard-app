import { beforeAll, expect, it, vi } from 'vitest';
import initSqlJs from 'sql.js';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';

const holder = vi.hoisted(() => ({ db: null as any }));
vi.mock('./db', () => ({ getDB: () => holder.db, dbIndexAllCards() {}, dbUpsertFtsCard() {}, dbDeleteFtsCards() {}, dbDeleteFtsCard() {} }));

import { seedBase } from '../test/studyQueueFixtures';
import { translateActive } from './i18n';
import { importDelimitedNotes } from './importNotes';
import { BUILTIN_NOTE_TYPES } from './models';
import { createNote, saveNoteType } from './noteManager';
import { tolerateFinishedRollback } from './sqliteRollback';
import { userFacingErrorMessage } from './userFacingError';

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });

/** A collection on a device with room for only a few more pages. */
function almostFull(): SyncDb {
    const db = tolerateFinishedRollback(createAppDb(SQL));
    holder.db = db;
    seedBase(db);
    saveNoteType(BUILTIN_NOTE_TYPES[0]);
    const { page_count: pages } = db.getFirstSync<{ page_count: number }>('PRAGMA page_count')!;
    db.execSync(`PRAGMA max_page_count = ${pages + 8}`);
    return db;
}

const count = (db: SyncDb, table: string) => db.getFirstSync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`)!.n;

function messageOf(work: () => unknown): string {
    try { work(); } catch (error) { return userFacingErrorMessage(error); }
    return 'nothing failed';
}

it('says the device is full when an import runs out of space, and keeps nothing of it', () => {
    const db = almostFull();
    const before = { notes: count(db, 'notes'), cards: count(db, 'anki_cards') };
    const rows = Array.from({ length: 400 }, (_, index) => `soru ${index}\t${'cevap '.repeat(60)}`).join('\n');
    const options = { noteType: BUILTIN_NOTE_TYPES[0], deckId: 1 } as Parameters<typeof importDelimitedNotes>[1];

    expect(messageOf(() => importDelimitedNotes(rows, options))).toBe(translateActive('common.storageFull'));
    expect({ notes: count(db, 'notes'), cards: count(db, 'anki_cards') }).toEqual(before);
    // The next write must find no transaction left open.
    db.execSync('BEGIN TRANSACTION;');
    db.execSync('COMMIT;');
});

it('says so for a single note as well, whose save is a savepoint', () => {
    const db = almostFull();
    const before = count(db, 'notes');
    const save = () => createNote(BUILTIN_NOTE_TYPES[0], ['soru', 'x'.repeat(200_000)], 1);
    expect(messageOf(save)).toBe(translateActive('common.storageFull'));
    expect(count(db, 'notes')).toBe(before);
});

it('still reports every other failure', () => {
    const db = tolerateFinishedRollback(createAppDb(SQL));
    expect(() => db.execSync('COMMIT;')).toThrow(/no transaction is active/);
    expect(() => db.execSync('ROLLBACK TO')).toThrow(/incomplete input|syntax/);
});
