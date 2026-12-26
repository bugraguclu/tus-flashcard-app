// When media rounds run, and that nothing they meet holds up the notes (docs/HESAP_SENKRON.md §17.3).
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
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

import { BUILTIN_NOTE_TYPES, DEFAULT_DECK_CONFIG, DEFAULT_DECKS } from '../models';
import { createNote, getNote } from '../noteStore';
import { saveDeck } from '../deckStore';
import { saveDeckConfig } from '../deckPresets';
import { saveNoteType } from '../noteTypeStore';
import { MediaClient, MediaWorld, shaOf } from '../../test/mediaHarness';
import { renamedMedia } from './mediaConflict';
import { MediaEngine, NAMES_BUDGET_MS, noteFilesChanged, type MediaSyncStatus } from './mediaEngine';

const BASIC = BUILTIN_NOTE_TYPES.find((type) => type.id === 1)!;
let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let root: string;
let world: MediaWorld;
let phone: MediaClient;
let web: MediaClient;
const engines: MediaEngine[] = [];

beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });
beforeEach(async () => {
    root = mkdtempSync(join(tmpdir(), 'tusankim-engine-'));
    world = new MediaWorld(join(root, 'media'));
    phone = new MediaClient(SQL, world, holder, 'phone');
    web = new MediaClient(SQL, world, holder, 'web');
    for (const client of [phone, web]) {
        client.run(() => {
            saveDeckConfig({ ...DEFAULT_DECK_CONFIG });
            for (const deck of DEFAULT_DECKS) saveDeck({ ...deck });
            for (const noteType of BUILTIN_NOTE_TYPES) saveNoteType(noteType);
        });
        await client.link();
        await client.sync();
    }
});
afterEach(() => {
    vi.useRealTimers();
    for (const engine of engines.splice(0)) engine.stop();
    phone.close();
    web.close();
    world.folders.closeAll();
    rmSync(root, { recursive: true, force: true });
});

function engineFor(client: MediaClient) {
    const seen: { last: MediaSyncStatus | null; renamed: number[] } = { last: null, renamed: [] };
    const engine = new MediaEngine({
        env: client.env,
        transport: client.mediaTransport,
        files: client.files,
        flush: async () => undefined,
        onStatus: (status) => { seen.last = status; },
        onNotesChanged: (ids) => { seen.renamed.push(...ids); },
        notesSettled: () => true,
    });
    engines.push(engine);
    return { engine, seen };
}
const add = (client: MediaClient, front: string) => client.run(() => createNote(BASIC, [front, 'cevap'], 1).note.id);
const settled = (seen: { last: MediaSyncStatus | null }, check: (status: MediaSyncStatus) => boolean) =>
    vi.waitFor(() => expect(seen.last && check(seen.last)).toBe(true), { timeout: 5_000, interval: 5 });

it('sends after a note round and fetches when the server says the files changed', async () => {
    const sender = engineFor(phone);
    const receiver = engineFor(web);
    await sender.engine.retryNow();
    await receiver.engine.retryNow();
    const picture = randomBytes(3_000);
    phone.addFile('a.png', picture);
    add(phone, '<img src="a.png">');
    await phone.sync();
    sender.engine.afterNotes();
    await settled(sender.seen, (status) => status.phase === 'idle' && status.used === 3_000);
    await web.sync();
    receiver.engine.remoteHead(world.media.head(world.userId));
    await vi.waitFor(() => expect(web.stored.get('a.png')?.length).toBe(3_000));
    await settled(receiver.seen, (status) => status.phase === 'idle' && status.downloads === 0);
});

it('fetches a file that was listed before the note using it arrived', async () => {
    const { engine } = engineFor(web);
    phone.addFile('a.png', randomBytes(50));
    add(phone, '<img src="a.png">');
    await phone.syncAll();
    await engine.retryNow();
    expect(web.stored.has('a.png')).toBe(false);
    await web.sync();
    engine.afterNotes();
    await vi.waitFor(() => expect(web.stored.has('a.png')).toBe(true));
});

it('leaves a quiet account alone', async () => {
    const { engine } = engineFor(phone);
    await engine.retryNow();
    const list = vi.spyOn(world.media, 'list');
    engine.afterNotes();
    engine.remoteHead(world.media.head(world.userId));
    engine.filesChanged(['kullanilmayan.png']);
    await new Promise((resolve) => { setTimeout(resolve, 20); });
    expect(list).not.toHaveBeenCalled();
});

it('says offline, keeps the notes going and goes on when they get through again', async () => {
    const { engine, seen } = engineFor(phone);
    phone.addFile('a.png', randomBytes(50));
    const id = add(phone, '<img src="a.png">');
    phone.online = false;
    await engine.retryNow();
    expect(seen.last).toMatchObject({ phase: 'offline', errorCode: 'offline' });
    phone.online = true;
    // A media failure never reaches the note round.
    await phone.sync();
    await web.sync();
    expect(web.run(() => getNote(id))?.fields[0]).toContain('a.png');
    engine.afterNotes();
    await settled(seen, (status) => status.phase === 'idle');
    expect(Object.keys(world.names())).toEqual(['a.png']);
});

it('tries again on its own, waiting longer each time', async () => {
    const { engine, seen } = engineFor(phone);
    phone.addFile('a.png', randomBytes(50));
    add(phone, '<img src="a.png">');
    const list = vi.spyOn(world.media, 'list').mockImplementation(() => { throw Object.assign(new Error('down'), { code: 'server_error' }); });
    vi.useFakeTimers();
    await engine.retryNow();
    expect(seen.last).toMatchObject({ phase: 'error', errorCode: 'server_error' });
    expect(list).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(10_100);
    expect(list).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(10_100);
    expect(list).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(list).toHaveBeenCalledTimes(3);
    list.mockRestore();
    await vi.advanceTimersByTimeAsync(41_000);
    vi.useRealTimers();
    await settled(seen, (status) => status.phase === 'idle');
});

describe('names before notes', () => {
    it('renames a taken name before the note is pushed, and tells the screens', async () => {
        phone.addFile('image.png', randomBytes(20));
        add(phone, '<img src="image.png">');
        await phone.syncAll();
        const { engine, seen } = engineFor(web);
        const mine = randomBytes(30);
        web.addFile('image.png', mine);
        const id = add(web, 'web <img src="image.png">');
        await engine.nameNewFiles();
        expect(seen.renamed).toEqual([id]);
        await web.sync();
        await phone.sync();
        expect(phone.run(() => getNote(id))?.fields[0]).toContain(renamedMedia('image.png', shaOf(mine)));
    });

    it('gives up after its time, so a server that does not answer never holds up the notes', async () => {
        const { engine } = engineFor(phone);
        phone.addFile('a.png', randomBytes(20));
        add(phone, '<img src="a.png">');
        (phone.mediaTransport as { list: unknown }).list = () => new Promise(() => undefined);
        vi.useFakeTimers();
        let done = false;
        const naming = engine.nameNewFiles().then(() => { done = true; });
        await vi.advanceTimersByTimeAsync(NAMES_BUDGET_MS - 100);
        expect(done).toBe(false);
        await vi.advanceTimersByTimeAsync(200);
        await naming;
    });
});

it('looks again at a used file that was written here, not at its own writes', async () => {
    const { engine, seen } = engineFor(phone);
    phone.addFile('a.png', randomBytes(20));
    const id = add(phone, '<img src="a.png">');
    await phone.sync();
    await engine.retryNow();
    vi.useFakeTimers();
    const other = randomBytes(25);
    phone.stored.set('a.png', other);
    noteFilesChanged(phone.db, ['a.png']);
    engine.filesChanged(['a.png']);
    await vi.advanceTimersByTimeAsync(2_000);
    vi.useRealTimers();
    await vi.waitFor(() => expect(seen.renamed).toEqual([id]));
    await vi.waitFor(() => expect(Object.keys(world.names())).toContain(renamedMedia('a.png', shaOf(other))));
});

it('does nothing after it was stopped', async () => {
    const { engine, seen } = engineFor(phone);
    engine.stop();
    await engine.retryNow();
    await engine.nameNewFiles();
    engine.afterNotes();
    expect(seen.last).toBeNull();
});
