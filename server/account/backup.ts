import { chmodSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Logger } from './mailer.ts';
import type { AccountStore } from './store.ts';
import { newEpoch, setEpoch } from './syncStore.ts';
import type { SyncCollections } from './syncStore.ts';

/*
 * Server snapshots (docs/HESAP_SENKRON.md §8.5). A live SQLite file is never copied: each copy is a
 * `VACUUM INTO` of a consistent read, written beside its target and renamed over it, so the backup
 * directory only ever holds whole, openable databases:
 *
 *   <dir>/accounts.sqlite
 *   <dir>/collections/<accountId>.sqlite
 *
 * A collection is copied again only when its file or WAL changed after its last copy; the copy of a
 * deleted account (or of a file no account owns) is removed on the next run. Every collection copy
 * gets a new epoch: restored, it tells each device that the server went back in time, and the device
 * pulls everything and sends again what the copy lacks (lib/sync/syncRun.ts). The account database
 * is copied last, so it knows every device the collection copies can name.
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

export interface BackupDeps {
    dir: string;
    accounts: AccountStore;
    collections: SyncCollections | null;
    log: Logger;
    now?: () => number;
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

export function runBackup({ dir, accounts, collections, log, now = Date.now }: BackupDeps): BackupResult {
    const started = now();
    const result: BackupResult = { collectionsCopied: 0, collectionsRemoved: 0, failures: 0, ms: 0 };
    mkdirSync(dir, { recursive: true, mode: 0o700 });

    if (collections && collections.dir !== ':memory:') {
        const copies = join(dir, 'collections');
        mkdirSync(copies, { recursive: true, mode: 0o700 });
        const live = new Set(collections.userIds().filter((userId) => accounts.findUserById(userId)));
        for (const userId of live) {
            const target = join(copies, `${userId}.sqlite`);
            if (collections.modifiedAt(userId) <= modifiedAt(target)) continue;
            try {
                replaceWithSnapshot(target, (path) => {
                    collections.get(userId).snapshotInto(path);
                    const copy = new DatabaseSync(path);
                    try {
                        setEpoch(copy, newEpoch());
                    } finally {
                        copy.close();
                    }
                });
                result.collectionsCopied += 1;
            } catch (error) {
                result.failures += 1;
                log.error(`[account] backup of collection ${userId} failed`, error);
            }
        }
        for (const name of readdirSync(copies)) {
            const userId = name.endsWith('.sqlite') ? name.slice(0, -'.sqlite'.length) : null;
            if (userId && live.has(userId)) continue;
            // A deleted account's copy, or a temporary file a crash left behind.
            rmSync(join(copies, name), { force: true });
            if (userId) result.collectionsRemoved += 1;
        }
    }

    try {
        replaceWithSnapshot(join(dir, 'accounts.sqlite'), (path) => accounts.snapshotInto(path));
    } catch (error) {
        result.failures += 1;
        log.error('[account] backup of the account database failed', error);
    }

    result.ms = now() - started;
    return result;
}
