// When Apple's rating prompt may be asked for, against a real review log (sql.js).
// https://developer.apple.com/design/human-interface-guidelines/ratings-and-reviews
import initSqlJs from 'sql.js';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppDb } from '../test/sqljsHarness';

const h = vi.hoisted(() => ({ db: null as any }));
vi.mock('./db', () => ({
    getDB: () => h.db, dbGetSchemaVersion: () => 10, initDB: () => {}, dbIndexAllCards: () => {}, dbUpsertFtsCard: () => {},
    isPrimaryTab: () => true, flushDatabaseWrites: async () => {},
}));
vi.mock('@react-native-async-storage/async-storage', () => ({
    default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {}, multiRemove: async () => {}, getAllKeys: async () => [] },
}));
vi.mock('expo-constants', () => ({ default: { expoConfig: { version: '1.0.0' } } }));

import { exportAllData, importAllData } from './backupData';
import { isStudyHabit, parseRatingHistory, ratingRequestAllowed } from './ratingPrompt';
import { appleReachable, RATING_HISTORY_KEY, readStudyHabit, requestRatingIfDue, startRatingHistory } from './ratingPromptStore';
import { reviewerRestKind } from './reviewerRest';
import { SYNCED_SETTING_KEYS, SYNCED_SETTING_PREFIXES } from './sync/syncDb';

const DAY = 86_400_000;
const START = new Date(2026, 0, 5, 12).getTime();

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });
beforeEach(() => { h.db = createAppDb(SQL); vi.spyOn(console, 'warn').mockImplementation(() => {}); });

function study(days: number, perDay: number, from = START, ease = 3) {
    for (let day = 0; day < days; day += 1) {
        for (let i = 0; i < perDay; i += 1) {
            h.db.runSync('INSERT INTO revlog (id, cardId, ease) VALUES (?, 1, ?)', from + day * DAY + i * 1000, ease);
        }
    }
}
const stored = () => parseRatingHistory(h.db.getFirstSync('SELECT value FROM settings WHERE key = ?', RATING_HISTORY_KEY)?.value);

function ask(options: Partial<Parameters<typeof requestRatingIfDue>[0]> = {}) {
    const requestReview = vi.fn(async () => {});
    const result = requestRatingIfDue({
        rolloverHour: 4, stillCalm: () => true, version: '1.0.0', nowMs: START + 10 * DAY, reachable: async () => true,
        loadStoreReview: async () => ({ isAvailableAsync: async () => true, requestReview }), ...options,
    });
    return result.then((asked) => ({ asked, calls: requestReview.mock.calls.length }));
}

describe('the rules', () => {
    it('asks once per version and at most every 120 days', () => {
        const history = { since: 0, lastRequestedAt: START, lastVersion: '1.0.0' };
        expect(ratingRequestAllowed(history, '1.0.0', START + 400 * DAY)).toBe(false);
        expect(ratingRequestAllowed(history, '1.1.0', START + 119 * DAY)).toBe(false);
        expect(ratingRequestAllowed(history, '1.1.0', START + 120 * DAY)).toBe(true);
        expect(ratingRequestAllowed(history, undefined, START + 400 * DAY)).toBe(false);
        expect(ratingRequestAllowed(null, '1.1.0', START)).toBe(false);
    });

    it('needs both seven days and 200 answers', () => {
        expect(isStudyHabit({ days: 7, answers: 200 })).toBe(true);
        expect(isStudyHabit({ days: 6, answers: 200 })).toBe(false);
        expect(isStudyHabit({ days: 7, answers: 199 })).toBe(false);
    });

    it('reads a damaged history as none', () => {
        for (const raw of [null, '', '{', 'null', '{}', '{"since":"x"}']) expect(parseRatingHistory(raw)).toBeNull();
    });

    it('names the finished screen only when nothing is waiting and the deck has cards', () => {
        expect(reviewerRestKind({ nextLearningDue: null, deck: null, totalDeckCards: 5 })).toBe('finished');
        expect(reviewerRestKind({ nextLearningDue: START, deck: null, totalDeckCards: 5 })).toBe('waiting');
        expect(reviewerRestKind({ nextLearningDue: null, deck: {}, totalDeckCards: 0 })).toBe('emptyDeck');
        expect(reviewerRestKind({ nextLearningDue: null, deck: { isFiltered: true }, totalDeckCards: 0 })).toBe('finished');
        expect(reviewerRestKind({ nextLearningDue: null, deck: { isFiltered: true, filteredDeckEmpty: true }, totalDeckCards: 0 })).toBe('filteredEmpty');
    });
});

describe('the study habit', () => {
    it('counts answers since this installation began, not an imported history or manual rows', () => {
        study(30, 20, START - 60 * DAY);
        study(3, 10);
        study(9, 5, START + 600_000, 0);
        expect(readStudyHabit(START, 4)).toEqual({ days: 3, answers: 30 });
    });

    it('puts an answer before the rollover hour on the previous study day', () => {
        const evening = new Date(2026, 0, 5, 23).getTime();
        study(1, 1, evening);
        study(1, 1, new Date(2026, 0, 6, 2).getTime());
        expect(readStudyHabit(START, 4).days).toBe(1);
        study(1, 1, new Date(2026, 0, 6, 5).getTime());
        expect(readStudyHabit(START, 4).days).toBe(2);
    });

    it('stops at what the rule needs and walks the log by its key', () => {
        study(12, 40);
        expect(readStudyHabit(START, 4)).toEqual({ days: 7, answers: 200 });
        const plan = h.db.getAllSync('EXPLAIN QUERY PLAN SELECT id FROM revlog WHERE id >= ? AND ease != 0 ORDER BY id LIMIT 1', START);
        expect(plan.map((row: { detail: string }) => row.detail).join()).toMatch(/SEARCH revlog USING INTEGER PRIMARY KEY/);
    });
});

describe('the request', () => {
    it('asks once after a habit, remembers it, and stays quiet for the version', async () => {
        startRatingHistory(START);
        study(7, 30);
        expect(await ask()).toEqual({ asked: true, calls: 1 });
        expect(stored()).toEqual({ since: START, lastRequestedAt: START + 10 * DAY, lastVersion: '1.0.0' });
        startRatingHistory(START + 11 * DAY);
        expect(stored()?.since).toBe(START);
        expect(await ask({ nowMs: START + 300 * DAY })).toEqual({ asked: false, calls: 0 });
        expect(await ask({ nowMs: START + 300 * DAY, version: '1.1.0' })).toEqual({ asked: true, calls: 1 });
    });

    it('does not look for the network or the native module before the habit is there', async () => {
        startRatingHistory(START);
        study(2, 30);
        const reachable = vi.fn(async () => true);
        const loadStoreReview = vi.fn();
        expect((await ask({ reachable, loadStoreReview })).asked).toBe(false);
        expect(reachable).not.toHaveBeenCalled();
        expect(loadStoreReview).not.toHaveBeenCalled();
    });

    it('leaves the version unspent when offline, in TestFlight, without the module or no longer calm', async () => {
        startRatingHistory(START);
        study(7, 30);
        const requestReview = vi.fn(async () => {});
        expect((await ask({ reachable: async () => false })).asked).toBe(false);
        expect((await ask({ loadStoreReview: async () => ({ isAvailableAsync: async () => false, requestReview }) })).asked).toBe(false);
        expect((await ask({ loadStoreReview: async () => { throw new Error('Cannot find native module'); } })).asked).toBe(false);
        expect((await ask({ stillCalm: () => false })).asked).toBe(false);
        expect(requestReview).not.toHaveBeenCalled();
        expect(stored()?.lastRequestedAt).toBeNull();
    });

    it('does not ask when the request cannot be remembered or the history cannot be read', async () => {
        startRatingHistory(START);
        study(7, 30);
        const db = h.db;
        h.db = { ...db, runSync: () => { throw new Error('disk full'); } };
        expect(await ask()).toEqual({ asked: false, calls: 0 });
        h.db = { ...db, getFirstSync: () => { throw new Error('locked'); } };
        startRatingHistory(START + DAY);
        expect(await ask()).toEqual({ asked: false, calls: 0 });
        h.db = db;
        expect(stored()?.since).toBe(START);
    });

    it('takes a captive portal, an error page and no connection as unreachable', async () => {
        const answer = (body: string, ok = true) => (async () => ({ ok, text: async () => body })) as unknown as typeof fetch;
        expect(await appleReachable(answer('<BODY>Success</BODY>'))).toBe(true);
        expect(await appleReachable(answer('Sign in to Wi-Fi'))).toBe(false);
        expect(await appleReachable(answer('Success', false))).toBe(false);
        expect(await appleReachable((async () => { throw new Error('offline'); }) as unknown as typeof fetch)).toBe(false);
    });
});

describe('where the memory lives', () => {
    it('is not carried by account sync', () => {
        expect(SYNCED_SETTING_KEYS as readonly string[]).not.toContain(RATING_HISTORY_KEY);
        expect(SYNCED_SETTING_PREFIXES.some((prefix) => RATING_HISTORY_KEY.startsWith(prefix))).toBe(false);
    });

    it('is left out of a backup, and a restore keeps the one on this device', async () => {
        startRatingHistory(START);
        h.db.runSync('INSERT INTO note_types (id, name, data, updated_at, usn) VALUES (1, ?, ?, 0, -1)', 'Basic', JSON.stringify({ id: 1, name: 'Basic', fields: [{ name: 'Front', ord: 0 }] }));
        h.db.runSync('INSERT INTO decks (id, name, data, updated_at, usn) VALUES (1, ?, ?, 0, -1)', 'Default', JSON.stringify({ id: 1, name: 'Default' }));
        h.db.runSync('INSERT INTO notes (id, noteTypeId, sfld, csum, tags, data, updated_at, usn) VALUES (1, 1, ?, 0, ?, ?, 0, -1)', 'q', '', JSON.stringify({ id: 1, fields: ['q'], tags: [] }));
        const backup = await exportAllData();
        expect(backup).not.toContain(RATING_HISTORY_KEY);
        study(7, 30);
        expect((await ask()).asked).toBe(true);
        expect(await importAllData(backup)).toBe(true);
        expect(stored()?.lastVersion).toBe('1.0.0');
    });
});
