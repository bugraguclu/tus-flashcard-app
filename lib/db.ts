/**
 * SQLite access layer. Exposes one platform-agnostic database handle — backed by
 * expo-sqlite on native and a sql.js wrapper on web — alongside the schema
 * migrations and full-text-search helpers built on top of it.
 */

import { Platform } from 'react-native';
import { ankiFilteredOrderFromLegacy } from './filteredDeckOptions';
import { translateActive } from './i18n';
import { openFtsSafeDatabaseSync } from './sqliteOpenOptions';
import { tolerateFinishedRollback } from './sqliteRollback';
import { installCaptureIfEnabled } from './sync/syncDb';

// Both expo-sqlite and the web wrapper implement this surface, so callers never
// branch on platform.
interface DBHandle {
    execSync(sql: string): void;
    runSync(sql: string, ...params: any[]): any;
    getAllSync<T = any>(sql: string, ...params: any[]): T[];
    getFirstSync<T = any>(sql: string, ...params: any[]): T | null;
}

let _db: DBHandle | null = null;

// ---------- DB Singleton ----------
export function getDB(): DBHandle {
    if (!_db) {
        if (Platform.OS === 'web') {
            // On web, the DB must be pre-initialized via initWebDb() before any getDB() call.
            const { getWebDatabase } = require('./webDb') as typeof import('./webDb');
            const webDb = getWebDatabase();
            if (!webDb) {
                throw new Error('Web database not initialized. Call initWebDb() first.');
            }
            _db = tolerateFinishedRollback(webDb);
        } else {
            _db = tolerateFinishedRollback(openFtsSafeDatabaseSync('tus_flashcard.db'));
        }
    }
    return _db;
}

/** Initialize web database (async, must be called before any DB access on web) */
export async function initWebDb(): Promise<void> {
    if (Platform.OS !== 'web') return;
    const { initWebDatabase } = require('./webDb') as typeof import('./webDb');
    _db = tolerateFinishedRollback(await initWebDatabase());
}

/** Native writes commit synchronously; web Save actions must also await IndexedDB. */
export async function flushDatabaseWrites(): Promise<void> {
    if (Platform.OS !== 'web') return;
    const { flushWebDatabase } = require('./webDb') as typeof import('./webDb');
    await flushWebDatabase();
}

/** Whether the web app's changes are only in memory because saving them failed. Always false on native. */
export function isSavingFailing(): boolean {
    if (Platform.OS !== 'web') return false;
    const { isWebSaveFailing } = require('./webDb') as typeof import('./webDb');
    return isWebSaveFailing();
}

/** Calls `listener` when `isSavingFailing` changes; returns the unsubscribe. */
export function subscribeToSaveState(listener: () => void): () => void {
    if (Platform.OS !== 'web') return () => undefined;
    const { subscribeToWebSaveState } = require('./webDb') as typeof import('./webDb');
    return subscribeToWebSaveState(listener);
}

/** Whether this client persists changes. Always true on native; on web only the elected writer tab does. */
export function isPrimaryTab(): boolean {
    if (Platform.OS !== 'web') return true;
    const { isPrimaryTab: webIsPrimary } = require('./webDb') as typeof import('./webDb');
    return webIsPrimary();
}

/**
 * Whether this web tab is reloading to become the writer. It could not save anything it edited,
 * so prompts that would keep the page open stand down. Always false on native.
 */
export function isWriterTakeoverReloading(): boolean {
    if (Platform.OS !== 'web') return false;
    const { isWriterTakeoverReloading: reloading } = require('./webDb') as typeof import('./webDb');
    return reloading();
}

/**
 * Why this tab cannot run a collection-wide change, or null when it can. A web tab that is not
 * the writer keeps its changes in memory only, so an import, a restore or unlocking the catalog
 * would appear to succeed and then vanish on the next reload; such workflows check this first.
 */
export function readOnlyTabMessage(): string | null {
    return isPrimaryTab() ? null : translateActive('root.readOnlyTabAction');
}

/** Whether `initWebDb()` failed because the saved collection could not be read back. */
export function isStorageReadError(error: unknown): boolean {
    return error instanceof Error && error.name === 'WebStorageReadError';
}

/**
 * Whether an error says the collection's file itself is damaged, as SQLite puts it, rather than
 * that one operation failed. A collection from a newer build is not damaged, and must never be
 * offered up for replacement.
 */
export function isDamagedDatabaseError(error: unknown): boolean {
    if (error instanceof Error && error.name === 'WebStorageDamagedError') return true;
    const message = error instanceof Error ? error.message : String(error);
    return /file is not a database|database disk image is malformed/i.test(message);
}

/**
 * Web only: build a new collection in the place of a damaged one. `fill` runs with `getDB()`
 * answering from an empty, migrated database; storage changes only once it has finished
 * (lib/webDb.ts). On a failure the previous handle is back and nothing stored has changed.
 */
export async function replaceDamagedCollection(fill: () => Promise<void>): Promise<void> {
    const { replaceDamagedWebDatabase } = require('./webDb') as typeof import('./webDb');
    const previous = _db;
    try {
        await replaceDamagedWebDatabase(async (db) => {
            _db = tolerateFinishedRollback(db);
            initDB();
            await fill();
        });
    } catch (error) {
        _db = previous;
        throw error;
    }
}

// ---------- Migrations ----------
interface Migration {
    version: number;
    description: string;
    up: (db: DBHandle) => void;
}

function hasColumn(db: DBHandle, table: string, column: string): boolean {
    const rows = db.getAllSync<{ name: string }>(`PRAGMA table_info(${table})`);
    return rows.some((row) => row.name === column);
}

const migrations: Migration[] = [
    {
        version: 1,
        description: 'Base metadata tables',
        up: (db) => {
            db.execSync(`
                CREATE TABLE IF NOT EXISTS schema_version (
                    version INTEGER PRIMARY KEY
                );

                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS session_stats (
                    date TEXT PRIMARY KEY,
                    data TEXT NOT NULL
                );
            `);
        },
    },
    {
        version: 2,
        description: 'FTS5 full-text search',
        up: (db) => {
            if (Platform.OS === 'web') return; // sql.js default build lacks FTS5
            db.execSync(`
                CREATE VIRTUAL TABLE IF NOT EXISTS cards_fts USING fts5(
                    card_id,
                    question,
                    answer,
                    topic,
                    subject,
                    tokenize = 'unicode61 remove_diacritics 2'
                );
            `);
        },
    },
    {
        version: 3,
        description: 'Anki core tables (notes, cards, decks, revlog)',
        up: (db) => {
            db.execSync(`
                CREATE TABLE IF NOT EXISTS note_types (
                    id INTEGER PRIMARY KEY,
                    name TEXT NOT NULL,
                    data TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS notes (
                    id INTEGER PRIMARY KEY,
                    noteTypeId INTEGER NOT NULL,
                    sfld TEXT NOT NULL DEFAULT '',
                    csum INTEGER NOT NULL DEFAULT 0,
                    tags TEXT NOT NULL DEFAULT '',
                    data TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_notes_noteTypeId ON notes(noteTypeId);
                CREATE INDEX IF NOT EXISTS idx_notes_csum ON notes(csum);

                -- Scheduler fields are mirrored into indexed columns for fast
                -- queue queries; the full card object lives in the data column,
                -- which is the source of truth on read. saveAnkiCard() writes both.
                CREATE TABLE IF NOT EXISTS anki_cards (
                    id INTEGER PRIMARY KEY,
                    noteId INTEGER NOT NULL,
                    deckId INTEGER NOT NULL,
                    ord INTEGER NOT NULL DEFAULT 0,
                    type INTEGER NOT NULL DEFAULT 0,
                    queue INTEGER NOT NULL DEFAULT 0,
                    due INTEGER NOT NULL DEFAULT 0,
                    ivl INTEGER NOT NULL DEFAULT 0,
                    factor INTEGER NOT NULL DEFAULT 0,
                    reps INTEGER NOT NULL DEFAULT 0,
                    lapses INTEGER NOT NULL DEFAULT 0,
                    "left" INTEGER NOT NULL DEFAULT 0,
                    flags INTEGER NOT NULL DEFAULT 0,
                    data TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_ac_noteId ON anki_cards(noteId);
                CREATE INDEX IF NOT EXISTS idx_ac_deckId ON anki_cards(deckId);
                CREATE INDEX IF NOT EXISTS idx_ac_queue ON anki_cards(queue);
                CREATE INDEX IF NOT EXISTS idx_ac_type ON anki_cards(type);
                CREATE INDEX IF NOT EXISTS idx_ac_due ON anki_cards(due);

                CREATE TABLE IF NOT EXISTS decks (
                    id INTEGER PRIMARY KEY,
                    name TEXT NOT NULL UNIQUE,
                    data TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_decks_name ON decks(name);

                CREATE TABLE IF NOT EXISTS deck_configs (
                    id INTEGER PRIMARY KEY,
                    data TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS revlog (
                    id INTEGER PRIMARY KEY,
                    cardId INTEGER NOT NULL,
                    usn INTEGER NOT NULL DEFAULT -1,
                    ease INTEGER NOT NULL,
                    ivl INTEGER NOT NULL,
                    lastIvl INTEGER NOT NULL,
                    factor INTEGER NOT NULL,
                    time INTEGER NOT NULL,
                    type INTEGER NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_revlog_cardId ON revlog(cardId);
                CREATE INDEX IF NOT EXISTS idx_revlog_usn ON revlog(usn);

                CREATE TABLE IF NOT EXISTS graves (
                    oid INTEGER NOT NULL,
                    type INTEGER NOT NULL,
                    usn INTEGER NOT NULL DEFAULT -1
                );
            `);
        },
    },
    {
        version: 4,
        description: 'Sync-ready metadata columns',
        up: (db) => {
            const tableSpecs = ['notes', 'anki_cards', 'decks', 'note_types'];

            for (const table of tableSpecs) {
                if (!hasColumn(db, table, 'updated_at')) {
                    db.execSync(`ALTER TABLE ${table} ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0;`);
                }
                if (!hasColumn(db, table, 'usn')) {
                    db.execSync(`ALTER TABLE ${table} ADD COLUMN usn INTEGER NOT NULL DEFAULT -1;`);
                }
                if (!hasColumn(db, table, 'tombstone')) {
                    db.execSync(`ALTER TABLE ${table} ADD COLUMN tombstone INTEGER NOT NULL DEFAULT 0;`);
                }

                db.execSync(`CREATE INDEX IF NOT EXISTS idx_${table}_tombstone ON ${table}(tombstone);`);
                db.execSync(`CREATE INDEX IF NOT EXISTS idx_${table}_updated_at ON ${table}(updated_at);`);
            }
        },
    },
    {
        version: 5,
        description: 'Remove obsolete legacy card_states table/helpers',
        up: (db) => {
            db.execSync(`
                DROP INDEX IF EXISTS idx_cs_status;
                DROP INDEX IF EXISTS idx_cs_dueDate;
                DROP INDEX IF EXISTS idx_cs_dueTime;
                DROP INDEX IF EXISTS idx_cs_suspended;
                DROP INDEX IF EXISTS idx_cs_buried;
                DROP TABLE IF EXISTS card_states;
            `);
        },
    },
    {
        version: 6,
        description: 'Rebuild FTS with unicode61/remove_diacritics tokenizer',
        up: (db) => {
            if (Platform.OS === 'web') return; // sql.js default build lacks FTS5
            db.execSync('DROP TABLE IF EXISTS cards_fts;');
            db.execSync(`
                CREATE VIRTUAL TABLE cards_fts USING fts5(
                    card_id,
                    question,
                    answer,
                    topic,
                    subject,
                    tokenize = 'unicode61 remove_diacritics 2'
                );
            `);
        },
    },
    {
        version: 7,
        description: 'Web shadow cards_fts table',
        up: (db) => {
            if (Platform.OS !== 'web') return;
            // Plain, always-empty stand-in for the native FTS5 table so raw SQL
            // that touches cards_fts (import, reset, deck/note deletion) works
            // without per-platform guards. Web search keeps its LIKE fallback;
            // the web-gated FTS helpers in this file never write to it.
            db.execSync(`
                CREATE TABLE IF NOT EXISTS cards_fts (
                    card_id TEXT,
                    question TEXT,
                    answer TEXT,
                    topic TEXT,
                    subject TEXT
                );
            `);
        },
    },
    {
        version: 8,
        description: 'Stable card creation timestamps for statistics',
        up: (db) => {
            if (!hasColumn(db, 'anki_cards', 'created_at')) {
                db.execSync('ALTER TABLE anki_cards ADD COLUMN created_at INTEGER NOT NULL DEFAULT 0;');
            }

            // Older builds did not retain the local insertion time. updated_at is the best
            // available value for imported/catalog cards; their Anki ids describe when the
            // source author created them, not when the learner added them to this app.
            const nowMs = Date.now();
            const earliestReasonableMs = 946_684_800_000; // 2000-01-01
            db.execSync(`
                UPDATE anki_cards
                SET created_at = CASE
                    WHEN updated_at BETWEEN ${earliestReasonableMs} AND ${nowMs + 86_400_000} THEN updated_at
                    WHEN id BETWEEN ${earliestReasonableMs} AND ${nowMs + 86_400_000} THEN id
                    ELSE ${nowMs}
                END
                WHERE created_at = 0;
                CREATE INDEX IF NOT EXISTS idx_anki_cards_created_at ON anki_cards(created_at);
            `);
        },
    },
    {
        version: 9,
        description: 'Composite scheduler index for deck queue scans',
        up: (db) => {
            // Mirrors Anki's cards(did, queue, due) index. The scheduler almost always narrows by
            // deck before queue and due date; three independent indexes force SQLite to choose
            // only one of those predicates and inspect many more rows in large collections.
            db.execSync(`
                CREATE INDEX IF NOT EXISTS idx_ac_sched
                ON anki_cards(deckId, queue, due);
            `);
        },
    },
    {
        version: 10,
        description: 'Store filtered-deck gather order using Anki ordinals',
        up: (db) => {
            // Filtered decks used to store a local order numbering in which 0 meant "order due".
            // Anki's ordinals are stored from here on, so an imported deck and a locally built one
            // finally mean the same thing; saved decks are rewritten once through the legacy table.
            const rows = db.getAllSync<{ id: number; data: string }>('SELECT id, data FROM decks');
            for (const row of rows) {
                let deck: Record<string, unknown>;
                try {
                    deck = JSON.parse(row.data) as Record<string, unknown>;
                } catch {
                    continue;
                }
                if (deck.isFiltered !== true) continue;

                let changed = false;
                for (const key of ['searchOrder', 'searchOrder2'] as const) {
                    if (deck[key] === undefined || deck[key] === null) continue;
                    const remapped = ankiFilteredOrderFromLegacy(deck[key]);
                    if (remapped === deck[key]) continue;
                    deck[key] = remapped;
                    changed = true;
                }
                if (changed) db.runSync('UPDATE decks SET data = ? WHERE id = ?', JSON.stringify(deck), row.id);
            }
        },
    },
];

/**
 * Columns added to `study_sessions` after it first shipped: the session's type ("Tür"), its
 * number of breaks ("Mola Sayısı"), the learner's note ("Çalışma Notu") and when its breaks were
 * taken (JSON, `lib/studyBreakSpans.ts`). Their defaults read an older row as "N. Tekrar" with no
 * breaks counted, no note and no break times, and fill them in when a build that predates them
 * adds or restores a session.
 */
const STUDY_SESSION_ADDED_COLUMNS: readonly [name: string, definition: string][] = [
    ['kind', "TEXT NOT NULL DEFAULT 'pass'"],
    ['breakCount', 'INTEGER NOT NULL DEFAULT 0'],
    ['note', "TEXT NOT NULL DEFAULT ''"],
    ['breakSpans', "TEXT NOT NULL DEFAULT ''"],
];

/**
 * Tables that a build predating them can safely ignore. They are created on every open rather
 * than behind a schema version: a numbered migration would make every older build refuse the
 * collection (see the version guard below), and nothing in these tables changes how an older
 * build reads the rest of it. A table that does change that belongs in `migrations` instead.
 * Columns added to them later follow the same rule: an older build names the columns it reads
 * and writes, so a column with a default is invisible to it.
 *
 * `study_sessions` holds the Kronometre's stopwatch and hand-entered sessions (`lib/stopwatch.ts`).
 */
function ensureAdditiveTables(db: DBHandle): void {
    db.execSync(`
        CREATE TABLE IF NOT EXISTS study_sessions (
            id INTEGER PRIMARY KEY,
            subject TEXT NOT NULL,
            pass INTEGER NOT NULL DEFAULT 1,
            startMs INTEGER NOT NULL,
            endMs INTEGER NOT NULL,
            studyMs INTEGER NOT NULL,
            breakMs INTEGER NOT NULL DEFAULT 0,
            source TEXT NOT NULL DEFAULT 'timer'
        );
        CREATE INDEX IF NOT EXISTS idx_study_sessions_startMs ON study_sessions(startMs);
    `);
    for (const [name, definition] of STUDY_SESSION_ADDED_COLUMNS) {
        if (!hasColumn(db, 'study_sessions', name)) db.execSync(`ALTER TABLE study_sessions ADD COLUMN ${name} ${definition};`);
    }
}

// ---------- Run Migrations ----------
export function runMigrations(db: DBHandle): void {
    db.execSync(`
        CREATE TABLE IF NOT EXISTS schema_version (
            version INTEGER PRIMARY KEY
        );
    `);

    const row = db.getFirstSync<{ version: number }>('SELECT version FROM schema_version LIMIT 1');
    let currentVersion = row?.version ?? 0;

    // A newer build has already moved this collection past every migration this one knows. An
    // older build (a web page still cached from before a release) would read columns and stored
    // values it does not understand and save them back its own way, so it stops here instead.
    const newestKnownVersion = migrations[migrations.length - 1]?.version ?? 0;
    if (currentVersion > newestKnownVersion) {
        throw new Error(
            `Collection schema v${currentVersion} is newer than this build supports (v${newestKnownVersion}).`,
        );
    }

    for (const migration of migrations) {
        if (migration.version <= currentVersion) continue;

        console.log(`[DB] Running migration v${migration.version}: ${migration.description}`);
        db.execSync('BEGIN TRANSACTION;');

        try {
            migration.up(db);
            db.runSync('DELETE FROM schema_version');
            db.runSync('INSERT INTO schema_version (version) VALUES (?)', migration.version);
            db.execSync('COMMIT;');
            currentVersion = migration.version;
        } catch (error) {
            db.execSync('ROLLBACK;');
            const reason = error instanceof Error ? error.message : String(error);
            throw new Error(`SQLite migration v${migration.version} failed (${migration.description}): ${reason}`);
        }
    }

    ensureAdditiveTables(db);
}

// ---------- Init DB ----------
export function initDB(): DBHandle {
    const db = getDB();
    if (Platform.OS !== 'web') {
        // Match the safe, portable parts of Anki's SQLite setup. WAL keeps reads responsive while
        // imports/reviews write, the bounded page cache reduces repeated disk reads, and Android
        // in particular benefits from keeping sort/search temporary tables out of the filesystem.
        db.execSync(`
            PRAGMA journal_mode = WAL;
            PRAGMA cache_size = -40960;
            PRAGMA temp_store = MEMORY;
        `);
    }
    // No foreign_keys pragma: the schema declares no FK constraints (integrity is
    // enforced in code, as Anki does), so enabling it would be a misleading no-op.
    runMigrations(db);
    // A collection that syncs with an account captures every write from here on (lib/sync/).
    installCaptureIfEnabled(db);
    return db;
}

// ---------- FTS5 Search ----------
export interface SearchableCard {
    id: number;
    question: string;
    answer: string;
    topic: string;
    subject: string;
}

export function dbIndexAllCards(cards: SearchableCard[]): void {
    if (Platform.OS === 'web') return; // FTS5 unavailable on web
    const db = getDB();
    const startedAt = Date.now();
    db.execSync('DELETE FROM cards_fts;');
    db.execSync('BEGIN TRANSACTION;');

    try {
        for (const card of cards) {
            db.runSync(
                'INSERT INTO cards_fts (card_id, question, answer, topic, subject) VALUES (?, ?, ?, ?, ?)',
                String(card.id),
                card.question,
                card.answer,
                card.topic,
                card.subject,
            );
        }
        db.execSync('COMMIT;');
    } catch (error) {
        db.execSync('ROLLBACK;');
        throw error;
    }
    if (cards.length > 1000) {
        console.log(`[Search] ${cards.length} kart indekslendi: ${Math.round((Date.now() - startedAt) / 100) / 10}s`);
    }
}

export function dbUpsertFtsCard(card: SearchableCard): void {
    if (Platform.OS === 'web') return;
    const db = getDB();
    db.runSync('DELETE FROM cards_fts WHERE card_id = ?', String(card.id));
    db.runSync(
        'INSERT INTO cards_fts (card_id, question, answer, topic, subject) VALUES (?, ?, ?, ?, ?)',
        String(card.id),
        card.question,
        card.answer,
        card.topic,
        card.subject,
    );
}

// ---------- Metadata ----------
export function dbGetSchemaVersion(): number {
    const db = getDB();
    const row = db.getFirstSync<{ version: number }>('SELECT version FROM schema_version LIMIT 1');
    return row?.version ?? 0;
}
