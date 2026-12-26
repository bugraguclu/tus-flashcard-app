import { rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Logger } from './mailer.ts';
import type { MediaService } from './media.ts';
import type { MediaFolders } from './mediaStore.ts';
import type { AccountStore } from './store.ts';
import type { SyncService } from './sync.ts';
import type { SyncCollections } from './syncStore.ts';

/*
 * What the server does between requests. Every job stands on its own: one that fails is logged and
 * tried again next round, and never keeps the others from running.
 */

export function runJobs(jobs: Readonly<Record<string, () => unknown>>, log: Logger): void {
    for (const [name, job] of Object.entries(jobs)) {
        try {
            job();
        } catch (error) {
            log.error(`[account] upkeep: ${name} failed`, error);
        }
    }
}

/** Where an account's files may be. A service is null while turned off; what it kept is still there. */
export interface AccountFiles {
    store: AccountStore;
    sync: Pick<SyncService, 'deleteUser'> | null;
    media: Pick<MediaService, 'deleteUser'> | null;
    /** `:memory:` or empty: nothing on the disk. */
    syncDirectory: string;
    mediaDirectory: string;
}

/**
 * Removes a deleted account's collection, pictures and sounds. The account is forgotten only once
 * all of them are gone, so a deletion the process did not finish is finished by the next round.
 */
export function removeAccountFiles({ store, sync, media, syncDirectory, mediaDirectory }: AccountFiles, userId: string): void {
    // Account ids are server-made; refuse anything that could leave the directories anyway.
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(userId)) throw new Error('invalid account id');
    if (sync) sync.deleteUser(userId);
    else if (syncDirectory && syncDirectory !== ':memory:') {
        for (const suffix of ['', '-wal', '-shm']) rmSync(join(syncDirectory, `${userId}.sqlite${suffix}`), { force: true });
    }
    if (media) media.deleteUser(userId);
    else if (mediaDirectory) rmSync(join(mediaDirectory, userId), { recursive: true, force: true });
    store.forgetDeletedAccount(userId);
}

export function finishDeletions(files: AccountFiles): void {
    for (const userId of files.store.deletedAccountIds()) removeAccountFiles(files, userId);
}

/**
 * Files of accounts this database neither has nor deleted. They are kept: that happens when the
 * account database was restored from an older copy, or is not the one these files belong to, and
 * then they are the learners' only copy.
 */
export function countUnownedFiles(
    { store, collections, folders }: { store: AccountStore; collections: SyncCollections | null; folders: MediaFolders | null },
): number {
    const known = store.userIds();
    for (const userId of store.deletedAccountIds()) known.add(userId);
    const found = new Set([...collections?.userIds() ?? [], ...folders?.userIds() ?? []]);
    return [...found].filter((userId) => !known.has(userId)).length;
}
