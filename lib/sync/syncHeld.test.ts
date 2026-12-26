// Objects too large to sync (docs/HESAP_SENKRON.md §8.6): held back alone, named, and sent as soon
// as they change, while everything else goes on.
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

import { SYNC_MAX_BODY_BYTES } from '../syncContract';
import { BUILTIN_NOTE_TYPES, DEFAULT_DECK_CONFIG, DEFAULT_DECKS, checksumField } from '../models';
import { createNote, deleteNotes, getNote, saveNote } from '../noteStore';
import { saveDeck } from '../deckStore';
import { saveDeckConfig } from '../deckPresets';
import { saveNoteType } from '../noteTypeStore';
import { SyncWorld, TestClient, syncUntilQuiet } from '../../test/syncHarness';
import { collectionSnapshot } from '../../test/syncSnapshot';
import { outboxCount } from './syncCapture';
import { heldObjects } from './syncHeld';

const BASIC = BUILTIN_NOTE_TYPES.find((type) => type.id === 1)!;
const picture = (bytes: number) => `<img src="data:image/png;base64,${'A'.repeat(bytes)}">`;

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let world: SyncWorld;
let phone: TestClient;
let web: TestClient;

beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });
beforeEach(async () => {
    world = new SyncWorld();
    phone = new TestClient(SQL, world, holder, 'phone');
    web = new TestClient(SQL, world, holder, 'web');
    for (const client of [phone, web]) {
        client.run(() => {
            saveDeckConfig({ ...DEFAULT_DECK_CONFIG });
            for (const deck of DEFAULT_DECKS) saveDeck({ ...deck });
            for (const noteType of BUILTIN_NOTE_TYPES) saveNoteType(noteType);
        });
        await client.link();
    }
    await syncUntilQuiet([phone, web]);
});
afterEach(() => {
    phone.close();
    web.close();
});

const add = (client: TestClient, front: string, back: string) => client.run(() => createNote(BASIC, [front, back], 1).note.id);
const noteOn = (client: TestClient, id: number) => client.run(() => getNote(id));
const edit = (client: TestClient, id: number, fields: string[]) => client.run(() => saveNote({
    ...getNote(id)!, fields, sfld: fields[0], csum: checksumField(fields[0]), mod: Math.floor(Date.now() / 1000), usn: -1,
}));
const held = (client: TestClient) => client.run(() => heldObjects(client.db));
const same = () => expect(web.run(() => collectionSnapshot(web.db))).toEqual(phone.run(() => collectionSnapshot(phone.db)));

describe('a note too large to send', () => {
    it('is held back alone; the notes around it, older and newer, reach the other device', async () => {
        const before = add(phone, 'önce', 'a');
        const large = add(phone, 'Mide <b>histolojisi</b>', picture(SYNC_MAX_BODY_BYTES));
        const after = add(phone, 'sonra', 'b');
        await syncUntilQuiet([phone, web]);
        expect(noteOn(web, before)?.fields[0]).toBe('önce');
        expect(noteOn(web, after)?.fields[0]).toBe('sonra');
        expect(noteOn(web, large)).toBeFalsy();
        expect(held(phone)).toEqual([{ kind: 'note', id: String(large), bytes: expect.any(Number), title: 'Mide histolojisi', cardId: expect.any(Number) }]);
        expect(held(phone)[0].bytes).toBeGreaterThan(SYNC_MAX_BODY_BYTES);
        // Nothing is counted as waiting, and no request carries it again.
        expect(outboxCount(phone.db)).toBe(0);
        const push = vi.spyOn(world.service, 'push');
        await phone.sync();
        expect(push).not.toHaveBeenCalled();
        // Later work still goes through.
        const later = add(phone, 'daha sonra', 'c');
        await syncUntilQuiet([phone, web]);
        expect(noteOn(web, later)?.fields[0]).toBe('daha sonra');
    });

    it('is sent, with its cards, once it is made smaller', async () => {
        const large = add(phone, 'büyük', picture(SYNC_MAX_BODY_BYTES));
        await syncUntilQuiet([phone, web]);
        edit(phone, large, ['küçüldü', 'metin']);
        await syncUntilQuiet([phone, web]);
        expect(held(phone)).toEqual([]);
        expect(noteOn(web, large)?.fields).toEqual(['küçüldü', 'metin']);
        same();
    });

    it('is held again when it changes and is still too large', async () => {
        const large = add(phone, 'büyük', picture(SYNC_MAX_BODY_BYTES));
        await phone.sync();
        edit(phone, large, ['hâlâ büyük', picture(SYNC_MAX_BODY_BYTES + 10)]);
        await phone.sync();
        expect(held(phone).map((object) => object.title)).toEqual(['hâlâ büyük']);
    });

    it('keeps its last synced version elsewhere when it grew too large later', async () => {
        const id = add(phone, 'not', 'kısa');
        await syncUntilQuiet([phone, web]);
        edit(phone, id, ['not', picture(SYNC_MAX_BODY_BYTES)]);
        await syncUntilQuiet([phone, web]);
        expect(noteOn(web, id)?.fields).toEqual(['not', 'kısa']);
        // An edit made elsewhere since wins as usual, and with it nothing is held any more.
        await new Promise((resolve) => { setTimeout(resolve, 5); });
        edit(web, id, ['not', 'webden']);
        await syncUntilQuiet([web, phone]);
        await phone.sync();
        expect(noteOn(phone, id)?.fields).toEqual(['not', 'webden']);
        expect(held(phone)).toEqual([]);
        same();
    });

    it('can be deleted: only the deletion is sent', async () => {
        const id = add(phone, 'not', 'kısa');
        const never = add(phone, 'hiç gitmedi', picture(SYNC_MAX_BODY_BYTES));
        await syncUntilQuiet([phone, web]);
        edit(phone, id, ['not', picture(SYNC_MAX_BODY_BYTES)]);
        await phone.sync();
        phone.run(() => deleteNotes([id, never]));
        await syncUntilQuiet([phone, web]);
        expect(held(phone)).toEqual([]);
        expect(noteOn(web, id)).toBeFalsy();
        expect(outboxCount(phone.db)).toBe(0);
        same();
    });
});

describe('sizes that fit', () => {
    it('sends notes just under the limit, each in a request it fits in', async () => {
        const ids = Array.from({ length: 4 }, (_, index) => add(phone, `not ${index}`, picture(SYNC_MAX_BODY_BYTES * (index % 2 ? 0.95 : 0.4))));
        await syncUntilQuiet([phone, web]);
        expect(held(phone)).toEqual([]);
        for (const id of ids) expect(noteOn(web, id)).toBeTruthy();
        same();
    });

    it('counts bytes, not letters: a long Turkish text does not overfill a request', async () => {
        const ids = Array.from({ length: 3 }, (_, index) => add(phone, `ş${index}`, 'ğ'.repeat(700_000)));
        await syncUntilQuiet([phone, web]);
        expect(held(phone)).toEqual([]);
        for (const id of ids) expect(noteOn(web, id)?.fields[1].length).toBe(700_000);
    });
});

it('finds the object the server refuses, though it looked small enough here', async () => {
    // Each version fits in a request; together they are more than the server keeps in one object.
    const id = add(phone, 'iki yarım', picture(1_200_000));
    await syncUntilQuiet([phone, web]);
    edit(phone, id, [picture(1_000_000), noteOn(phone, id)!.fields[1]]);
    const others = Array.from({ length: 6 }, (_, index) => add(phone, `diğer ${index}`, 'x'));
    await syncUntilQuiet([phone, web]);
    expect(held(phone).map((object) => object.id)).toEqual([String(id)]);
    for (const other of others) expect(noteOn(web, other)).toBeTruthy();
    expect(noteOn(web, id)?.fields[0]).toBe('iki yarım');
    edit(phone, id, ['iki yarım yine', noteOn(phone, id)!.fields[1]]);
    await syncUntilQuiet([phone, web]);
    expect(held(phone)).toEqual([]);
    same();
});
