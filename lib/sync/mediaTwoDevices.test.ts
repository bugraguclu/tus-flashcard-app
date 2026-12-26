// Pictures and sounds between an iPhone and a browser (docs/HESAP_SENKRON.md §17), on the app's
// own media round and the server's own media service.
import { randomBytes } from 'node:crypto';
import { cpSync, mkdtempSync, rmSync, truncateSync } from 'node:fs';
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

import { CATALOG_PACK_ID } from '../catalogRows';
import { CATALOG_MEDIA_FILES } from '../catalogMediaFiles';
import { MEDIA_CHUNK_BYTES } from '../mediaContract';
import { BUILTIN_NOTE_TYPES, DEFAULT_DECK_CONFIG, DEFAULT_DECKS, checksumField } from '../models';
import { createNote, deleteNotes, getNote, saveNote } from '../noteStore';
import { saveDeck } from '../deckStore';
import { saveDeckConfig } from '../deckPresets';
import { getNoteType, saveNoteType } from '../noteTypeStore';
import { runMediaBackup } from '../../server/account/mediaBackup.ts';
import { RELEASE_GRACE_MS, RELEASED_TTL_MS, type MediaServiceDeps } from '../../server/account/media.ts';
import { MediaClient, MediaWorld, shaOf, syncAllUntilQuiet } from '../../test/mediaHarness';
import { renamedMedia } from './mediaConflict';
import { hasMediaDirty } from './mediaState';

const BASIC = BUILTIN_NOTE_TYPES.find((type) => type.id === 1)!;

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let root: string;
let world: MediaWorld;
let phone: MediaClient;
let web: MediaClient;
const clients: MediaClient[] = [];

beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });

function device(name: string): MediaClient {
    const client = new MediaClient(SQL, world, holder, name);
    clients.push(client);
    client.run(() => {
        saveDeckConfig({ ...DEFAULT_DECK_CONFIG });
        for (const deck of DEFAULT_DECKS) saveDeck({ ...deck });
        for (const noteType of BUILTIN_NOTE_TYPES) saveNoteType(noteType);
    });
    return client;
}

function open(deps: Partial<MediaServiceDeps> = {}): void {
    world = new MediaWorld(join(root, 'media'), deps);
    phone = device('phone');
    web = device('web');
}

beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'tusankim-media-'));
    open();
});
afterEach(() => {
    vi.restoreAllMocks();
    for (const client of clients.splice(0)) client.close();
    world.folders.closeAll();
    rmSync(root, { recursive: true, force: true });
});

const addNote = (client: MediaClient, front: string, back = 'cevap'): number => client.run(() => createNote(BASIC, [front, back], 1).note.id);
const fieldsOf = (client: MediaClient, id: number): string[] => client.run(() => getNote(id)!.fields);
function edit(client: MediaClient, id: number, fields: string[]): void {
    client.run(() => saveNote({ ...getNote(id)!, fields, sfld: fields[0], csum: checksumField(fields[0]), mod: Math.floor(Date.now() / 1000), usn: -1 }));
}
const same = (client: MediaClient, name: string, bytes: Uint8Array) => {
    expect(client.stored.has(name), `${client.name} has ${name}`).toBe(true);
    expect(Buffer.compare(client.stored.get(name)!, bytes), `${client.name}: ${name}`).toBe(0);
};

describe('files follow the notes that use them', () => {
    it('brings a picture and a sound to the other device, and only used files', async () => {
        const [picture, sound] = [randomBytes(300_000), randomBytes(MEDIA_CHUNK_BYTES + 500_000)];
        phone.addFile('kalp.png', picture);
        phone.addFile('ses.mp3', sound);
        phone.addFile('kullanilmayan.png', randomBytes(10));
        const id = addNote(phone, 'Kalp <img src="kalp.png">', 'S1 [sound:ses.mp3]');
        await phone.link();
        await web.link();
        await syncAllUntilQuiet([phone, web]);
        expect(fieldsOf(web, id)).toEqual(['Kalp <img src="kalp.png">', 'S1 [sound:ses.mp3]']);
        same(web, 'kalp.png', picture);
        same(web, 'ses.mp3', sound);
        expect(Object.keys(world.names())).toEqual(['kalp.png', 'ses.mp3']);
        // A quiet round moves no bytes.
        const before = [phone.chunks, web.chunks];
        await syncAllUntilQuiet([phone, web]);
        expect([phone.chunks, web.chunks]).toEqual(before);
    });

    it('finds files of a collection that synced before files did', async () => {
        const picture = randomBytes(5_000);
        phone.addFile('eski.png', picture);
        addNote(phone, '<img src="eski.png">');
        await phone.link();
        await phone.sync();
        // As left by a version without media sync: nothing was looked at.
        phone.db.execSync("DELETE FROM sync_media_dirty; DELETE FROM sync_media_ref; DELETE FROM sync_meta WHERE k = 'mediaScan'");
        await web.link();
        await syncAllUntilQuiet([phone, web]);
        same(web, 'eski.png', picture);
    });

    it('carries the files of note types: fonts, scripts and template pictures', async () => {
        const [font, logo] = [randomBytes(2_000), randomBytes(1_000)];
        phone.addFile('_yazi.woff2', font);
        phone.addFile('_logo.svg', logo);
        phone.run(() => saveNoteType({
            ...BASIC, id: 77_001, name: 'Kendi türüm', css: "@font-face { src: url('_yazi.woff2'); }",
            templates: [{ ...BASIC.templates[0], qfmt: '<img src="_logo.svg">{{Ön}}<img src="{{Arka}}.png">' }],
        }));
        await phone.link();
        await web.link();
        await syncAllUntilQuiet([phone, web]);
        same(web, '_yazi.woff2', font);
        same(web, '_logo.svg', logo);
    });

    it('sends a file saved again under the same name as a new file', async () => {
        const [first, second] = [randomBytes(900), randomBytes(1_100)];
        phone.addFile('cizim.png', first);
        const id = addNote(phone, '<img src="cizim.png">');
        await phone.link();
        await web.link();
        await syncAllUntilQuiet([phone, web]);
        phone.addFile('cizim.png', second);
        await syncAllUntilQuiet([phone, web]);
        const name = renamedMedia('cizim.png', shaOf(second));
        for (const client of [phone, web]) {
            expect(fieldsOf(client, id)[0]).toBe(`<img src="${name}">`);
            same(client, name, second);
        }
    });
});

describe('two different files with one name', () => {
    it('keeps both, and every note shows the picture it was made with', async () => {
        const [phonePicture, webPicture] = [randomBytes(4_000), randomBytes(5_000)];
        phone.addFile('image.png', phonePicture);
        web.addFile('image.png', webPicture);
        const phoneNote = addNote(phone, 'telefon <img src="image.png">');
        const webNote = addNote(web, 'web <img src="image.png">');
        await phone.link();
        await web.link();
        await syncAllUntilQuiet([phone, web]);
        const renamed = renamedMedia('image.png', shaOf(webPicture));
        expect(renamed).toMatch(/^image-[0-9a-f]{8}\.png$/);
        for (const client of [phone, web]) {
            expect(fieldsOf(client, phoneNote)[0]).toBe('telefon <img src="image.png">');
            expect(fieldsOf(client, webNote)[0]).toBe(`web <img src="${renamed}">`);
            same(client, 'image.png', phonePicture);
            same(client, renamed, webPicture);
        }
    });

    it('keeps both when the notes met before the files did', async () => {
        const [phonePicture, webPicture] = [randomBytes(400), randomBytes(500)];
        phone.addFile('image.png', phonePicture);
        web.addFile('image.png', webPicture);
        const phoneNote = addNote(phone, 'telefon <img src="image.png">');
        const webNote = addNote(web, 'web <img src="image.png">');
        await phone.link();
        await web.link();
        for (const client of [phone, web, phone, web]) await client.sync();
        // An edit made here a moment ago, not captured yet, is this device's own text as well.
        const third = addNote(web, 'web 2 <img src="image.png">');
        await syncAllUntilQuiet([phone, web]);
        const renamed = renamedMedia('image.png', shaOf(webPicture));
        for (const client of [phone, web]) {
            expect(fieldsOf(client, phoneNote)[0]).toContain('src="image.png"');
            expect(fieldsOf(client, webNote)[0]).toContain(`src="${renamed}"`);
            expect(fieldsOf(client, third)[0]).toContain(`src="${renamed}"`);
            same(client, 'image.png', phonePicture);
            same(client, renamed, webPicture);
        }
    });

    it('names new files before the note is sent, so nobody sees the wrong picture', async () => {
        await phone.link();
        await web.link();
        phone.addFile('image.png', randomBytes(50));
        addNote(phone, '<img src="image.png">');
        await syncAllUntilQuiet([phone, web]);
        const other = randomBytes(60);
        const client = device('laptop');
        client.addFile('image.png', other);
        const id = addNote(client, 'laptop <img src="image.png">');
        await client.link();
        const { captureAll } = await import('./syncCapture');
        await client.run(() => captureAll(client.env));
        await client.syncMedia({ transfer: false });
        await client.sync();
        await phone.sync();
        expect(fieldsOf(phone, id)[0]).toBe(`laptop <img src="${renamedMedia('image.png', shaOf(other))}">`);
    });

    it('treats the same file on both devices as one', async () => {
        const picture = randomBytes(700);
        for (const client of [phone, web]) client.addFile('ortak.png', picture);
        const id = addNote(phone, '<img src="ortak.png">');
        addNote(web, 'web <img src="ortak.png">');
        await phone.link();
        await web.link();
        await syncAllUntilQuiet([phone, web]);
        expect(world.names()).toEqual({ 'ortak.png': shaOf(picture) });
        expect(fieldsOf(web, id)[0]).toBe('<img src="ortak.png">');
        expect(web.chunks).toBe(0);
    });

    it('still knows its own notes after the account forgot this device', async () => {
        const [phonePicture, webPicture] = [randomBytes(80), randomBytes(90)];
        const webNote = addNote(web, 'web <img src="image.png">');
        web.addFile('image.png', webPicture);
        await web.link();
        await web.sync();
        world.service.removeDevice(world.userId, web.env.dev);
        await web.sync();
        phone.addFile('image.png', phonePicture);
        addNote(phone, 'telefon <img src="image.png">');
        await phone.link();
        await phone.syncAll();
        await syncAllUntilQuiet([web, phone]);
        expect(fieldsOf(phone, webNote)[0]).toContain(renamedMedia('image.png', shaOf(webPicture)));
        same(phone, renamedMedia('image.png', shaOf(webPicture)), webPicture);
    });
});

describe('interruptions', () => {
    it('continues a transfer cut off on either side without sending the start again', async () => {
        const sound = randomBytes(MEDIA_CHUNK_BYTES * 4 + 10);
        phone.addFile('uzun.m4a', sound);
        addNote(phone, '[sound:uzun.m4a]');
        await phone.link();
        await phone.sync();
        let left = 11;
        phone.faults = { dropRequest: 0.5, dropReply: 0, random: () => { left -= 1; return left > 0 ? 1 : 0; } };
        expect(await phone.syncMedia()).toBeNull();
        const sent = phone.chunks;
        expect(sent).toBeGreaterThan(0);
        phone.faults = null;
        await phone.syncMedia();
        expect(phone.chunks).toBe(5);

        await web.link();
        await web.sync();
        left = 7;
        web.faults = { dropRequest: 0.5, dropReply: 0, random: () => { left -= 1; return left > 0 ? 1 : 0; } };
        expect(await web.syncMedia()).toBeNull();
        expect(web.stored.has('uzun.m4a')).toBe(false);
        expect(web.chunks).toBeGreaterThan(0);
        web.faults = null;
        await web.syncMedia();
        expect(web.chunks).toBe(5);
        same(web, 'uzun.m4a', sound);
        expect(web.parts.size).toBe(0);
    });

    it('syncs notes while files cannot move', async () => {
        phone.addFile('a.png', randomBytes(100));
        const id = addNote(phone, '<img src="a.png">');
        await phone.link();
        await web.link();
        vi.spyOn(world.media, 'list').mockImplementation(() => { throw Object.assign(new Error('down'), { code: 'server_error' }); });
        expect(await phone.syncAll()).toBeNull();
        expect(await web.syncAll()).toBeNull();
        expect(fieldsOf(web, id)[0]).toBe('<img src="a.png">');
        vi.restoreAllMocks();
        await syncAllUntilQuiet([phone, web]);
        expect(web.stored.has('a.png')).toBe(true);
    });

    it('keeps a file the learner added here while the account’s was arriving', async () => {
        const [theirs, mine] = [randomBytes(1_000), randomBytes(1_200)];
        phone.addFile('image.png', theirs);
        addNote(phone, '<img src="image.png">');
        await phone.link();
        await phone.syncAll();
        await web.link();
        await web.sync();
        const get = web.mediaTransport.get;
        (web.mediaTransport as { get: typeof get }).get = async (sha, offset) => {
            const bytes = await get(sha, offset);
            web.addFile('image.png', mine);
            return bytes;
        };
        await web.syncMedia();
        same(web, 'image.png', mine);
        (web.mediaTransport as { get: typeof get }).get = get;
        const id = addNote(web, 'web <img src="image.png">');
        await syncAllUntilQuiet([web, phone]);
        same(web, 'image.png', theirs);
        same(phone, renamedMedia('image.png', shaOf(mine)), mine);
        expect(fieldsOf(phone, id)[0]).toContain(renamedMedia('image.png', shaOf(mine)));
    });

    it('says so when this device cannot store a file, and fetches it later', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        phone.addFile('a.png', randomBytes(100));
        addNote(phone, '<img src="a.png">');
        await phone.link();
        await phone.syncAll();
        await web.link();
        web.diskFull = true;
        expect(await web.syncAll()).toMatchObject({ errorCode: 'device_storage', downloads: 1 });
        web.diskFull = false;
        expect(await web.syncAll()).toMatchObject({ errorCode: null, downloads: 0 });
    });
});

describe('limits', () => {
    it('leaves out a file over the size limit and names it, sending the rest', async () => {
        phone.close();
        web.close();
        clients.length = 0;
        world.folders.closeAll();
        open({ maxFileBytes: 1_000 });
        phone.addFile('buyuk.mp4', randomBytes(1_001));
        phone.addFile('kucuk.png', randomBytes(900));
        addNote(phone, '<video src="buyuk.mp4"></video><img src="kucuk.png">');
        await phone.link();
        expect(await phone.syncAll()).toMatchObject({ tooLarge: ['buyuk.mp4'], uploads: 0 });
        // Not read again on every round, but looked at again once it is replaced.
        const read = vi.spyOn(phone.files, 'read');
        await phone.syncAll();
        expect(read).not.toHaveBeenCalled();
        phone.addFile('buyuk.mp4', randomBytes(800));
        expect(await phone.syncAll()).toMatchObject({ tooLarge: [] });
        expect(Object.keys(world.names())).toEqual(['buyuk.mp4', 'kucuk.png']);
    });

    it('fills the account’s space, says what is left out, and goes on once there is room', async () => {
        phone.close();
        web.close();
        clients.length = 0;
        world.folders.closeAll();
        open({ quotaBytes: 1_000 });
        phone.addFile('a.png', randomBytes(700));
        phone.addFile('b.png', randomBytes(600));
        const first = addNote(phone, '<img src="a.png">');
        addNote(phone, '<img src="b.png">');
        await phone.link();
        const full = await phone.syncAll();
        expect(full).toMatchObject({ noRoom: 1, errorCode: 'quota_exceeded', quota: 1_000 });
        expect(full!.used).toBeLessThanOrEqual(1_000);
        phone.run(() => deleteNotes([first]));
        const later = Date.now() + RELEASE_GRACE_MS + 1;
        world.serverNow = () => later;
        await phone.syncAll();
        await phone.syncAll();
        expect(Object.values(world.names()).some((sha) => sha.includes('missing'))).toBe(false);
    });
});

describe('files nothing uses any more', () => {
    it('lets them go everywhere, brings them back with the note, and removes them after a month', async () => {
        const picture = randomBytes(300);
        phone.addFile('a.png', picture);
        const id = addNote(phone, 'eski <img src="a.png">');
        await phone.link();
        await web.link();
        await syncAllUntilQuiet([phone, web]);
        // The browser goes offline and edits the note; the phone takes the picture out.
        web.online = false;
        edit(phone, id, ['yeni', 'cevap']);
        let later = Date.now() + RELEASE_GRACE_MS + 1;
        world.serverNow = () => later;
        await phone.syncAll();
        expect(world.names()).toEqual({});
        same(phone, 'a.png', picture);
        web.online = true;
        const again = addNote(web, 'yeniden <img src="a.png">');
        await syncAllUntilQuiet([web, phone]);
        expect(world.names()).toEqual({ 'a.png': shaOf(picture) });
        // The note is deleted everywhere: a month later the bytes are gone too.
        phone.run(() => deleteNotes([again]));
        later += RELEASE_GRACE_MS + 1;
        await syncAllUntilQuiet([phone, web]);
        expect(world.names()).toEqual({});
        later += RELEASED_TTL_MS + 1;
        world.media.sweep();
        expect(world.folders.get(world.userId).storedBytes()).toBe(0);
        // A device that comes back even later still has the file and sends it again.
        addNote(web, 'son <img src="a.png">');
        await syncAllUntilQuiet([web, phone]);
        expect(world.names()).toEqual({ 'a.png': shaOf(picture) });
        expect(world.media.list(world.userId, '0', null).files[0].ready).toBe(true);
    });

    it('keeps files of notes that wait for the catalog', async () => {
        const picture = randomBytes(30);
        await phone.link();
        await web.link();
        phone.addFile('benim.png', picture);
        phone.run(() => phone.db.runSync(
            "INSERT INTO notes (id, noteTypeId, sfld, csum, tags, data, updated_at, usn, tombstone) VALUES (900, 1, 's', 0, '', ?, 0, -1, 0)",
            JSON.stringify({
                id: 900, guid: 'kat-1', noteTypeId: 1, mod: 1, usn: -1, tags: [], fields: ['<img src="benim.png">', 'b'], sfld: 's', csum: 0, flags: 0,
                catalogPack: CATALOG_PACK_ID, catalogFieldsEdited: true,
            }),
        ));
        await phone.syncAll();
        expect(Object.keys(world.names())).toEqual(['benim.png']);
        world.serverNow = () => Date.now() + RELEASE_GRACE_MS + 1;
        await web.syncAll();
        await web.syncAll();
        expect(web.db.getAllSync('SELECT id FROM sync_parked')).toHaveLength(1);
        expect(Object.keys(world.names())).toEqual(['benim.png']);
    });
});

describe('the paid catalog', () => {
    it('never sends the catalog’s own pictures, whoever refers to them', async () => {
        const { readBundledCatalogMedia } = await import('../../test/catalogMediaFixture');
        const media = await readBundledCatalogMedia();
        const [name, bytes] = [...media][0];
        phone.addFile(name, bytes);
        phone.addFile('kopya.png', bytes);
        phone.addFile('benim.png', randomBytes(10));
        addNote(phone, `<img src="${name}"><img src="kopya.png"><img src="benim.png">`);
        await phone.link();
        await phone.syncAll();
        expect(Object.keys(world.names())).toEqual(['benim.png']);
        const stored = world.folders.get(world.userId);
        expect(stored.blob(shaOf(bytes))).toBeUndefined();
    });

    it('does not look at unedited catalog notes at all', async () => {
        phone.addFile('katalogdan.png', randomBytes(10));
        phone.run(() => phone.db.runSync(
            "INSERT INTO notes (id, noteTypeId, sfld, csum, tags, data, updated_at, usn, tombstone) VALUES (901, 1, 's', 0, '', ?, 0, -1, 0)",
            JSON.stringify({ id: 901, guid: 'kat-2', noteTypeId: 1, mod: 1, usn: -1, tags: [], fields: ['<img src="katalogdan.png">', 'b'], sfld: 's', csum: 0, flags: 0, catalogPack: CATALOG_PACK_ID }),
        ));
        await phone.link();
        await phone.syncAll();
        expect(world.names()).toEqual({});
        expect(phone.run(() => hasMediaDirty(phone.db))).toBe(false);
    });

    it('renames the learner’s own file that has a catalog picture’s name', async () => {
        const name = Object.keys(CATALOG_MEDIA_FILES)[0];
        const mine = randomBytes(40);
        web.addFile(name, mine);
        const id = addNote(web, `<img src="${name}">`);
        await web.link();
        await phone.link();
        await syncAllUntilQuiet([web, phone]);
        const renamed = renamedMedia(name, shaOf(mine));
        expect(fieldsOf(phone, id)[0]).toBe(`<img src="${renamed}">`);
        same(phone, renamed, mine);
        expect(Object.keys(world.names())).toEqual([renamed]);
    });
});

describe('the server loses or restores files', () => {
    it('gets back what a restored backup lacks', async () => {
        const [a, b] = [randomBytes(300), randomBytes(400)];
        phone.addFile('a.png', a);
        addNote(phone, '<img src="a.png">');
        await phone.link();
        await web.link();
        await syncAllUntilQuiet([phone, web]);
        await runMediaBackup({ dir: join(root, 'backup'), mediaDir: join(root, 'media'), exists: () => true }, { error: () => undefined });
        web.addFile('b.png', b);
        addNote(web, '<img src="b.png">');
        await syncAllUntilQuiet([phone, web]);
        world.restart(() => {
            rmSync(join(root, 'media'), { recursive: true });
            cpSync(join(root, 'backup', 'media'), join(root, 'media'), { recursive: true });
        });
        expect(Object.keys(world.names())).toEqual(['a.png']);
        await syncAllUntilQuiet([phone, web]);
        expect(world.names()).toEqual({ 'a.png': shaOf(a), 'b.png': shaOf(b) });
    });

    it('sends a file again that the server’s disk damaged', async () => {
        const picture = randomBytes(2_000);
        phone.addFile('a.png', picture);
        addNote(phone, '<img src="a.png">');
        await phone.link();
        await phone.syncAll();
        truncateSync(world.folders.get(world.userId).path(shaOf(picture)), 5);
        await web.link();
        expect(await web.syncAll()).toMatchObject({ downloads: 0, waiting: 1 });
        await syncAllUntilQuiet([phone, web]);
        same(web, 'a.png', picture);
    });

    it('says a file is on its way while its device has not sent it yet', async () => {
        phone.addFile('a.png', randomBytes(100));
        addNote(phone, '<img src="a.png">');
        await phone.link();
        await phone.syncMedia({ transfer: false });
        await phone.sync();
        await web.link();
        expect(await web.syncAll()).toMatchObject({ waiting: 1, downloads: 0 });
    });
});

it('note type rename keeps the learner’s template intact', async () => {
    const [phoneLogo, webLogo] = [randomBytes(20), randomBytes(30)];
    for (const [client, logo, id] of [[phone, phoneLogo, 77_101], [web, webLogo, 77_102]] as const) {
        client.addFile('_logo.png', logo);
        client.run(() => saveNoteType({ ...BASIC, id, name: `Tür ${id}`, css: '.x { background: url("_logo.png") }' }));
    }
    await phone.link();
    await web.link();
    await syncAllUntilQuiet([phone, web]);
    const renamed = renamedMedia('_logo.png', shaOf(webLogo));
    for (const client of [phone, web]) {
        expect(client.run(() => getNoteType(77_101)!.css)).toContain('"_logo.png"');
        expect(client.run(() => getNoteType(77_102)!.css)).toContain(`"${renamed}"`);
        same(client, renamed, webLogo);
    }
});
