// A browser selection is written whole or not at all, against the real schema.
import initSqlJs from 'sql.js';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';

const h = vi.hoisted(() => ({ db: null as any }));
vi.mock('./db', () => ({ getDB: () => h.db, dbIndexAllCards() {}, dbUpsertFtsCard() {} }));

import { seedBase, settings } from '../test/studyQueueFixtures';
import { flagSelectedCards, setSelectedDueDate, toggleSelectedBury, toggleSelectedSuspend } from './browserSelection';
import { getAnkiCard } from './noteManager';

const IDS = [1010, 1020, 1030];
let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let db: SyncDb;
beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });
beforeEach(() => { db = createAppDb(SQL); h.db = db; seedBase(db); });
afterEach(() => { vi.restoreAllMocks(); db.close(); });

const cards = () => IDS.map((id) => getAnkiCard(id));

it.each([
    ['flag', () => flagSelectedCards(IDS, 3)],
    ['suspend', () => { toggleSelectedSuspend(IDS, 4); }],
    ['bury', () => { toggleSelectedBury(IDS, 4); }],
    ['set due date', () => { setSelectedDueDate(IDS, { minDays: 3, maxDays: 3, forceInterval: false }, settings); }],
])('%s: a write that fails on the last card leaves every card as it was', (_name, run) => {
    const before = cards();
    const real = db.runSync;
    let writes = 0;
    const failing = vi.spyOn(db, 'runSync').mockImplementation((sql, ...params) => {
        if (/anki_cards/.test(sql) && ++writes === IDS.length) throw new Error('database or disk is full');
        real(sql, ...params);
    });
    expect(run).toThrow('disk is full');
    expect(cards()).toEqual(before);
    expect(db.getAllSync('SELECT id FROM revlog')).toEqual([]);

    failing.mockRestore();
    run();
    for (const [index, card] of cards().entries()) expect(card).not.toEqual(before[index]);
});
