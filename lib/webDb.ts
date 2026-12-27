/**
 * Web database driver.
 *
 * The browser has no native SQLite, so this module runs sql.js (SQLite compiled
 * to WebAssembly) in memory and exposes the same synchronous surface that
 * expo-sqlite provides on native (`WebSQLiteDatabase`), keeping the rest of the
 * app platform-agnostic.
 *
 * The in-memory database is snapshotted to IndexedDB after each write (debounced)
 * and again on page hide. IndexedDB stores the snapshot as raw bytes, so there is
 * no base64 inflation and no ~5 MB localStorage cap.
 *
 * Note: sql.js keeps the whole database in RAM, so each save re-serializes it in
 * full. To stop two tabs from clobbering each other's snapshot, a Web Locks
 * election makes only one tab the writer; other tabs never persist and reload to
 * take over when the writer closes. An OPFS-backed build would remove the whole
 * snapshot model; see the audit notes.
 */

import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';
import { stashTakeoverDraft } from './webTakeoverDraft';
import { installCaptureIfEnabled } from './sync/syncDb';

// Persistence — IndexedDB snapshot store

// A short debounce keeps the IndexedDB snapshot close to current; the flush on
// pagehide/visibilitychange covers the rest. Async IDB writes still can't fully
// complete on a hard tab-kill — OPFS-backed SQLite would close that gap entirely.
const SAVE_DEBOUNCE_MS = 250;

const IDB_NAME = 'tus_flashcard';
const IDB_STORE = 'sqlite';
const IDB_KEY = 'collection';

// Pre-IndexedDB snapshot location; read once to migrate existing users, then cleared.
const LEGACY_STORAGE_KEY = 'tus_flashcard_sqljs_db';

let _sqlDb: SqlJsDatabase | null = null;
let _initPromise: Promise<WebSQLiteDatabase> | null = null;
let _saveTimer: ReturnType<typeof setTimeout> | null = null;
let _saveInFlight: Promise<void> | null = null;
let _saveDirty = false;

// Writer election: only the elected tab persists, so tabs can't clobber each
// other's snapshot. Default true so a lone tab — or a browser without the Web
// Locks API — always persists.
let _isPrimary = true;
// Set once a read-only tab has been handed the writer lock and is reloading to use it.
let _writerTakeoverReload = false;

const WRITER_LOCK = 'tus-flashcard-writer';

/** `Error.name` of the failure thrown when a saved collection exists but cannot be read back. */
export const STORAGE_READ_ERROR_NAME = 'WebStorageReadError';

/** `Error.name` of the failure thrown when the saved collection was read but is not a usable database. */
export const STORAGE_DAMAGED_ERROR_NAME = 'WebStorageDamagedError';

/** Where a damaged collection is kept once a backup has taken its place (`damaged-<epoch ms>`). */
const DAMAGED_KEY_PREFIX = 'damaged-';
/** How many damaged collections are kept; each can be as large as the collection itself. */
const KEEP_DAMAGED_COPIES = 2;

// True while a backup is being written into a new database (replaceDamagedWebDatabase): nothing is
// saved then, so a page closed half way leaves the stored collection as it was.
let _savesHeld = false;

/** Open the IndexedDB database, lazily creating the snapshot object store. */
function openIdb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

/** Read the persisted snapshot, or null if nothing is stored yet. */
function idbLoad(): Promise<Uint8Array | null> {
    return openIdb().then(
        (db) =>
            new Promise<Uint8Array | null>((resolve, reject) => {
                const req = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(IDB_KEY);
                req.onsuccess = () => {
                    const val = req.result as ArrayBuffer | Uint8Array | undefined;
                    db.close();
                    if (!val) return resolve(null);
                    resolve(val instanceof Uint8Array ? val : new Uint8Array(val));
                };
                req.onerror = () => {
                    db.close();
                    reject(req.error);
                };
            }),
    );
}

// The writer tab keeps one connection open for its lifetime, so the save on page hide can start its
// write in the same task as the event, not after an asynchronous open a closing page never reaches.
let _idbConnection: IDBDatabase | null = null;

function keepConnection(db: IDBDatabase): void {
    _idbConnection = db;
    // Another page upgrading the schema, or the browser clearing site data, closes it under us.
    db.onversionchange = () => {
        db.close();
        if (_idbConnection === db) _idbConnection = null;
    };
    db.onclose = () => {
        if (_idbConnection === db) _idbConnection = null;
    };
}

/** Start writing `bytes` over the snapshot now; the promise settles when the write commits. */
function writeSnapshot(db: IDBDatabase, bytes: Uint8Array, closeAfter: boolean): Promise<void> {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(bytes, IDB_KEY);
    return new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => {
            if (closeAfter) db.close();
            resolve();
        };
        tx.onerror = () => {
            if (closeAfter) db.close();
            reject(tx.error);
        };
        tx.onabort = () => {
            if (closeAfter) db.close();
            reject(tx.error);
        };
    });
}

/** Overwrite the persisted snapshot with the given bytes. */
function idbSave(bytes: Uint8Array): Promise<void> {
    if (_idbConnection) {
        try {
            return writeSnapshot(_idbConnection, bytes, false);
        } catch {
            // The connection was closing; a fresh one below takes the write.
            _idbConnection = null;
        }
    }
    return openIdb().then((db) => writeSnapshot(db, bytes, true));
}

/**
 * sql.js's export() closes and reopens the database, which drops everything TEMP on the
 * connection: the sync's capture triggers among them (lib/sync/syncDb.ts). They go back on at
 * once, in the same task, so no write can slip past them. The handle used here does not schedule
 * another save.
 */
function exportSnapshot(db: SqlJsDatabase): Uint8Array {
    const bytes = db.export();
    installCaptureIfEnabled({
        execSync: (sql: string) => { db.run(sql); },
        runSync: (sql: string, ...params: any[]) => { db.run(sql, bindParams(params)); },
        getAllSync: <T = any>(sql: string, ...params: any[]) => execToObjects<T>(db, sql, params),
        getFirstSync: <T = any>(sql: string, ...params: any[]) => execToObjects<T>(db, sql, params)[0] ?? null,
    });
    return bytes;
}

/**
 * Export the in-memory database and write it to IndexedDB, coalescing overlapping
 * saves so a burst of writes queues at most one extra save and the newest state wins.
 */
function persistToIdb(): Promise<void> {
    if (!_sqlDb || !_isPrimary || _savesHeld) return Promise.resolve();
    if (_saveInFlight) {
        _saveDirty = true;
        return _saveInFlight;
    }
    _saveInFlight = (async () => {
        try {
            do {
                _saveDirty = false;
                await idbSave(exportSnapshot(_sqlDb!));
            } while (_saveDirty);
            setSaveFailing(false);
        } finally {
            _saveInFlight = null;
        }
    })();
    return _saveInFlight;
}

// A save nobody waits for can fail as well: the disk or the site's quota is full, or the browser
// closed its storage. The app then works on in memory and the next reload loses it all, so the
// failure is kept as a state the screen shows, and the save is tried again until it succeeds.
const SAVE_RETRY_FIRST_MS = 5_000;
const SAVE_RETRY_LONGEST_MS = 60_000;
let _saveFailing = false;
let _saveRetryDelay = SAVE_RETRY_FIRST_MS;
let _saveRetryTimer: ReturnType<typeof setTimeout> | null = null;
const _saveStateListeners = new Set<() => void>();

function setSaveFailing(failing: boolean): void {
    if (_saveRetryTimer) {
        clearTimeout(_saveRetryTimer);
        _saveRetryTimer = null;
    }
    if (failing) {
        _saveRetryTimer = setTimeout(persistInBackground, _saveRetryDelay);
        _saveRetryDelay = Math.min(SAVE_RETRY_LONGEST_MS, _saveRetryDelay * 2);
    } else {
        _saveRetryDelay = SAVE_RETRY_FIRST_MS;
    }
    if (_saveFailing === failing) return;
    _saveFailing = failing;
    for (const listener of [..._saveStateListeners]) listener();
}

/** True while the newest changes are only in this page's memory because saving them failed. */
export function isWebSaveFailing(): boolean {
    return _saveFailing;
}

/** Calls `listener` whenever `isWebSaveFailing` changes; returns the unsubscribe. */
export function subscribeToWebSaveState(listener: () => void): () => void {
    _saveStateListeners.add(listener);
    return () => { _saveStateListeners.delete(listener); };
}

function persistInBackground(): void {
    void persistToIdb().catch((error) => {
        console.warn('[WebDB] Failed to persist database to IndexedDB:', error);
        setSaveFailing(true);
    });
}

/** Explicit Save actions acknowledge success only after the durable snapshot commits. */
export async function flushWebDatabase(): Promise<void> {
    if (!_sqlDb) throw new Error('Web database not initialized.');
    if (!_isPrimary) throw new Error('Cannot save in a read-only tab.');
    if (_saveTimer) {
        clearTimeout(_saveTimer);
        _saveTimer = null;
    }
    await persistToIdb();
}

/** Debounce a snapshot save after a write. */
function schedulePersist(): void {
    if (_saveTimer) clearTimeout(_saveTimer);
    _saveTimer = setTimeout(persistInBackground, SAVE_DEBOUNCE_MS);
}

/** Cancel the debounce and flush immediately (best-effort on page hide / unload). */
function flushPersist(): void {
    if (_saveTimer) {
        clearTimeout(_saveTimer);
        _saveTimer = null;
    }
    if (!_sqlDb || !_isPrimary || _savesHeld) return;
    // The page can be discarded right after this event, so the write starts now on the open
    // connection, even while an earlier save is still committing: IndexedDB commits the two in
    // the order they started, and this one carries the newest state.
    if (_idbConnection) {
        try {
            void writeSnapshot(_idbConnection, exportSnapshot(_sqlDb), false)
                .catch((e) => {
                    console.warn('[WebDB] Failed to persist database to IndexedDB:', e);
                    setSaveFailing(true);
                });
            // A pending explicit flush must still wait for a snapshot containing the latest
            // edits. The independent pagehide write must not clear its queued-save barrier.
            _saveDirty = Boolean(_saveInFlight);
            return;
        } catch {
            _idbConnection = null;
        }
    }
    persistInBackground();
}

let _writerElection: Promise<void> | null = null;

/** Run the writer election once per page, whichever comes first: opening or replacing the collection. */
function ensureWriterElected(): Promise<void> {
    _writerElection ??= electWriter();
    return _writerElection;
}

/**
 * Elect a single writer across tabs via the Web Locks API. The first tab holds
 * the lock and persists; later tabs stay read-only (they never persist, so they
 * can't overwrite the writer's snapshot) and reload to take over if the writer
 * tab closes. No-ops where Web Locks is unavailable — the tab stays the writer.
 * Resolves once this tab's initial role is known.
 */
function electWriter(): Promise<void> {
    const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
    if (!locks) return Promise.resolve();

    const settled = new Promise<void>((resolve) => {
        locks.request(WRITER_LOCK, { ifAvailable: true }, (lock) => {
            _isPrimary = !!lock;
            resolve();
            if (lock) return new Promise<void>(() => {}); // hold for this tab's lifetime
        }).catch((error: unknown) => {
            // A browser can refuse the lock outright (site data blocked, an opaque origin). The
            // app still has to start, so this tab stays the writer, as it does without Web Locks.
            console.warn('[WebDB] Writer lock unavailable:', error);
            resolve();
        });
    });

    // Blocks until the current writer releases the lock (its tab closed), then
    // reloads so this tab re-initialises from the latest snapshot as the writer.
    // Nothing edited in a read-only tab can be saved, so its unsaved-changes prompt
    // stands down for this reload: cancelling it would leave this tab holding the
    // lock without saving, and every other tab waiting behind it.
    locks.request(WRITER_LOCK, () => {
        if (!_isPrimary) {
            _writerTakeoverReload = true;
            // An unsaved note in this tab's editor comes back after the reload (lib/webTakeoverDraft.ts).
            stashTakeoverDraft();
            window.location.reload();
        }
        return new Promise<void>(() => {});
    }).catch(() => undefined);

    return settled;
}

/** Decode the pre-IndexedDB base64 localStorage snapshot, if one exists. */
function decodeLegacySnapshot(): Uint8Array | null {
    try {
        const base64 = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (!base64) return null;

        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return bytes;
    } catch (e) {
        console.warn('[WebDB] Failed to read legacy localStorage snapshot:', e);
        return null;
    }
}

/**
 * Load the snapshot: IndexedDB first, else migrate the legacy localStorage copy once. A failed
 * read is thrown rather than taken for an empty store: starting on a new empty database here would
 * save it over the learner's collection a moment later.
 */
async function loadPersisted(): Promise<Uint8Array | null> {
    let fromIdb: Uint8Array | null;
    try {
        fromIdb = await idbLoad();
    } catch (e) {
        console.warn('[WebDB] Failed to load database from IndexedDB:', e);
        const error = new Error('The saved collection could not be read from IndexedDB.', { cause: e });
        error.name = STORAGE_READ_ERROR_NAME;
        throw error;
    }
    if (fromIdb && fromIdb.length > 0) return fromIdb;

    const legacy = decodeLegacySnapshot();
    if (legacy) {
        try {
            await idbSave(legacy);
            localStorage.removeItem(LEGACY_STORAGE_KEY);
        } catch (e) {
            console.warn('[WebDB] Failed to migrate legacy snapshot to IndexedDB:', e);
        }
        return legacy;
    }
    return null;
}

// Synchronous SQL wrapper — mirrors expo-sqlite's API

export interface WebSQLiteDatabase {
    execSync(sql: string): void;
    runSync(sql: string, ...params: any[]): { changes: number; lastInsertRowId: number };
    getAllSync<T = any>(sql: string, ...params: any[]): T[];
    getFirstSync<T = any>(sql: string, ...params: any[]): T | null;
}

/** sql.js binds `?` placeholders from an array; pass undefined when there are none. */
function bindParams(params: any[]): any[] | undefined {
    return params.length > 0 ? params : undefined;
}

/** Run a query and shape sql.js's column/row result into an array of objects. */
function execToObjects<T = any>(db: SqlJsDatabase, sql: string, params: any[]): T[] {
    const results = db.exec(sql, bindParams(params));
    if (results.length === 0) return [];

    const { columns, values } = results[0];
    return values.map((row: any[]) => {
        const obj: Record<string, any> = {};
        columns.forEach((col: string, i: number) => {
            obj[col] = row[i];
        });
        return obj as T;
    });
}

/** Wrap a sql.js database as the app's synchronous handle; writes trigger a debounced save. */
function createWrapper(db: SqlJsDatabase): WebSQLiteDatabase {
    function getAllSync<T = any>(sql: string, ...params: any[]): T[] {
        try {
            return execToObjects<T>(db, sql, params);
        } catch (e) {
            const msg = e instanceof Error ? e.message : String(e);
            throw new Error(`SQL getAllSync failed: ${msg}\nSQL: ${sql.slice(0, 200)}`);
        }
    }

    return {
        execSync(sql: string): void {
            try {
                db.run(sql);
                schedulePersist();
            } catch (e) {
                const msg = e instanceof Error ? e.message : String(e);
                throw new Error(`SQL exec failed: ${msg}\nSQL: ${sql.slice(0, 200)}`);
            }
        },

        runSync(sql: string, ...params: any[]): { changes: number; lastInsertRowId: number } {
            try {
                db.run(sql, bindParams(params));
                schedulePersist();

                // sql.js's run() doesn't report affected rows; ask SQLite directly. A SELECT
                // does not reset changes()/last_insert_rowid(), so this stays accurate.
                const changesRow = db.exec('SELECT changes() as c, last_insert_rowid() as r');
                const changes = changesRow.length > 0 ? (changesRow[0].values[0][0] as number) : 0;
                const lastInsertRowId = changesRow.length > 0 ? (changesRow[0].values[0][1] as number) : 0;

                return { changes, lastInsertRowId };
            } catch (e) {
                const msg = e instanceof Error ? e.message : String(e);
                throw new Error(`SQL run failed: ${msg}\nSQL: ${sql.slice(0, 200)}`);
            }
        },

        getAllSync,

        getFirstSync<T = any>(sql: string, ...params: any[]): T | null {
            const results = getAllSync<T>(sql, ...params);
            return results.length > 0 ? results[0] : null;
        },
    };
}

// Module loading & public API

let _sqlModule: ReturnType<typeof initSqlJs> | null = null;

/** Boot sql.js from the integrity-pinned app bundle, never from a runtime CDN. */
export function loadSqlJs() {
    if (!_sqlModule) {
        // Metro turns the static require into a same-origin, content-hashed asset URL. Node-based
        // package tests use the installed local file directly; neither path contacts a CDN.
        const wasmUri = typeof window === 'undefined'
            ? 'node_modules/sql.js/dist/sql-wasm.wasm'
            : (() => {
                const bundled = require('sql.js/dist/sql-wasm.wasm') as string | { default?: string };
                const uri = typeof bundled === 'string' ? bundled : bundled.default;
                if (!uri) throw new Error('Bundled sql.js WASM asset could not be resolved.');
                return uri;
            })();
        _sqlModule = initSqlJs({ locateFile: () => wasmUri });
    }
    return _sqlModule;
}

/**
 * Ask the browser to keep our storage durable so IndexedDB isn't evicted under storage pressure.
 * Best-effort: unsupported browsers or a denied request are ignored and the app keeps working with
 * default (evictable) storage.
 */
async function requestPersistentStorage(): Promise<void> {
    try {
        const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
        if (!storage?.persist || !storage.persisted) return;
        if (await storage.persisted()) return; // already granted
        await storage.persist();
    } catch (e) {
        console.warn('[WebDB] Persistent storage request failed:', e);
    }
}

/**
 * Open the saved bytes, or say that they are damaged. sql.js takes any bytes and fails only at the
 * first query, which would come from whichever screen happened to ask first; so the first query is
 * made here, which also finds a file cut short. Damage deeper in the file still
 * surfaces later, as SQLite's "malformed" (`isDamagedDatabaseError` in lib/db.ts).
 */
function openSavedCollection(SQL: Awaited<ReturnType<typeof initSqlJs>>, bytes: Uint8Array): SqlJsDatabase {
    const db = new SQL.Database(bytes);
    try {
        db.exec('SELECT COUNT(*) FROM sqlite_master');
        return db;
    } catch (cause) {
        db.close();
        const error = new Error('The saved collection is damaged.', { cause });
        error.name = STORAGE_DAMAGED_ERROR_NAME;
        throw error;
    }
}

/** Copy the stored collection, as it is, to a key of its own, and drop all but the newest copies. */
async function keepDamagedCollection(): Promise<void> {
    const db = await openIdb();
    try {
        await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            const store = tx.objectStore(IDB_STORE);
            const stored = store.get(IDB_KEY);
            stored.onsuccess = () => {
                if (stored.result) store.put(stored.result, `${DAMAGED_KEY_PREFIX}${Date.now()}`);
                const keys = store.getAllKeys();
                keys.onsuccess = () => {
                    const copies = keys.result.map(String).filter((key) => key.startsWith(DAMAGED_KEY_PREFIX)).sort();
                    for (const key of copies.slice(0, -KEEP_DAMAGED_COPIES)) store.delete(key);
                };
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
        });
    } finally {
        db.close();
    }
}

/**
 * Put a new collection in the place of a damaged one. `fill` writes it into an empty database
 * through the handle it is given. Nothing reaches storage until `fill` has finished: the damaged
 * bytes are copied to a key of their own first, and a failure at any step leaves the stored
 * collection, and the database this page had open, as they were.
 */
export async function replaceDamagedWebDatabase(fill: (db: WebSQLiteDatabase) => Promise<void>): Promise<void> {
    const SQL = await loadSqlJs();
    await ensureWriterElected();
    if (!_isPrimary) throw new Error('Cannot replace the collection in a read-only tab.');
    if (_saveTimer) {
        clearTimeout(_saveTimer);
        _saveTimer = null;
    }
    await _saveInFlight?.catch(() => undefined);
    await keepDamagedCollection();

    const previous = _sqlDb;
    const next = new SQL.Database();
    _savesHeld = true;
    _sqlDb = next;
    try {
        await fill(createWrapper(next));
        await idbSave(exportSnapshot(next));
    } catch (error) {
        _sqlDb = previous;
        next.close();
        throw error;
    } finally {
        // The save those writes asked for is either done above or no longer wanted.
        if (_saveTimer) {
            clearTimeout(_saveTimer);
            _saveTimer = null;
        }
        _savesHeld = false;
    }
    previous?.close();
}

/** Initialise the web database: boot WASM, restore the snapshot, and wire unload flushes. */
export function initWebDatabase(): Promise<WebSQLiteDatabase> {
    // React development/static hydration can mount an effect twice. Without a shared promise,
    // two initializers can race: startup migrates one database, then the slower initializer
    // replaces it with the old empty IndexedDB snapshot. One process-wide initialization keeps
    // both schema and learner data attached to the same handle.
    if (_initPromise) return _initPromise;
    if (_sqlDb) return Promise.resolve(createWrapper(_sqlDb));

    _initPromise = (async () => {
        const SQL = await loadSqlJs();
        const savedData = await loadPersisted();
        _sqlDb = savedData ? openSavedCollection(SQL, savedData) : new SQL.Database();

        await ensureWriterElected();
        void requestPersistentStorage();
        if (_isPrimary) {
            // Only the writer saves; without the kept connection saves still open one each time.
            openIdb().then(keepConnection).catch((e) => console.warn('[WebDB] Could not keep IndexedDB open:', e));
        }

        // IndexedDB writes are async and cannot complete during `beforeunload`, so flush
        // on the events that fire reliably before the page is discarded.
        window.addEventListener('pagehide', flushPersist);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') flushPersist();
        });
        // Closing the page now would lose what could not be saved, so the browser asks first.
        window.addEventListener('beforeunload', (event) => {
            if (!_saveFailing || _writerTakeoverReload) return;
            event.preventDefault();
            event.returnValue = '';
        });

        return createWrapper(_sqlDb);
    })().catch((error) => {
        _sqlDb = null;
        _initPromise = null;
        throw error;
    });
    return _initPromise;
}

/** The synchronous handle, available only after initWebDatabase() has resolved. */
export function getWebDatabase(): WebSQLiteDatabase | null {
    if (!_sqlDb) return null;
    return createWrapper(_sqlDb);
}

/** Whether this tab is the elected writer. Non-writer tabs don't persist changes. */
export function isPrimaryTab(): boolean {
    return _isPrimary;
}

/** Whether this read-only tab is reloading to take over as the writer. */
export function isWriterTakeoverReloading(): boolean {
    return _writerTakeoverReload;
}

export interface SqlJsReader {
    getAllSync<T = any>(sql: string, ...params: any[]): T[];
    getFirstSync<T = any>(sql: string, ...params: any[]): T | null;
    execSync(sql: string): void;
    close(): void;
}

/**
 * Open a standalone, read-only sql.js database over raw bytes (e.g. an .apkg
 * collection). Deliberately not the full createWrapper — it must never schedule
 * persistence of the app's own database.
 */
export async function openSqlJsReader(bytes: Uint8Array): Promise<SqlJsReader> {
    const SQL = await loadSqlJs();
    const db = new SQL.Database(bytes);
    const getAllSync = <T = any>(sql: string, ...params: any[]): T[] => execToObjects<T>(db, sql, params);
    return {
        getAllSync,
        getFirstSync<T = any>(sql: string, ...params: any[]): T | null {
            const rows = getAllSync<T>(sql, ...params);
            return rows.length > 0 ? rows[0] : null;
        },
        execSync: (sql: string) => { db.run(sql); },
        close: () => db.close(),
    };
}
