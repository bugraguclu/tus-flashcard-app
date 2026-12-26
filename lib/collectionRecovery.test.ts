import Module from 'node:module';
import initSqlJs from 'sql.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * The recovery of a damaged web collection, on real SQLite and a small IndexedDB: transactions
 * that commit as a whole or not at all, which is what keeping the damaged file relies on.
 */
function fakeIndexedDb(records: Map<string, Uint8Array>) {
    const state = { failWritesTo: null as RegExp | null };
    const transaction = () => {
        const tx: Record<string, any> = { error: null };
        const staged = new Map(records);
        let open = 0;
        let failed = false;
        const request = (run: () => unknown) => {
            const req: Record<string, any> = {};
            open += 1;
            setTimeout(() => {
                try { req.result = run(); } catch (error) { tx.error = error; failed = true; }
                if (!failed) req.onsuccess?.();
                open -= 1;
                if (failed) { if (open === 0) tx.onabort?.(); return; }
                if (open === 0) {
                    records.clear();
                    for (const [key, value] of staged) records.set(key, value);
                    tx.oncomplete?.();
                }
            });
            return req;
        };
        tx.objectStore = () => ({
            get: (key: string) => request(() => staged.get(key)),
            getAllKeys: () => request(() => [...staged.keys()]),
            delete: (key: string) => request(() => { staged.delete(key); }),
            put: (value: Uint8Array, key: string) => request(() => {
                if (state.failWritesTo?.test(key)) throw Object.assign(new Error('The quota has been exceeded.'), { name: 'QuotaExceededError' });
                staged.set(key, value.slice());
            }),
        });
        return tx;
    };
    const database = { objectStoreNames: { contains: () => true }, createObjectStore: () => undefined, close: () => undefined, transaction };
    const indexedDB = {
        open: () => {
            const req: Record<string, any> = {};
            setTimeout(() => { req.result = database; req.onsuccess?.(); });
            return req;
        },
    };
    return { indexedDB, state };
}

const GARBAGE = new TextEncoder().encode('bu bir veritabanı değil '.repeat(200));

const loader = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown };
const nodeLoad = loader._load;

async function openPage(stored: Uint8Array | null, options: { writer?: boolean } = {}) {
    vi.unstubAllGlobals();
    const records = new Map<string, Uint8Array>();
    if (stored) records.set('collection', stored);
    const idb = fakeIndexedDb(records);
    vi.resetModules();
    vi.stubGlobal('indexedDB', idb.indexedDB);
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    vi.stubGlobal('document', { addEventListener: () => undefined, visibilityState: 'visible' });
    vi.stubGlobal('navigator', options.writer === false
        ? { locks: { request: (_name: string, second: unknown, third?: (lock: unknown) => unknown) => (typeof second === 'function' ? new Promise(() => undefined) : Promise.resolve(third!(null))) } }
        : {});
    vi.doMock('react-native', () => ({ Platform: { OS: 'web' } }));
    const webDb = await import('./webDb');
    // Node has no page: sql.js takes its file from node_modules, the listeners go nowhere.
    await webDb.loadSqlJs();
    vi.stubGlobal('window', { addEventListener: () => undefined, location: { reload: () => undefined }, localStorage });
    // `lib/db.ts` requires the web database when it needs it, which Node cannot resolve to a .ts file.
    loader._load = (request, ...rest) => (request === './webDb' ? webDb : nodeLoad(request, ...rest));
    return { records, idb, webDb, db: await import('./db') };
}

/** A collection with one marked row, as the browser stores it. */
async function collectionBytes(mark: string): Promise<Uint8Array> {
    const SQL = await initSqlJs();
    const db = new SQL.Database();
    db.run('CREATE TABLE marks (mark TEXT)');
    db.run('INSERT INTO marks VALUES (?)', [mark]);
    for (let index = 0; index < 400; index++) db.run('INSERT INTO marks VALUES (?)', ['dolgu '.repeat(60)]);
    return db.export();
}

async function storedMark(records: Map<string, Uint8Array>): Promise<unknown> {
    const SQL = await initSqlJs();
    return new SQL.Database(records.get('collection')).exec('SELECT mark FROM marks LIMIT 1')[0].values[0][0];
}

const fillWith = (mark: string) => async (db: { execSync(sql: string): void }) => {
    db.execSync(`CREATE TABLE marks (mark TEXT); INSERT INTO marks VALUES ('${mark}');`);
};
const damagedCopies = (records: Map<string, Uint8Array>) => [...records.keys()].filter((key) => key.startsWith('damaged-'));

afterEach(() => { loader._load = nodeLoad; vi.unstubAllGlobals(); vi.doUnmock('react-native'); vi.useRealTimers(); });

describe('a damaged web collection', () => {
    it('is told apart from one that opens, on start-up', async () => {
        const healthy = await collectionBytes('sağlam');
        await expect((await openPage(healthy)).webDb.initWebDatabase()).resolves.toBeTruthy();

        for (const bytes of [GARBAGE, healthy.slice(0, Math.floor(healthy.length / 2))]) {
            const page = await openPage(bytes);
            const error = await page.webDb.initWebDatabase().catch((reason) => reason);
            expect(error).toMatchObject({ name: 'WebStorageDamagedError' });
            expect(page.db.isDamagedDatabaseError(error)).toBe(true);
            expect(page.records.get('collection')).toEqual(bytes);
        }
    });

    it('is not confused with a newer collection or a failed read', async () => {
        const { db } = await openPage(null);
        expect(db.isDamagedDatabaseError(new Error('SQL getAllSync failed: database disk image is malformed\nSQL: SELECT 1'))).toBe(true);
        expect(db.isDamagedDatabaseError(new Error('Collection schema v99 is newer than this build supports (v10).'))).toBe(false);
        expect(db.isDamagedDatabaseError(new Error('no such table: notes'))).toBe(false);
        expect(db.isDamagedDatabaseError(Object.assign(new Error('x'), { name: 'WebStorageReadError' }))).toBe(false);
    });

    it('is replaced by what the restore wrote, and kept beside it', async () => {
        const { webDb, records } = await openPage(GARBAGE);
        await webDb.initWebDatabase().catch(() => undefined);
        await webDb.replaceDamagedWebDatabase(fillWith('yedek'));
        expect(await storedMark(records)).toBe('yedek');
        expect(damagedCopies(records)).toHaveLength(1);
        expect(records.get(damagedCopies(records)[0])).toEqual(GARBAGE);
    });

    it('stays as it was when the restore fails part way', async () => {
        const { webDb, records } = await openPage(GARBAGE);
        await expect(webDb.replaceDamagedWebDatabase(async (db) => {
            await fillWith('yarım')(db);
            // Longer than the save debounce: nothing half written may be saved meanwhile.
            await new Promise((resolve) => setTimeout(resolve, 400));
            throw new Error('yedek reddedildi');
        })).rejects.toThrow('yedek reddedildi');
        await new Promise((resolve) => setTimeout(resolve, 400));
        expect(records.get('collection')).toEqual(GARBAGE);
    });

    it('stays as it was when the browser has no room for the copy or for the restored collection', async () => {
        for (const full of [/^damaged-/, /^collection$/]) {
            const { webDb, records, idb } = await openPage(GARBAGE);
            idb.state.failWritesTo = full;
            await expect(webDb.replaceDamagedWebDatabase(fillWith('yedek'))).rejects.toMatchObject({ name: 'QuotaExceededError' });
            expect(records.get('collection')).toEqual(GARBAGE);
        }
    });

    it('is never replaced from a tab that cannot save', async () => {
        const { webDb, records } = await openPage(GARBAGE, { writer: false });
        const fill = vi.fn();
        await expect(webDb.replaceDamagedWebDatabase(fill)).rejects.toThrow('read-only tab');
        expect(fill).not.toHaveBeenCalled();
        expect([...records.keys()]).toEqual(['collection']);
    });

    it('keeps only the two newest damaged copies', async () => {
        const { webDb, records } = await openPage(GARBAGE);
        records.set('damaged-1', GARBAGE);
        records.set('damaged-2', GARBAGE);
        await webDb.replaceDamagedWebDatabase(fillWith('yedek'));
        expect(damagedCopies(records)).toHaveLength(2);
        expect(damagedCopies(records)).not.toContain('damaged-1');
    });

    it('gives back the backup as it was, and the next start changes none of it', async () => {
        const before = await openPage(null);
        await before.db.initWebDb();
        before.db.initDB();
        const old = { init: await import('./ankiInit'), decks: await import('./deckManager'), notes: await import('./noteManager'), storage: await import('./storage') };
        old.init.initAnkiData();
        old.decks.saveDeckConfig({ ...old.decks.getDeckConfig(1)!, name: 'Kendi ayarım', newPerDay: 37 });
        old.notes.saveNoteType({ ...old.notes.getNoteType(1)!, css: '.card { color: navy; }' });
        old.decks.createDeck('Yedekteki deste');
        const contents = await old.storage.exportAllData();

        const { db, records } = await openPage(GARBAGE);
        await db.initWebDb().catch(() => undefined);
        const { restoreOverDamagedCollection } = await import('./collectionRecovery');
        await restoreOverDamagedCollection({ kind: 'backup', contents });

        const next = await openPage(records.get('collection')!);
        await next.db.initWebDb();
        next.db.initDB();
        const { initAnkiData, ensureBuiltinNoteTypesSeeded } = await import('./ankiInit');
        const { seedStarterDemoDecksIfFresh } = await import('./starterDemoDecks');
        expect(initAnkiData().initialized).toBe(false);
        ensureBuiltinNoteTypesSeeded();
        expect(seedStarterDemoDecksIfFresh().seeded).toBe(false);
        const decks = await import('./deckManager');
        expect(decks.getDeckConfig(1)).toMatchObject({ name: 'Kendi ayarım', newPerDay: 37 });
        expect((await import('./noteManager')).getNoteType(1)!.css).toBe('.card { color: navy; }');
        expect(decks.getAllDecks().map((deck) => deck.name)).toContain('Yedekteki deste');
        expect((await import('./deckListFirstRun')).isWelcomeDismissed()).toBe(true);
        expect((await import('./accountLocalState')).isFirstLaunchSinceInstall()).toBe(false);
    });
});
