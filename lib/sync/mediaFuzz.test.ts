// Randomized media sync (docs/HESAP_SENKRON.md §17): three devices add, replace and remove
// pictures under a handful of names, so names collide all the time, while requests and replies are
// lost, devices go offline and the server restarts and forgets released files. Once everyone
// has synced, every note must show, on every device, the picture its author put in it.
// MEDIA_FUZZ_RUNS=500 runs more; a failing seed is printed and replayed with MEDIA_FUZZ_SEED.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import initSqlJs from 'sql.js';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const holder = vi.hoisted(() => ({ db: null as any }));
vi.mock('../db', () => ({
    getDB: () => holder.db,
    flushDatabaseWrites: async () => {},
    readOnlyTabMessage: () => null,
    dbIndexAllCards() {},
    dbUpsertFtsCard() {},
    isPrimaryTab: () => true,
}));

import { extractMediaFilenames } from '../mediaAttachment';
import { BUILTIN_NOTE_TYPES, DEFAULT_DECK_CONFIG, DEFAULT_DECKS, checksumField } from '../models';
import { createNote, deleteNotes, getNote, saveNote } from '../noteStore';
import { saveDeck } from '../deckStore';
import { saveDeckConfig } from '../deckPresets';
import { saveNoteType } from '../noteTypeStore';
import { RELEASE_GRACE_MS } from '../../server/account/media.ts';
import { MediaClient, MediaWorld, shaOf, syncAllUntilQuiet } from '../../test/mediaHarness';
import { captureAll } from './syncCapture';

const RUNS = Number(process.env.MEDIA_FUZZ_RUNS ?? 40);
const STEPS = Number(process.env.MEDIA_FUZZ_STEPS ?? 60);
const FIXED_SEED = process.env.MEDIA_FUZZ_SEED ? Number(process.env.MEDIA_FUZZ_SEED) : null;
const BASIC = BUILTIN_NOTE_TYPES.find((type) => type.id === 1)!;
const FIRST_SEED = Number(process.env.MEDIA_FUZZ_FIRST ?? 500);
const NAMES = ['image.png', 'kalp.jpg', 'ses.mp3'];

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });

const cleanups: Array<() => void> = [];
afterEach(() => { for (const cleanup of cleanups.splice(0).reverse()) cleanup(); });

function mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

async function runOnce(seed: number): Promise<{ collisions: number }> {
    const random = mulberry32(seed);
    const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
    const root = mkdtempSync(join(tmpdir(), 'tus-media-fuzz-'));
    cleanups.push(() => rmSync(root, { recursive: true, force: true }));
    const world = new MediaWorld(join(root, 'media'));
    cleanups.push(() => world.folders.closeAll());
    // The server's day passes quickly, so files are really let go of while others still use them.
    let serverShift = 0;
    world.serverNow = () => Date.now() + serverShift;
    const faults = { dropRequest: 0.08, dropReply: 0.08, random };

    /** What each marker in a text was made with: `[k]` stands next to the picture with this hash. */
    const made = new Map<number, string>();
    let marker = 0;

    const device = async (name: string): Promise<MediaClient> => {
        const client = new MediaClient(SQL, world, holder, name);
        cleanups.push(() => client.close());
        client.run(() => {
            saveDeckConfig({ ...DEFAULT_DECK_CONFIG });
            for (const deck of DEFAULT_DECKS) saveDeck({ ...deck });
            for (const noteType of BUILTIN_NOTE_TYPES) saveNoteType(noteType);
        });
        await client.link();
        client.faults = faults;
        // Notes arrive in small steps, so a media round really runs in the middle of a page.
        client.objectsPerStep = pick([1, 3, undefined]);
        return client;
    };
    const devices = [await device('phone'), await device('browser'), await device('laptop')];

    /**
     * A new picture, stored the way the app does: an import keeps the names the package has, with a
     * number when the name is taken here by other bytes; the editor makes up a name of its own.
     */
    const attach = (client: MediaClient, from: 'import' | 'editor'): string => {
        const bytes = Uint8Array.from({ length: 20 + Math.floor(random() * 200) }, () => Math.floor(random() * 256));
        let name = from === 'editor' ? `${client.name}${marker}_resim.png` : pick(NAMES);
        for (let count = 1; client.stored.has(name); count += 1) name = name.replace(/(_\d+)?(\.\w+)$/, `_${count}$2`);
        client.addFile(name, bytes);
        marker += 1;
        made.set(marker, shaOf(bytes));
        return `[${marker}] <img src="${name}">`;
    };
    const noteIds = (client: MediaClient) => client.db.getAllSync<{ id: number }>('SELECT id FROM notes').map((row) => Number(row.id));
    const write = (id: number, fields: string[]) => saveNote({
        ...getNote(id)!, fields, sfld: fields[0], csum: checksumField(fields[0]), mod: Math.floor(Date.now() / 1000), usn: -1,
    });

    for (let step = 0; step < STEPS; step += 1) {
        const client = pick(devices);
        const roll = random();
        const notes = noteIds(client);
        if (roll < 0.2) {
            client.run(() => createNote(BASIC, [`${step} ${attach(client, 'import')}`, 'cevap'], 1));
        } else if (roll < 0.3 && notes.length > 0) {
            // Another picture in a note, whoever made it.
            client.run(() => {
                const id = pick(notes);
                const [front, back] = getNote(id)!.fields;
                write(id, random() < 0.5 ? [front, `${back} ${attach(client, 'editor')}`] : [`${front} ${attach(client, 'editor')}`, back]);
            });
        } else if (roll < 0.38 && notes.length > 0) {
            // Text around somebody's picture.
            client.run(() => {
                const id = pick(notes);
                const [front, back] = getNote(id)!.fields;
                write(id, [`${front}·`, back]);
            });
        } else if (roll < 0.44 && notes.length > 0) {
            client.run(() => {
                const id = pick(notes);
                write(id, [`${step} resimsiz`, 'cevap']);
            });
        } else if (roll < 0.48 && notes.length > 0) {
            client.run(() => deleteNotes([pick(notes)]));
        } else if (roll < 0.55) {
            client.online = !client.online;
        } else if (roll < 0.57) {
            serverShift += RELEASE_GRACE_MS + 1;
        } else if (roll < 0.58) {
            world.restart();
        } else if (roll < 0.72) {
            await client.run(() => captureAll(client.env));
            await client.syncMedia({ transfer: false });
            await client.sync();
        } else if (roll < 0.76) {
            await client.sync();
        } else if (roll < 0.82) {
            // As in the app: the file round of a moment ago is still going when notes sync again.
            await Promise.all([client.syncMedia({ release: () => false }), client.sync()]);
        } else {
            await client.syncAll();
        }
    }

    for (const client of devices) {
        client.online = true;
        client.faults = null;
    }
    await syncAllUntilQuiet(devices, 15);

    let collisions = 0;
    const texts = devices.map((client) => client.run(() => noteIds(client).sort((a, b) => a - b).map((id) => ({ id, fields: getNote(id)!.fields }))));
    for (const [index, client] of devices.entries()) {
        expect(texts[index], `seed ${seed}: ${client.name}'s notes`).toEqual(texts[0]);
        for (const { id, fields } of texts[index]) {
            for (const field of fields) {
                for (const [reference, key] of field.matchAll(/\[(\d+)\] <img src="[^"]+">/g)) {
                    const [name] = extractMediaFilenames([reference]);
                    if (/-[0-9a-f]{8}\./.test(name)) collisions += 1;
                    const bytes = client.stored.get(name);
                    expect(bytes, `seed ${seed}: ${client.name} lacks ${name} of note ${id}`).toBeDefined();
                    expect(shaOf(bytes!), `seed ${seed}: ${client.name} shows another picture as [${key}] in note ${id} (${name})`).toBe(made.get(Number(key)));
                }
            }
        }
    }
    const used = new Set(texts[0].flatMap(({ fields }) => [...extractMediaFilenames(fields)]));
    // Everything used is on the server, whole; what nobody uses may wait for its hour to pass.
    const onServer = world.names();
    for (const name of used) expect(onServer[name], `seed ${seed}: ${name} on the server`).toMatch(/^[0-9a-f]{64}$/);
    serverShift += RELEASE_GRACE_MS + 1;
    await syncAllUntilQuiet(devices, 15);
    expect(Object.keys(world.names()).sort(), `seed ${seed}: unused names`).toEqual([...used].sort());
    return { collisions };
}

describe('randomized media sync between three devices', () => {
    it(`shows every note with its own pictures (${FIXED_SEED ?? RUNS} runs)`, async () => {
        const seeds = FIXED_SEED !== null ? [FIXED_SEED] : Array.from({ length: RUNS }, (_, index) => FIRST_SEED + index * 6_101);
        let collisions = 0;
        for (const seed of seeds) {
            collisions += (await runOnce(seed)).collisions;
            for (const cleanup of cleanups.splice(0).reverse()) cleanup();
        }
        // The runs are worth something only if names really collided.
        if (FIXED_SEED === null) expect(collisions).toBeGreaterThan(RUNS);
    }, 600_000);
});
