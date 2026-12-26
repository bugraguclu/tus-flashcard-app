// A server restored from its hourly backup (docs/HESAP_SENKRON.md §8.5): the devices notice the
// older copy, pull it again and send back what it lacks, and converge without losing anything.
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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

import { runBackup } from '../../server/account/backup.ts';
import { BUILTIN_NOTE_TYPES, DEFAULT_DECK_CONFIG, DEFAULT_DECKS } from '../models';
import { createNote, deleteNotes, getNote, saveNote, setCardFlag, getAnkiCard } from '../noteStore';
import { saveDeck } from '../deckStore';
import { saveDeckConfig } from '../deckPresets';
import { saveNoteType } from '../noteTypeStore';
import { SyncWorld, TestClient, syncUntilQuiet } from '../../test/syncHarness';
import { collectionSnapshot } from '../../test/syncSnapshot';

const SILENT = { info: () => undefined, warn: () => undefined, error: () => undefined };
const BASIC = BUILTIN_NOTE_TYPES.find((type) => type.id === 1)!;

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let root: string;
let world: SyncWorld;
let phone: TestClient;
let web: TestClient;

beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });

function freshInstall(client: TestClient): void {
    client.run(() => {
        saveDeckConfig({ ...DEFAULT_DECK_CONFIG });
        for (const deck of DEFAULT_DECKS) saveDeck({ ...deck });
        for (const noteType of BUILTIN_NOTE_TYPES) saveNoteType(noteType);
    });
}

beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'tusankim-restore-'));
    world = new SyncWorld(join(root, 'collections'));
    phone = new TestClient(SQL, world, holder, 'phone');
    web = new TestClient(SQL, world, holder, 'web');
    freshInstall(phone);
    freshInstall(web);
});
afterEach(() => {
    phone.close();
    web.close();
    world.collections.closeAll();
    rmSync(root, { recursive: true, force: true });
});

function backup(): void {
    runBackup({ dir: join(root, 'backup'), accountsPath: world.accountsPath, collectionsDir: world.collections.dir }, SILENT);
}

/** Stops the server's use of the live file and puts the backup copy in its place. */
function restore(): void {
    world.collections.closeAll();
    const file = `${world.userId}.sqlite`;
    for (const suffix of ['-wal', '-shm']) rmSync(join(root, 'collections', file + suffix), { force: true });
    copyFileSync(join(root, 'backup', 'collections', file), join(root, 'collections', file));
}

function expectConverged(): void {
    expect(web.run(() => collectionSnapshot(web.db))).toEqual(phone.run(() => collectionSnapshot(phone.db)));
}

describe('a server restored from an older backup', () => {
    it('gets back every change made after the backup, and both devices converge', async () => {
        const first = phone.run(() => createNote(BASIC, ['Önce', 'yedekte'], 1));
        await phone.link();
        await web.link();
        await syncUntilQuiet([phone, web]);
        backup();

        // After the backup: a new note on the phone, an edit and a flag on the browser.
        const later = phone.run(() => createNote(BASIC, ['Sonra', 'yedekte yok'], 1));
        web.run(() => {
            const note = getNote(first.note.id)!;
            saveNote({ ...note, fields: ['Önce', 'düzenlendi'] });
            setCardFlag(first.cards[0].id, 3);
        });
        await syncUntilQuiet([phone, web]);
        const before = phone.run(() => collectionSnapshot(phone.db));

        restore();
        await syncUntilQuiet([phone, web]);

        expect(phone.run(() => collectionSnapshot(phone.db))).toEqual(before);
        expectConverged();
        const server = world.serverObjects();
        expect(JSON.stringify(server)).toContain('yedekte yok');
        expect(server.filter((obj) => obj.k === 'note')).toHaveLength(2);
        expect(phone.run(() => getNote(later.note.id))).toBeTruthy();
        expect(JSON.stringify(server)).toContain('düzenlendi');
    });

    it('notices the restore even after another device has moved the counter past where it was', async () => {
        phone.run(() => createNote(BASIC, ['A', 'a'], 1));
        await phone.link();
        await web.link();
        await syncUntilQuiet([phone, web]);
        backup();
        for (let index = 0; index < 3; index += 1) {
            phone.run(() => createNote(BASIC, [`Sonra ${index}`, 'x'], 1));
            await phone.sync();
        }
        await web.sync();
        restore();
        // The browser writes several times before the phone looks: the counter passes the phone's.
        for (let index = 0; index < 5; index += 1) {
            web.run(() => createNote(BASIC, [`Tarayıcı ${index}`, 'y'], 1));
            await web.sync();
        }
        await syncUntilQuiet([phone, web]);
        expectConverged();
        expect(phone.run(() => phone.db.getAllSync('SELECT id FROM notes'))).toHaveLength(9);
    });

    it('keeps a deletion made after the backup deleted', async () => {
        const doomed = phone.run(() => createNote(BASIC, ['Silinecek', 'z'], 1));
        await phone.link();
        await web.link();
        await syncUntilQuiet([phone, web]);
        backup();
        web.run(() => deleteNotes([doomed.note.id]));
        await syncUntilQuiet([phone, web]);
        restore();
        await syncUntilQuiet([phone, web]);
        for (const client of [phone, web]) expect(client.run(() => getAnkiCard(doomed.cards[0].id))).toBeFalsy();
        expectConverged();
    });
});
