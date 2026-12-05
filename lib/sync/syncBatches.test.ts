// A large outbox goes as several batches (lib/syncContract.ts SYNC_BATCH_PARTS), each within the
// server's staging limit; the devices still converge. Parts and batches are shrunk here so a
// handful of notes needs several of each.
import initSqlJs from 'sql.js';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const holder = vi.hoisted(() => ({ db: null as any }));
vi.mock('../db', () => ({
    getDB: () => holder.db,
    flushDatabaseWrites: async () => {},
    readOnlyTabMessage: () => null,
    dbIndexAllCards() {},
    dbUpsertFtsCard() {},
    isPrimaryTab: () => true,
}));
vi.mock('../syncContract', async (importOriginal) => ({
    ...(await importOriginal<typeof import('../syncContract')>()),
    SYNC_PART_BYTES: 400,
    SYNC_BATCH_PARTS: 3,
}));

import { BUILTIN_NOTE_TYPES, DEFAULT_DECK_CONFIG, DEFAULT_DECKS } from '../models';
import { createNote } from '../noteStore';
import { saveDeck } from '../deckStore';
import { saveDeckConfig } from '../deckPresets';
import { saveNoteType } from '../noteTypeStore';
import { SyncWorld, TestClient, syncUntilQuiet } from '../../test/syncHarness';
import { collectionSnapshot } from '../../test/syncSnapshot';

const BASIC = BUILTIN_NOTE_TYPES.find((type) => type.id === 1)!;
let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let world: SyncWorld;
let phone: TestClient;
let web: TestClient;

beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });
beforeEach(() => {
    world = new SyncWorld();
    phone = new TestClient(SQL, world, holder, 'phone');
    web = new TestClient(SQL, world, holder, 'web');
    for (const client of [phone, web]) {
        client.run(() => {
            saveDeckConfig({ ...DEFAULT_DECK_CONFIG });
            for (const deck of DEFAULT_DECKS) saveDeck({ ...deck });
            for (const noteType of BUILTIN_NOTE_TYPES) saveNoteType(noteType);
        });
    }
});
afterEach(() => {
    phone.close();
    web.close();
});

describe('a large first link', () => {
    it('goes up as several batches and reaches the other device whole', async () => {
        phone.run(() => {
            for (let index = 0; index < 30; index += 1) createNote(BASIC, [`Soru ${index}`, `Cevap ${index}`], 1);
        });
        const push = vi.spyOn(world.service, 'push');
        await phone.link();
        await phone.sync();
        const batches = new Set(push.mock.calls.map(([, , body]) => (body.batch as { id?: string } | undefined)?.id).filter(Boolean));
        expect(batches.size).toBeGreaterThan(1);
        await web.link();
        await syncUntilQuiet([phone, web]);
        expect(web.run(() => web.db.getAllSync('SELECT id FROM notes'))).toHaveLength(30);
        expect(web.run(() => collectionSnapshot(web.db))).toEqual(phone.run(() => collectionSnapshot(phone.db)));
    });
});
