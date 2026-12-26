import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { SQLInputValue, StatementSync } from 'node:sqlite';

/*
 * The synced collections: one SQLite file per account (`<dir>/<userId>.sqlite`), so a query that
 * forgot its account can never read someone else's rows, and deleting or exporting an account is
 * one file. The server does not understand the values it keeps: an object is a kind, an id, an
 * identity trace and a map of field groups, each `[value, stamp, device]` (docs/HESAP_SENKRON.md §8.1).
 */

export interface StoredObject {
    rowid: number;
    kind: string;
    id: string;
    ident: string | null;
    usn: number;
    fields: string;
}

const SCHEMA = `
    CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS objects (
        kind TEXT NOT NULL,
        id TEXT NOT NULL,
        ident TEXT,
        usn INTEGER NOT NULL,
        fields TEXT NOT NULL,
        PRIMARY KEY (kind, id)
    );
    CREATE INDEX IF NOT EXISTS objects_by_usn ON objects(usn);
    CREATE TABLE IF NOT EXISTS staged (
        batch TEXT NOT NULL,
        part INTEGER NOT NULL,
        body TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (batch, part)
    );
`;

/** A random positive integer below 2^47, kept in `meta` (whose values are integers). */
export function newEpoch(): number {
    return randomInt(1, 2 ** 47);
}

/** Writes `epoch` into an open collection database (a live file or a backup copy). */
export function setEpoch(db: DatabaseSync, epoch: number): void {
    db.prepare("INSERT INTO meta (k, v) VALUES ('epoch', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").run(epoch);
}

/** The accounts that have a collection file in `dir`. */
export function collectionIds(dir: string): string[] {
    return readdirSync(dir)
        .filter((name) => /^[A-Za-z0-9_-]{1,100}\.sqlite$/.test(name))
        .map((name) => name.slice(0, -'.sqlite'.length));
}

export class CollectionDb {
    private readonly db: DatabaseSync;
    private readonly statements = new Map<string, StatementSync>();

    constructor(path: string) {
        this.db = new DatabaseSync(path);
        this.db.exec('PRAGMA busy_timeout = 5000');
        if (path !== ':memory:') this.db.exec('PRAGMA journal_mode = WAL');
        // A commit is on disk before the push is answered; the WAL shrinks back after a big batch.
        this.db.exec('PRAGMA synchronous = FULL');
        this.db.exec(`PRAGMA journal_size_limit = ${4 * 1024 * 1024}`);
        // Each open file keeps at most about 1 MB of pages in memory (§9.2).
        this.db.exec('PRAGMA cache_size = -1024');
        this.db.exec(SCHEMA);
        if (!this.one<{ v: number }>("SELECT v FROM meta WHERE k = 'epoch'")) setEpoch(this.db, newEpoch());
    }

    private statement(sql: string): StatementSync {
        let prepared = this.statements.get(sql);
        if (!prepared) {
            prepared = this.db.prepare(sql);
            this.statements.set(sql, prepared);
        }
        return prepared;
    }

    private run(sql: string, ...params: SQLInputValue[]): void {
        this.statement(sql).run(...params);
    }

    private one<T>(sql: string, ...params: SQLInputValue[]): T | undefined {
        return this.statement(sql).get(...params) as T | undefined;
    }

    private all<T>(sql: string, ...params: SQLInputValue[]): T[] {
        return this.statement(sql).all(...params) as T[];
    }

    get isOpen(): boolean {
        return this.db.isOpen;
    }

    begin(): void {
        this.db.exec('BEGIN IMMEDIATE');
    }

    commit(): void {
        this.db.exec('COMMIT');
    }

    /** Safe on a file that was closed meanwhile (the account was deleted): closing rolled it back. */
    rollback(): void {
        if (this.db.isOpen && this.db.isTransaction) this.db.exec('ROLLBACK');
    }

    transaction<T>(work: () => T): T {
        this.begin();
        try {
            const result = work();
            this.commit();
            return result;
        } catch (error) {
            this.rollback();
            throw error;
        }
    }

    /**
     * This copy's identity. A new file gets a random one, and every backup copy gets a new one
     * (backup.ts), so a device can tell that the collection it synced with was replaced or rolled
     * back, even when the change counter has since moved past where it was (docs/HESAP_SENKRON.md §8.5).
     */
    epoch(): number {
        return Number(this.one<{ v: number }>("SELECT v FROM meta WHERE k = 'epoch'")?.v ?? 0);
    }

    /** Bytes the collection's rows take, without free pages or the write-ahead log (the quota). */
    usedBytes(): number {
        const pages = Number(this.one<{ n: number }>('SELECT page_count AS n FROM pragma_page_count()')?.n ?? 0);
        const free = Number(this.one<{ n: number }>('SELECT freelist_count AS n FROM pragma_freelist_count()')?.n ?? 0);
        const size = Number(this.one<{ n: number }>('SELECT page_size AS n FROM pragma_page_size()')?.n ?? 4096);
        return Math.max(0, pages - free) * size;
    }

    /** Folds the write-ahead log back into the file and shrinks it (after a large batch). */
    checkpoint(): void {
        this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    }

    usn(): number {
        return Number(this.one<{ v: number }>("SELECT v FROM meta WHERE k = 'usn'")?.v ?? 0);
    }

    setUsn(usn: number): void {
        this.run("INSERT INTO meta (k, v) VALUES ('usn', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", usn);
    }

    get(kind: string, id: string): StoredObject | undefined {
        return this.one<StoredObject>('SELECT rowid, kind, id, ident, usn, fields FROM objects WHERE kind = ? AND id = ?', kind, id);
    }

    put(kind: string, id: string, ident: string | null, usn: number, fields: string): void {
        this.run(
            `INSERT INTO objects (kind, id, ident, usn, fields) VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(kind, id) DO UPDATE SET ident = excluded.ident, usn = excluded.usn, fields = excluded.fields`,
            kind, id, ident, usn, fields,
        );
    }

    /** Objects changed after `since`, in (usn, rowid) order, starting after the cursor. */
    page(since: number, afterUsn: number, afterRowid: number, limit: number): StoredObject[] {
        return this.all<StoredObject>(
            `SELECT rowid, kind, id, ident, usn, fields FROM objects
             WHERE usn > ? AND (usn > ? OR (usn = ? AND rowid > ?))
             ORDER BY usn, rowid LIMIT ?`,
            since, afterUsn, afterUsn, afterRowid, limit,
        );
    }

    count(): number {
        return Number(this.one<{ n: number }>('SELECT COUNT(*) AS n FROM objects')?.n ?? 0);
    }

    stagePart(batch: string, part: number, body: string, now: number): void {
        this.run(
            'INSERT INTO staged (batch, part, body, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(batch, part) DO UPDATE SET body = excluded.body',
            batch, part, body, now,
        );
    }

    stagedBytes(batch: string): number {
        return Number(this.one<{ n: number | null }>('SELECT SUM(length(body)) AS n FROM staged WHERE batch = ?', batch)?.n ?? 0);
    }

    /** The numbers of the parts that have arrived, in order. */
    stagedParts(batch: string): number[] {
        return this.all<{ part: number }>('SELECT part FROM staged WHERE batch = ? ORDER BY part', batch).map((row) => row.part);
    }

    stagedBody(batch: string, part: number): string {
        const row = this.one<{ body: string }>('SELECT body FROM staged WHERE batch = ? AND part = ?', batch, part);
        if (!row) throw new Error('a staged part disappeared');
        return row.body;
    }

    dropBatch(batch: string): void {
        this.run('DELETE FROM staged WHERE batch = ?', batch);
    }

    purgeStaged(before: number): void {
        this.run('DELETE FROM staged WHERE created_at < ?', before);
    }

    close(): void {
        this.statements.clear();
        this.db.close();
    }
}

/** At most this many account files stay open; the least recently used is closed first. */
const MAX_OPEN = 300;

/** A collection's committed change counter and epoch: all a long poll needs to know. */
export interface CollectionHead {
    usn: number;
    epoch: number;
}

export class SyncCollections {
    /** `:memory:` keeps every collection in memory (tests). */
    readonly dir: string;
    private readonly open = new Map<string, CollectionDb>();
    private readonly heads = new Map<string, CollectionHead>();
    /** Files a sliced merge holds a transaction on: never closed to make room for another. */
    private readonly pinned = new Set<string>();

    constructor(dir: string) {
        this.dir = dir;
        if (dir !== ':memory:') mkdirSync(dir, { recursive: true });
    }

    private pathFor(userId: string): string {
        // Account ids are server-made; refuse anything that could leave the directory anyway.
        if (!/^[A-Za-z0-9_-]{1,100}$/.test(userId)) throw new Error('invalid account id');
        return join(this.dir, `${userId}.sqlite`);
    }

    get(userId: string): CollectionDb {
        const cached = this.open.get(userId);
        if (cached) {
            this.open.delete(userId);
            this.open.set(userId, cached);
            return cached;
        }
        const db = new CollectionDb(this.dir === ':memory:' ? ':memory:' : this.pathFor(userId));
        this.open.set(userId, db);
        if (this.dir !== ':memory:' && this.open.size > MAX_OPEN) {
            for (const [oldestId, oldest] of this.open) {
                if (oldestId === userId || this.pinned.has(oldestId)) continue;
                this.open.delete(oldestId);
                oldest.close();
                break;
            }
        }
        return db;
    }

    pin(userId: string): void {
        this.pinned.add(userId);
    }

    unpin(userId: string): void {
        this.pinned.delete(userId);
    }

    /**
     * The collection's committed state, from memory once it has been read. Every open app asks for
     * it three times a minute; answering without the file keeps thousands of idle devices from
     * opening and closing thousands of files. This process is the only writer, and it reports each
     * commit with `setHead`.
     */
    head(userId: string): CollectionHead {
        let head = this.heads.get(userId);
        if (!head) {
            const db = this.get(userId);
            head = { usn: db.usn(), epoch: db.epoch() };
            this.heads.set(userId, head);
        }
        return head;
    }

    setHead(userId: string, head: CollectionHead): void {
        this.heads.set(userId, head);
    }

    /**
     * Bytes an account's collection takes (0 in memory). Counted from the rows, not the files: the
     * write-ahead log and free pages come and go and must not lock anyone out.
     */
    bytes(userId: string): number {
        if (this.dir === ':memory:') return 0;
        if (!existsSync(this.pathFor(userId))) return 0;
        return this.get(userId).usedBytes();
    }

    /** Accounts that have a collection file on disk (none in memory). */
    userIds(): string[] {
        return this.dir === ':memory:' ? [] : collectionIds(this.dir);
    }

    get openCount(): number {
        return this.open.size;
    }

    delete(userId: string): void {
        this.heads.delete(userId);
        const cached = this.open.get(userId);
        if (cached) {
            cached.close();
            this.open.delete(userId);
        }
        if (this.dir === ':memory:') return;
        const path = this.pathFor(userId);
        for (const suffix of ['', '-wal', '-shm']) rmSync(`${path}${suffix}`, { force: true });
    }

    closeAll(): void {
        for (const db of this.open.values()) db.close();
        this.open.clear();
        this.heads.clear();
    }
}
