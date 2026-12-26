import { createHash } from 'node:crypto';
import {
    closeSync, existsSync, fstatSync, fsyncSync, mkdirSync, openSync, readSync, readdirSync, renameSync, rmSync, statSync, writeSync,
} from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { SQLInputValue, StatementSync } from 'node:sqlite';
import { newEpoch, setEpoch } from './syncStore.ts';

/*
 * The learners' pictures and sounds (docs/HESAP_SENKRON.md §17). Per account:
 *
 *   <dir>/<accountId>/index.sqlite          which name stands for which file, and what is here
 *   <dir>/<accountId>/<ab>/<sha256>         a whole file, checked against its hash
 *   <dir>/<accountId>/<ab>/<sha256>.part    a file still arriving
 *
 * Files are stored once per account however many names use them, and never shared between
 * accounts: whether somebody else holds a file is nobody's business. The index is a file of its
 * own, so media never waits for, or takes part in, a transaction on the collection.
 */

const SCHEMA = `
    CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS names (
        name TEXT PRIMARY KEY,
        sha TEXT NOT NULL,
        usn INTEGER NOT NULL,
        del INTEGER NOT NULL DEFAULT 0,
        changed_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS names_by_usn ON names(usn);
    CREATE INDEX IF NOT EXISTS names_by_sha ON names(sha);
    CREATE TABLE IF NOT EXISTS blobs (
        sha TEXT PRIMARY KEY,
        size INTEGER NOT NULL,
        have INTEGER NOT NULL DEFAULT 0,
        done INTEGER NOT NULL DEFAULT 0,
        released_at INTEGER
    );
`;

const ACCOUNT_ID = /^[A-Za-z0-9_-]{1,100}$/;
export const MEDIA_INDEX_FILE = 'index.sqlite';

export interface NameRow {
    name: string;
    sha: string;
    usn: number;
    del: number;
    changed_at: number;
}

export interface BlobRow {
    sha: string;
    size: number;
    have: number;
    done: number;
    released_at: number | null;
}

export interface ListedName extends NameRow {
    rowid: number;
    size: number | null;
    done: number | null;
}

/** One account's index and files. */
export class MediaFolder {
    readonly dir: string;
    private readonly db: DatabaseSync;
    private readonly statements = new Map<string, StatementSync>();

    constructor(dir: string) {
        this.dir = dir;
        mkdirSync(dir, { recursive: true });
        this.db = new DatabaseSync(join(dir, MEDIA_INDEX_FILE));
        this.db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA journal_size_limit = 1048576; PRAGMA cache_size = -512');
        this.db.exec(SCHEMA);
        if (!this.one("SELECT v FROM meta WHERE k = 'epoch'")) setEpoch(this.db, newEpoch());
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

    transaction<T>(work: () => T): T {
        this.db.exec('BEGIN IMMEDIATE');
        try {
            const result = work();
            this.db.exec('COMMIT');
            return result;
        } catch (error) {
            this.db.exec('ROLLBACK');
            throw error;
        }
    }

    // --- Index --------------------------------------------------------------------------------

    epoch(): number {
        return Number(this.one<{ v: number }>("SELECT v FROM meta WHERE k = 'epoch'")?.v ?? 0);
    }

    usn(): number {
        return Number(this.one<{ v: number }>("SELECT v FROM meta WHERE k = 'usn'")?.v ?? 0);
    }

    nextUsn(): number {
        const usn = this.usn() + 1;
        this.run("INSERT INTO meta (k, v) VALUES ('usn', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", usn);
        return usn;
    }

    name(name: string): NameRow | undefined {
        return this.one<NameRow>('SELECT name, sha, usn, del, changed_at FROM names WHERE name = ?', name);
    }

    nameCount(): number {
        return Number(this.one<{ n: number }>('SELECT COUNT(*) AS n FROM names')?.n ?? 0);
    }

    putName(name: string, sha: string, usn: number, del: boolean, now: number): void {
        this.run(
            `INSERT INTO names (name, sha, usn, del, changed_at) VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(name) DO UPDATE SET sha = excluded.sha, usn = excluded.usn, del = excluded.del, changed_at = excluded.changed_at`,
            name, sha, usn, del ? 1 : 0, now,
        );
    }

    /** Announces every live name of a file again (it became complete, or was lost). */
    touchNames(sha: string, usn: number): void {
        this.run('UPDATE names SET usn = ? WHERE sha = ?', usn, sha);
    }

    liveNames(sha: string): number {
        return Number(this.one<{ n: number }>('SELECT COUNT(*) AS n FROM names WHERE sha = ? AND del = 0', sha)?.n ?? 0);
    }

    page(since: number, afterUsn: number, afterRowid: number, limit: number): ListedName[] {
        return this.all<ListedName>(
            `SELECT n.rowid AS rowid, n.name, n.sha, n.usn, n.del, n.changed_at, b.size, b.done FROM names n
             LEFT JOIN blobs b ON b.sha = n.sha
             WHERE n.usn > ? AND (n.usn > ? OR (n.usn = ? AND n.rowid > ?))
             ORDER BY n.usn, n.rowid LIMIT ?`,
            since, afterUsn, afterUsn, afterRowid, limit,
        );
    }

    blob(sha: string): BlobRow | undefined {
        return this.one<BlobRow>('SELECT sha, size, have, done, released_at FROM blobs WHERE sha = ?', sha);
    }

    putBlob(row: BlobRow): void {
        this.run(
            `INSERT INTO blobs (sha, size, have, done, released_at) VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(sha) DO UPDATE SET size = excluded.size, have = excluded.have, done = excluded.done, released_at = excluded.released_at`,
            row.sha, row.size, row.have, row.done, row.released_at,
        );
    }

    /** Bytes of the files the account's names use, whole or arriving. */
    usedBytes(): number {
        return Number(this.one<{ n: number | null }>('SELECT SUM(have) AS n FROM blobs WHERE released_at IS NULL')?.n ?? 0);
    }

    /** Every byte kept for the account, released files included: what it takes on the disk. */
    storedBytes(): number {
        return Number(this.one<{ n: number | null }>('SELECT SUM(have) AS n FROM blobs')?.n ?? 0);
    }

    /** Files no name uses, longest released first; `before` limits it to those released earlier. */
    released(before = Number.MAX_SAFE_INTEGER): BlobRow[] {
        return this.all<BlobRow>(
            'SELECT sha, size, have, done, released_at FROM blobs WHERE released_at IS NOT NULL AND released_at < ? ORDER BY released_at', before,
        );
    }

    removeBlob(sha: string): void {
        this.run('DELETE FROM blobs WHERE sha = ?', sha);
        for (const suffix of ['', '.part']) rmSync(`${this.path(sha)}${suffix}`, { force: true });
    }

    // --- Files --------------------------------------------------------------------------------

    path(sha: string): string {
        return join(this.dir, sha.slice(0, 2), sha);
    }

    /** Whether the whole file is really on the disk (an index can come back from a backup alone). */
    fileIsWhole(sha: string, size: number): boolean {
        return statSync(this.path(sha), { throwIfNoEntry: false })?.size === size;
    }

    partBytes(sha: string): number {
        return statSync(`${this.path(sha)}.part`, { throwIfNoEntry: false })?.size ?? 0;
    }

    appendPart(sha: string, offset: number, bytes: Uint8Array): void {
        mkdirSync(join(this.dir, sha.slice(0, 2)), { recursive: true });
        const file = openSync(`${this.path(sha)}.part`, existsSync(`${this.path(sha)}.part`) ? 'r+' : 'w+');
        try {
            let written = 0;
            while (written < bytes.length) written += writeSync(file, bytes, written, bytes.length - written, offset + written);
        } finally {
            closeSync(file);
        }
    }

    dropPart(sha: string): void {
        rmSync(`${this.path(sha)}.part`, { force: true });
    }

    /** Checks the arrived file against its hash and puts it in place. False (and gone) when it differs. */
    finishPart(sha: string): boolean {
        const part = `${this.path(sha)}.part`;
        const file = openSync(part, 'r+');
        const hash = createHash('sha256');
        try {
            const buffer = Buffer.allocUnsafe(1024 * 1024);
            let position = 0;
            for (;;) {
                const read = readSync(file, buffer, 0, buffer.length, position);
                if (read === 0) break;
                hash.update(buffer.subarray(0, read));
                position += read;
            }
            fsyncSync(file);
        } finally {
            closeSync(file);
        }
        if (hash.digest('hex') !== sha) {
            this.dropPart(sha);
            return false;
        }
        renameSync(part, this.path(sha));
        return true;
    }

    /** Up to `length` bytes from `offset`, or null when the file is not there. */
    read(sha: string, offset: number, length: number): Uint8Array<ArrayBuffer> | null {
        if (!existsSync(this.path(sha))) return null;
        const file = openSync(this.path(sha), 'r');
        try {
            const buffer = new Uint8Array(Math.max(0, Math.min(length, fstatSync(file).size - offset)));
            let read = 0;
            while (read < buffer.length) {
                const got = readSync(file, buffer, read, buffer.length - read, offset + read);
                if (got === 0) return null;
                read += got;
            }
            return buffer;
        } finally {
            closeSync(file);
        }
    }

    close(): void {
        this.statements.clear();
        this.db.close();
    }
}

/** At most this many indexes stay open; the least recently used is closed first. */
const MAX_OPEN = 100;

export class MediaFolders {
    readonly dir: string;
    private readonly open = new Map<string, MediaFolder>();

    constructor(dir: string) {
        this.dir = dir;
        mkdirSync(dir, { recursive: true });
    }

    private pathFor(userId: string): string {
        if (!ACCOUNT_ID.test(userId)) throw new Error('invalid account id');
        return join(this.dir, userId);
    }

    has(userId: string): boolean {
        return this.open.has(userId) || existsSync(join(this.pathFor(userId), MEDIA_INDEX_FILE));
    }

    get(userId: string): MediaFolder {
        let folder = this.open.get(userId);
        if (folder) this.open.delete(userId);
        else folder = new MediaFolder(this.pathFor(userId));
        this.open.set(userId, folder);
        if (this.open.size > MAX_OPEN) {
            const [oldestId, oldest] = this.open.entries().next().value as [string, MediaFolder];
            this.open.delete(oldestId);
            oldest.close();
        }
        return folder;
    }

    /** Accounts that have a media folder on disk. */
    userIds(): string[] {
        return mediaAccountIds(this.dir);
    }

    delete(userId: string): void {
        this.open.get(userId)?.close();
        this.open.delete(userId);
        rmSync(this.pathFor(userId), { recursive: true, force: true });
    }

    closeAll(): void {
        for (const folder of this.open.values()) folder.close();
        this.open.clear();
    }
}

export function mediaAccountIds(dir: string): string[] {
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && ACCOUNT_ID.test(entry.name))
        .map((entry) => entry.name);
}
