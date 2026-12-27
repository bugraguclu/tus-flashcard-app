import { chmodSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import type { Logger } from './mailer.ts';
import { collectionIds, newEpoch, setEpoch } from './syncStore.ts';

/*
 * Server snapshots (docs/HESAP_SENKRON.md §8.5). A live SQLite file is never copied: each copy is a
 * `VACUUM INTO` of a consistent read, written beside its target and renamed over it, so the backup
 * directory only ever holds whole, openable databases:
 *
 *   <dir>/accounts.sqlite
 *   <dir>/collections/<accountId>.sqlite
 *
 * A collection is copied again only when its file or WAL changed since its last copy, or was
 * written just before that copy (`copyTime`). A copy is
 * removed only when both its collection and its account are gone (the account was deleted): one
 * without the other says that something is wrong with the live files, which is when the copies are
 * needed. For the same reason nothing is written over the backup of another account
 * database (an empty volume mounted by mistake). Every collection copy
 * gets a new epoch: restored, it tells each device that the server went back in time, and the device
 * pulls everything and sends again what the copy lacks (lib/sync/syncRun.ts). The account database
 * is copied last, so it knows every device the collection copies can name.
 *
 * The run works on the files alone, through its own connections, because the server runs it on a
 * worker thread (backupWorker.ts): a thousand copies take over a minute, and nobody's request may
 * wait for them.
 *
 * The directory is the latest state only: versions and retention belong to the host's encrypted
 * backup tool, which reads this directory (README, "Yedekler").
 */

export interface BackupResult {
    collectionsCopied: number;
    collectionsRemoved: number;
    failures: number;
    ms: number;
}

export interface BackupPaths {
    /** Where the copies go. */
    dir: string;
    accountsPath: string;
    /** Null when sync is off. */
    collectionsDir: string | null;
}

/**
 * Opens a live database without ever creating it: the account may be deleted while the run works
 * through the list, and an empty file in its place would look like a collection.
 */
function openExisting(path: string): DatabaseSync {
    const url = pathToFileURL(path);
    url.searchParams.set('mode', 'rw');
    const db = new DatabaseSync(url);
    db.exec('PRAGMA busy_timeout = 5000');
    return db;
}

function snapshot(source: string, target: string): void {
    const db = openExisting(source);
    try {
        db.prepare('VACUUM INTO ?').run(target);
    } finally {
        db.close();
    }
}

function replaceWithSnapshot(target: string, write: (path: string) => void): void {
    const temporary = `${target}.yeni`;
    rmSync(temporary, { force: true });
    try {
        write(temporary);
        chmodSync(temporary, 0o600);
        renameSync(temporary, target);
    } finally {
        rmSync(temporary, { force: true });
    }
}

function modifiedAt(path: string): number {
    return existsSync(path) ? statSync(path).mtimeMs : 0;
}

/** Last write to a live collection. An empty WAL only says that somebody opened the file. */
function writtenAt(path: string): number {
    const wal = `${path}-wal`;
    const walStat = statSync(wal, { throwIfNoEntry: false });
    return Math.max(modifiedAt(path), walStat && walStat.size > 0 ? walStat.mtimeMs : 0);
}

/**
 * How long a write must be over before its time can stand for the file's content. File clocks move
 * in steps (up to 10 ms on Linux), so a second write right after it can carry the same time.
 */
const SETTLED_MS = 1000;

/**
 * The time a copy carries: when its source was last written before it was read, at `readAt`. A
 * source written only just then gives the copy an older time, so the next run copies it once more
 * instead of taking a later write for the one it has.
 */
export function copyTime(written: number, readAt: number): number {
    return readAt - written < SETTLED_MS ? written - SETTLED_MS : written;
}

function databaseId(path: string): number {
    const db = openExisting(path);
    try {
        return Number((db.prepare('PRAGMA application_id').get() as { application_id: number }).application_id);
    } finally {
        db.close();
    }
}

/**
 * Throws when `dir` holds the backup of another account database than the live one. Copies made
 * before databases had a number (0) are taken over.
 */
export function assertOwnBackup(dir: string, accountsPath: string): void {
    const copy = join(dir, 'accounts.sqlite');
    if (!existsSync(copy)) return;
    const theirs = databaseId(copy);
    if (theirs !== 0 && theirs !== databaseId(accountsPath)) {
        throw new Error(`${dir} holds the backup of another account database; nothing was written. `
            + 'If the live data is missing, restore it from there; if it is right, move that folder away');
    }
}

function accountIds(accountsPath: string): Set<string> {
    const db = openExisting(accountsPath);
    try {
        return new Set((db.prepare('SELECT id FROM users').all() as Array<{ id: string }>).map((row) => row.id));
    } finally {
        db.close();
    }
}

export function runBackup({ dir, accountsPath, collectionsDir }: BackupPaths, log: Pick<Logger, 'error'>): BackupResult {
    const started = Date.now();
    const result: BackupResult = { collectionsCopied: 0, collectionsRemoved: 0, failures: 0, ms: 0 };
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    try {
        assertOwnBackup(dir, accountsPath);
    } catch (error) {
        log.error('[account] backup refused', error);
        return { ...result, failures: 1, ms: Date.now() - started };
    }

    if (collectionsDir && existsSync(collectionsDir)) {
        const copies = join(dir, 'collections');
        mkdirSync(copies, { recursive: true, mode: 0o700 });
        const live = new Set(collectionIds(collectionsDir));
        for (const userId of live) {
            const source = join(collectionsDir, `${userId}.sqlite`);
            const target = join(copies, `${userId}.sqlite`);
            // The copy carries the time its source was last written before it was read, not its own:
            // a push that lands while a large collection is copied is then seen by the next run.
            const readAt = Date.now();
            const written = writtenAt(source);
            if (Math.abs(written - modifiedAt(target)) < 1) continue;
            try {
                replaceWithSnapshot(target, (path) => {
                    snapshot(source, path);
                    const copy = new DatabaseSync(path);
                    try {
                        setEpoch(copy, newEpoch());
                    } finally {
                        copy.close();
                    }
                    const at = copyTime(written, readAt) / 1000;
                    utimesSync(path, at, at);
                });
                result.collectionsCopied += 1;
            } catch (error) {
                if (!existsSync(source)) {
                    // Deleted with its account since the list was made; its old copy goes below.
                    live.delete(userId);
                    continue;
                }
                result.failures += 1;
                log.error(`[account] backup of collection ${userId} failed`, error);
            }
        }
        const accounts = accountIds(accountsPath);
        for (const name of readdirSync(copies)) {
            const userId = name.endsWith('.sqlite') ? name.slice(0, -'.sqlite'.length) : null;
            if (userId && (live.has(userId) || accounts.has(userId))) continue;
            // A deleted account's copy, or a temporary file a crash left behind.
            rmSync(join(copies, name), { force: true });
            if (userId) result.collectionsRemoved += 1;
        }
    }

    try {
        replaceWithSnapshot(join(dir, 'accounts.sqlite'), (path) => snapshot(accountsPath, path));
    } catch (error) {
        result.failures += 1;
        log.error('[account] backup of the account database failed', error);
    }

    result.ms = Date.now() - started;
    return result;
}
