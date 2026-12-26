// An answer writes its time twice: on the card (`lrt`) and as the review-log row's id. Read apart,
// the two could fall on either side of a second, and Check Database then reported a healthy card.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import initSqlJs from 'sql.js';
import { createAppDb } from '../test/sqljsHarness';

const holder = vi.hoisted(() => ({ db: null as any }));
vi.mock('./db', () => ({ getDB: () => holder.db, dbIndexAllCards() {}, dbUpsertFtsCard() {}, dbDeleteFtsCards() {}, dbDeleteFtsCard() {} }));

import { makeCard, makeNote, seedBase, settings } from '../test/studyQueueFixtures';
import { parseAnkiCardData } from './fsrsCardData';
import { lastReviewTimeDefects } from './maintenanceLastReview';
import { getAnkiCard, saveAnkiCard, saveNote } from './noteManager';
import { answerStudyCard } from './studyRepository';

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });
afterEach(() => { vi.restoreAllMocks(); holder.db?.close(); });

describe('the time of an answer', () => {
    it.each([false, true])('is one reading for the card and its review-log row (FSRS %s)', (fsrsEnabled) => {
        const db = createAppDb(SQL);
        holder.db = db;
        seedBase(db);
        saveNote(makeNote(2_000, [], ['Ön', 'Arka', '']));
        saveAnkiCard(makeCard(20_000, 2_000, 1));
        const studySettings = { ...settings, fsrsEnabled };

        // Every look at the clock lands in a later second, as a slow phone's could.
        let now = Date.now();
        vi.spyOn(Date, 'now').mockImplementation(() => (now += 1_500));
        answerStudyCard(20_000, 3, studySettings, 4_000);

        const row = db.getFirstSync<{ id: number }>('SELECT id FROM revlog')!;
        expect(parseAnkiCardData(getAnkiCard(20_000)!.ankiData).lastReviewTimeSecs).toBe(Math.floor(row.id / 1000));
        expect(lastReviewTimeDefects(db)).toEqual([]);
    });
});
