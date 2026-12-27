import { existsSync } from 'node:fs';
import { chmod, copyFile, constants, link, mkdir, readdir, rename, rm, stat, utimes } from 'node:fs/promises';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { copyTime } from './backup.ts';
import type { Logger } from './mailer.ts';
import { MEDIA_INDEX_FILE, mediaAccountIds } from './mediaStore.ts';
import { newEpoch, setEpoch } from './syncStore.ts';

/*
 * The media part of the server's snapshots (docs/HESAP_SENKRON.md §17.6), beside the databases:
 *
 *   <backup>/media/<accountId>/index.sqlite
 *   <backup>/media/<accountId>/<ab>/<sha256>
 *
 * A stored file never changes, so each run only adds the new ones and removes those that are gone.
 * Where the backup folder is on the same filesystem a file is linked and takes no extra space;
 * otherwise it is copied. An account's copy goes only when both its folder and the account are gone,
 * as in backup.ts. Everything is asynchronous: requests are answered while it works.
 */

export interface MediaBackupResult {
    copied: number;
    removed: number;
    failures: number;
    ms: number;
}

async function names(dir: string): Promise<string[]> {
    try {
        return await readdir(dir);
    } catch {
        return [];
    }
}

/** Puts a whole file at `target`, or nothing. */
async function place(source: string, target: string): Promise<void> {
    const temporary = `${target}.yeni`;
    await rm(temporary, { force: true });
    try {
        await link(source, temporary);
    } catch {
        await copyFile(source, temporary, constants.COPYFILE_FICLONE);
        await chmod(temporary, 0o600);
    }
    await rename(temporary, target);
}

/** `at`: the time the next run compares with the live index's (`copyTime`). */
async function snapshotIndex(source: string, target: string, at: number): Promise<void> {
    const temporary = `${target}.yeni`;
    await rm(temporary, { force: true });
    const live = new DatabaseSync(source);
    try {
        live.exec('PRAGMA busy_timeout = 5000');
        live.prepare('VACUUM INTO ?').run(temporary);
    } finally {
        live.close();
    }
    const copy = new DatabaseSync(temporary);
    try {
        setEpoch(copy, newEpoch());
    } finally {
        copy.close();
    }
    await chmod(temporary, 0o600);
    await utimes(temporary, at / 1000, at / 1000);
    await rename(temporary, target);
}

async function writtenAt(index: string): Promise<number> {
    let latest = 0;
    for (const suffix of ['', '-wal']) {
        const info = await stat(`${index}${suffix}`).catch(() => null);
        // An empty write-ahead log only says that somebody opened the file.
        if (info && (suffix === '' || info.size > 0)) latest = Math.max(latest, info.mtimeMs);
    }
    return latest;
}

async function backupAccount(source: string, target: string, result: MediaBackupResult): Promise<void> {
    const index = join(source, MEDIA_INDEX_FILE);
    const indexCopy = join(target, MEDIA_INDEX_FILE);
    // A stored file and its index row are written together: an unchanged index means nothing new.
    const readAt = Date.now();
    const written = await writtenAt(index);
    const copied = await stat(indexCopy).catch(() => null);
    if (copied && Math.abs(written - copied.mtimeMs) < 1) return;
    await mkdir(target, { recursive: true, mode: 0o700 });
    const isFile = (name: string) => /^[0-9a-f]{64}$/.test(name);
    const folders = new Set([...await names(source), ...await names(target)].filter((name) => /^[0-9a-f]{2}$/.test(name)));
    for (const folder of folders) {
        const live = new Set((await names(join(source, folder))).filter(isFile));
        const kept = new Set(await names(join(target, folder)));
        if (live.size > 0) await mkdir(join(target, folder), { recursive: true, mode: 0o700 });
        for (const name of live) {
            if (kept.has(name)) continue;
            try {
                await place(join(source, folder, name), join(target, folder, name));
                result.copied += 1;
            } catch (error) {
                // Released and removed since the folder was read: it is not wanted any more.
                if (existsSync(join(source, folder, name))) throw error;
            }
        }
        for (const name of kept) {
            if (live.has(name)) continue;
            await rm(join(target, folder, name), { force: true });
            if (isFile(name)) result.removed += 1;
        }
    }
    // Last, so an interrupted run is noticed and finished by the next one.
    await snapshotIndex(index, indexCopy, copyTime(written, readAt));
}

export async function runMediaBackup(
    { dir, mediaDir, exists }: { dir: string; mediaDir: string; exists: (userId: string) => boolean },
    log: Pick<Logger, 'error'>,
): Promise<MediaBackupResult> {
    const started = Date.now();
    const result: MediaBackupResult = { copied: 0, removed: 0, failures: 0, ms: 0 };
    const copies = join(dir, 'media');
    await mkdir(copies, { recursive: true, mode: 0o700 });
    for (const userId of mediaAccountIds(mediaDir)) {
        try {
            await backupAccount(join(mediaDir, userId), join(copies, userId), result);
        } catch (error) {
            if (!existsSync(join(mediaDir, userId))) continue;
            result.failures += 1;
            log.error(`[media] backup of account ${userId} failed`, error);
        }
    }
    for (const userId of mediaAccountIds(copies)) {
        if (existsSync(join(mediaDir, userId)) || exists(userId)) continue;
        await rm(join(copies, userId), { recursive: true, force: true });
    }
    result.ms = Date.now() - started;
    return result;
}
