// A queue reads its cards and their review logs in bulk. What each card is scheduled from must be
// what reading that card alone gives, and the number of queries must not grow with the queue.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import initSqlJs from 'sql.js';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';

const dbHolder = vi.hoisted(() => ({ db: null as any }));
vi.mock('./db', () => ({
    getDB: () => dbHolder.db,
    dbIndexAllCards: () => {},
    dbUpsertFtsCard: () => {},
}));

import { settings as baseSettings, makeNote, makeCard, seedBase } from '../test/studyQueueFixtures';
import { ankiCardToCardState, localDayNumber } from './ankiState';
import { withFsrsInputs } from './fsrsCardInputs';
import type { AnkiCard } from './models';
import type { AppSettings } from './types';
import { getAnkiCard, saveAnkiCard, saveNote } from './noteManager';
import { loadReviewCandidates, loadRowsByQueue, resolveSettingsForDeck, toStudyCards } from './studyCardRows';
import { getStudyQueue } from './studyRepository';
import { invalidateSubjectsCache } from './subjects';

const FIRST = 50_000;
const withFsrs: AppSettings = { ...baseSettings, fsrsEnabled: true };
const DAY_MS = 86_400_000;
let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let db: SyncDb;
let queries = 0;

beforeAll(async () => {
    SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' });
});
beforeEach(() => {
    db = createAppDb(SQL);
    queries = 0;
    dbHolder.db = {
        ...db,
        getAllSync: (sql: string, ...params: unknown[]) => { queries += 1; return db.getAllSync(sql, ...params); },
        getFirstSync: (sql: string, ...params: unknown[]) => { queries += 1; return db.getFirstSync(sql, ...params); },
    };
    invalidateSubjectsCache();
    seedBase(db);
});
afterEach(() => db.close());

function random(seed: number): () => number {
    let state = seed;
    return () => {
        state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
        return state / 2_147_483_648;
    };
}

/** Cards of every kind, with and without a stored memory state, last review time and log. */
function seedCards(count: number, nowMs: number): number[] {
    const next = random(7);
    const pick = <T,>(items: T[]): T => items[Math.floor(next() * items.length)];
    const today = localDayNumber(nowMs, baseSettings.dayRolloverHour);
    const ids: number[] = [];
    let logId = nowMs - 400 * DAY_MS;
    for (let i = 0; i < count; i += 1) {
        const id = FIRST + i;
        const kind = pick(['new', 'learning', 'review', 'relearning', 'filtered']);
        const shape: Partial<AnkiCard> = kind === 'new' ? {}
            : kind === 'learning' ? { type: 1, queue: 1, due: Math.floor(nowMs / 1000) - 60, left: 1001, reps: 1 }
            : kind === 'relearning' ? { type: 3, queue: 3, due: today, left: 1001, ivl: 3, factor: 2300, reps: 5, lapses: 1 }
            : { type: 2, queue: 2, due: today - Math.floor(next() * 5), ivl: 10, factor: 2500, reps: 4 };
        if (kind === 'filtered') Object.assign(shape, { deckId: 2, odid: 7, odue: today });
        const data = pick([
            undefined, '', '{broken',
            JSON.stringify({ s: 12.5, d: 5.1 }),
            JSON.stringify({ s: 12.5, d: 5.1, lrt: Math.floor(nowMs / 1000) - 9 * 86_400 }),
            JSON.stringify({ lrt: Math.floor(nowMs / 1000) - 4 * 86_400 }),
            JSON.stringify({ lrt: 0 }),
        ]);
        saveNote(makeNote(id, ['temeller'], [`soru ${id}`, 'cevap', '']));
        saveAnkiCard(makeCard(id, id, 2, { ...shape, ...(data === undefined ? {} : { ankiData: data }) }));
        for (let review = Math.floor(next() * 6); review > 0; review -= 1) {
            logId += 1 + Math.floor(next() * 3_000_000);
            // Manual reschedules (ease 0) and cramming (type 3, factor 0) are not real reviews.
            db.runSync(
                'INSERT INTO revlog (id, cardId, usn, ease, ivl, lastIvl, factor, time, type) VALUES (?, ?, -1, ?, ?, ?, ?, 4000, ?)',
                logId, id, pick([0, 1, 2, 3, 3, 4]), pick([-600, 1, 5, 12]), pick([-60, 1, 4]), pick([0, 2300, 2500]), pick([0, 1, 1, 2, 3, 4]),
            );
        }
        ids.push(id);
    }
    return ids;
}

/** What the card is scheduled from when it is read on its own, as the reviewer's answer path does. */
function readAlone(id: number, nowMs: number, settings: AppSettings) {
    const card = getAnkiCard(id)!;
    const own = resolveSettingsForDeck(card.odid || card.deckId, settings, new Map());
    return withFsrsInputs(ankiCardToCardState(card, own, nowMs), card, own, nowMs);
}

const queueRows = () => loadRowsByQueue(
    'c.id >= ?', [FIRST], null, null, null, 'c.id ASC', false, undefined, false,
);

describe('reading a queue in bulk', () => {
    it.each([true, false])('gives every card the state it has when read alone (FSRS %s)', (fsrsEnabled) => {
        const nowMs = Date.now();
        const settings = { ...baseSettings, fsrsEnabled };
        const ids = seedCards(1100, nowMs); // three batches
        const cards = toStudyCards(queueRows(), settings, nowMs, { includeRawCard: true });
        expect(cards.map((card) => card.cardId)).toEqual(ids);
        for (const card of cards) {
            expect(card.state, `card ${card.cardId}`).toEqual(readAlone(card.cardId, nowMs, settings));
            expect(card.rawCard).toEqual(getAnkiCard(card.cardId));
        }
        const due = loadReviewCandidates(settings, nowMs, localDayNumber(nowMs, settings.dayRolloverHour));
        expect(due.length).toBeGreaterThan(200);
        for (const card of due) expect(card.state, `due ${card.cardId}`).toEqual(readAlone(card.cardId, nowMs, settings));
        if (fsrsEnabled) {
            // The log really was needed: some states and review times are stored on no card.
            const fromLog = cards.filter((card) => !card.rawCard?.ankiData && card.state.lastReviewedAtMs);
            expect(fromLog.length).toBeGreaterThan(50);
            expect(fromLog.some((card) => card.state.memoryState)).toBe(true);
        }
    }, 60_000);

    it('skips a damaged card and keeps the rest', () => {
        const nowMs = Date.now();
        const ids = seedCards(20, nowMs);
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        db.runSync('UPDATE anki_cards SET data = ? WHERE id = ?', '{broken', ids[3]);
        const cards = toStudyCards(queueRows(), withFsrs, nowMs);
        expect(cards.map((card) => card.cardId)).toEqual(ids.filter((id) => id !== ids[3]));
        expect(warn).toHaveBeenCalledTimes(1);
        warn.mockRestore();
    });

    it('asks the database the same number of questions for 20 cards as for 200', () => {
        const nowMs = Date.now();
        const count = (cards: number) => {
            seedCards(cards, nowMs);
            invalidateSubjectsCache();
            queries = 0;
            const queue = getStudyQueue({ settings: withFsrs, newCardsStudiedToday: 0 });
            expect(queue.cards.length).toBeGreaterThan(cards / 4);
            const used = queries;
            db.runSync('DELETE FROM anki_cards WHERE id >= ?', FIRST);
            db.runSync('DELETE FROM notes WHERE id >= ?', FIRST);
            db.runSync('DELETE FROM revlog');
            return used;
        };
        const few = count(20);
        expect(count(200)).toBeLessThanOrEqual(few + 2);
    });
});
