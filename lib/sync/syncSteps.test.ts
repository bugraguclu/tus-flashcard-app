// Sync work on a large collection runs in short steps with the app in between
// (docs/HESAP_SENKRON.md §16): nothing may be lost, split or done twice because of that.
import initSqlJs from 'sql.js';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const holder = vi.hoisted(() => ({ db: null as any, pauses: 0, onPause: null as (() => void) | null }));
vi.mock('../db', () => ({
    getDB: () => holder.db,
    flushDatabaseWrites: async () => {},
    readOnlyTabMessage: () => null,
    dbIndexAllCards() {},
    dbUpsertFtsCard() {},
    isPrimaryTab: () => true,
}));
// Every pause is counted, and lets a test act as the learner would.
vi.mock('./syncPause', () => ({
    STEP_MS: 12,
    stepClock: () => performance.now(),
    pauseForApp: async () => { holder.pauses += 1; holder.onPause?.(); },
}));

import { BUILTIN_NOTE_TYPES, DEFAULT_DECK_CONFIG, DEFAULT_DECKS } from '../models';
import { createNote, getAnkiCard, setCardFlag } from '../noteStore';
import { createDeck, getAllDecks, saveDeck } from '../deckStore';
import { saveDeckConfig } from '../deckPresets';
import { saveNoteType } from '../noteTypeStore';
import { SyncWorld, TestClient, TransportError, syncUntilQuiet } from '../../test/syncHarness';
import { collectionSnapshot } from '../../test/syncSnapshot';
import type { PushObject } from '../syncContract';
import { captureAll, captureChanges, markEverything, readOutboxPart, type OutboxPosition } from './syncCapture';
import { SyncCancelledError, runSyncRound } from './syncRun';

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let world: SyncWorld;
let phone: TestClient;
let web: TestClient;
const extra: TestClient[] = [];

beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });

function newClient(name: string): TestClient {
    const client = new TestClient(SQL, world, holder, name);
    client.run(() => {
        saveDeckConfig({ ...DEFAULT_DECK_CONFIG });
        for (const deck of DEFAULT_DECKS) saveDeck({ ...deck });
        for (const noteType of BUILTIN_NOTE_TYPES) saveNoteType(noteType);
    });
    return client;
}

beforeEach(() => {
    holder.pauses = 0;
    holder.onPause = null;
    world = new SyncWorld();
    phone = newClient('phone');
    web = newClient('web');
});
afterEach(() => {
    for (const client of [phone, web, ...extra.splice(0)]) client.close();
});

const BASIC = BUILTIN_NOTE_TYPES.find((type) => type.id === 1)!;

function addNotes(client: TestClient, count: number): number[] {
    return client.run(() => Array.from({ length: count }, (_, index) => createNote(BASIC, [`soru ${index}`, `cevap ${index}`], 1).cards[0].id));
}

function addReviews(client: TestClient, cardId: number, count: number): number[] {
    const ids = Array.from({ length: count }, (_, index) => 1_700_000_000_000 + index);
    for (const id of ids) client.db.runSync('INSERT INTO revlog (id, cardId, usn, ease, ivl, lastIvl, factor, time, type) VALUES (?, ?, -1, 3, 1, 0, 2500, 5000, 1)', id, cardId);
    return ids;
}

const dirtyRows = (client: TestClient, table: string) => client.db
    .getAllSync<{ rid: string }>('SELECT DISTINCT rid FROM sync_dirty WHERE tbl = ?', table).map((row: any) => Number(row.rid));

describe('capture in steps', () => {
    it('pauses, and takes what the learner does during a pause', async () => {
        const cards = addNotes(phone, 150);
        await phone.link();
        let flagged = false;
        holder.onPause = () => {
            if (flagged) return;
            flagged = true;
            phone.run(() => setCardFlag(cards[0], 6));
        };
        await captureAll(phone.env);
        expect(holder.pauses).toBeGreaterThan(0);
        expect(dirtyRows(phone, 'anki_cards')).toEqual([]);
        await syncUntilQuiet([phone]);
        await web.link();
        await syncUntilQuiet([phone, web]);
        expect(web.run(() => getAnkiCard(cards[0])!.flags)).toBe(6);
        expect(web.run(() => collectionSnapshot(web.db))).toEqual(phone.run(() => collectionSnapshot(phone.db)));
    });
});

describe('the outbox in parts', () => {
    it('gives every waiting group exactly once and never splits an object', async () => {
        // More groups than one page of rows holds, so page ends fall inside objects too.
        addNotes(phone, 431);
        await phone.link();
        captureChanges(phone.env, { limit: 1_000_000 });
        const waiting = phone.db.getAllSync('SELECT kind, id, grp FROM sync_out').map((row: any) => `${row.kind}:${row.id}:${row.grp}`).sort();
        expect(waiting.length).toBeGreaterThan(4_000);
        for (const partBytes of [1_500, 90_000, 10_000_000]) {
            const objects: PushObject[] = [];
            const groups: string[] = [];
            let after: OutboxPosition | null = null;
            let parts = 0;
            do {
                const part = readOutboxPart(phone.db, partBytes, after);
                objects.push(...part.objs);
                groups.push(...part.entries.map((entry) => `${entry.kind}:${entry.id}:${entry.grp}`));
                after = part.next;
                parts += 1;
            } while (after);
            expect(groups.sort()).toEqual(waiting);
            expect(new Set(objects.map((object) => `${object.k}:${object.id}`)).size).toBe(objects.length);
            if (partBytes === 1_500) expect(parts).toBeGreaterThan(50);
            if (partBytes === 10_000_000) expect(parts).toBe(1);
        }
    });
});

describe('the daily check', () => {
    it('looks only at answers it has no record of, and finds a missed answer and a missed deletion', async () => {
        const [cardId] = addNotes(phone, 1);
        const reviews = addReviews(phone, cardId, 30);
        await phone.link();
        await syncUntilQuiet([phone]);

        markEverything(phone.db, { verify: true });
        expect(dirtyRows(phone, 'revlog')).toEqual([]);
        expect(dirtyRows(phone, 'anki_cards')).toEqual([cardId]);
        await syncUntilQuiet([phone]);

        // Written and deleted behind the triggers' back, as an old cached web build would.
        const missed = 1_700_000_009_999;
        phone.db.runSync('INSERT INTO revlog (id, cardId, usn, ease, ivl, lastIvl, factor, time, type) VALUES (?, ?, -1, 4, 4, 1, 2500, 900, 1)', missed, cardId);
        phone.db.runSync('DELETE FROM revlog WHERE id = ?', reviews[7]);
        phone.db.runSync('DELETE FROM sync_dirty');
        markEverything(phone.db, { verify: true });
        expect(dirtyRows(phone, 'revlog').sort()).toEqual([reviews[7], missed].sort());

        await web.link();
        await syncUntilQuiet([phone, web]);
        const onWeb = web.db.getAllSync('SELECT id FROM revlog ORDER BY id').map((row: any) => Number(row.id));
        expect(onWeb).toEqual([...reviews.filter((id) => id !== reviews[7]), missed]);
    });
});

describe('a page applied in steps', () => {
    it('ends the same whatever the size of a step', async () => {
        const cards = addNotes(phone, 40);
        phone.run(() => {
            const deck = createDeck('Anatomi::Kemik::Üst');
            createNote(BASIC, ['alt deste', ''], deck.id);
        });
        addReviews(phone, cards[0], 40);
        await phone.link();
        await syncUntilQuiet([phone]);
        const wanted = phone.run(() => collectionSnapshot(phone.db));
        for (const size of [1, 7, undefined]) {
            const reader = newClient(`reader-${size ?? 'auto'}`);
            extra.push(reader);
            reader.objectsPerStep = size;
            await reader.link();
            await syncUntilQuiet([reader]);
            expect(reader.run(() => collectionSnapshot(reader.db))).toEqual(wanted);
        }
    });

    it('stops when the round is cancelled and carries on from there the next time', async () => {
        addNotes(phone, 40);
        await phone.link();
        await syncUntilQuiet([phone]);
        await web.link();
        let cancelled = false;
        holder.onPause = () => { cancelled = web.db.getAllSync('SELECT id FROM anki_cards').length > 0; };
        await expect(runSyncRound(web.env, web.transport, { now: web.now, objectsPerStep: 5, cancelled: () => cancelled }))
            .rejects.toBeInstanceOf(SyncCancelledError);
        const partly = web.db.getAllSync('SELECT id FROM anki_cards').length;
        expect(partly).toBeGreaterThan(0);
        expect(partly).toBeLessThan(40);
        holder.onPause = null;
        await syncUntilQuiet([phone, web]);
        expect(web.run(() => collectionSnapshot(web.db))).toEqual(phone.run(() => collectionSnapshot(phone.db)));
    });
});

describe('decks merged on another device', () => {
    it('sends a card to the deck its own was merged into, though that deck arrives after the merge', async () => {
        // "Patoloji" was made on two devices; the web's older one wins and the phone merges.
        const laptop = newClient('laptop');
        extra.push(laptop);
        const kept = web.run(() => createDeck('Patoloji')).id;
        await new Promise((resolve) => setTimeout(resolve, 5));
        const merged = phone.run(() => createDeck('Patoloji')).id;
        await phone.link();
        await phone.sync();
        await web.link();
        await syncUntilQuiet([web]);
        // The phone, which has not heard of the merge, adds a card to its own deck and is then lost.
        const cardId = phone.run(() => createNote(BASIC, ['telefon', ''], merged).cards[0].id);
        vi.spyOn(phone.transport, 'pull').mockRejectedValue(new TransportError('offline'));
        await phone.sync();
        await syncUntilQuiet([web]);
        expect(web.run(() => getAnkiCard(cardId)!.deckId)).toBe(kept);

        await laptop.link();
        const pull = laptop.transport.pull;
        vi.spyOn(laptop.transport, 'pull').mockImplementation(async (since, cursor) => {
            const page = await pull(since, cursor);
            // The deleted deck first, the one it went into after it.
            page.objs.sort((a, b) => Number(b.f.del?.[0] === true) - Number(a.f.del?.[0] === true));
            return page;
        });
        await syncUntilQuiet([laptop]);
        expect(laptop.run(() => getAllDecks().filter((deck) => deck.name === 'Patoloji').map((deck) => deck.id))).toEqual([kept]);
        expect(laptop.run(() => getAnkiCard(cardId)!.deckId)).toBe(kept);
    });
});

describe('progress on catalog cards without the catalog', () => {
    it('waits without being tried again in every round', async () => {
        await web.link();
        await web.sync();
        for (let index = 0; index < 50; index += 1) {
            web.db.runSync("INSERT INTO sync_parked (kind, id, ident, f) VALUES ('ccard', ?, NULL, ?)", String(5_000 + index), JSON.stringify({ flag: [3, 5_000_000 + index, 9] }));
        }
        const written: string[] = [];
        const run = web.db.runSync.bind(web.db);
        web.db.runSync = ((sql: string, ...params: any[]) => { written.push(sql); return run(sql, ...params); }) as never;
        await web.sync();
        expect(written.filter((sql) => sql.includes('sync_parked'))).toEqual([]);
        expect(web.db.getAllSync('SELECT id FROM sync_parked')).toHaveLength(50);
    });
});
