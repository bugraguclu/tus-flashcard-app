import { statfsSync } from 'node:fs';
import {
    MEDIA_CHUNK_BYTES,
    MEDIA_CLAIM_BATCH,
    MEDIA_LIST_PAGE,
    isValidMediaName,
    isValidSha256,
} from '../../lib/mediaContract.ts';
import type {
    MediaAccount,
    MediaClaim,
    MediaClaimReply,
    MediaClaimResult,
    MediaListReply,
    MediaPutReply,
    MediaReleaseReply,
} from '../../lib/mediaContract.ts';
import { AccountError } from './errors.ts';
import type { Logger } from './mailer.ts';
import type { MediaFolder, MediaFolders } from './mediaStore.ts';

/*
 * The media service (docs/HESAP_SENKRON.md §17): names are claimed for files, files arrive and
 * leave in chunks, and a file no name uses any more is kept for a while before it is removed.
 */

const MB = 1024 * 1024;
export const DEFAULT_MEDIA_QUOTA_BYTES = 250 * MB;
export const DEFAULT_MEDIA_FILE_BYTES = 25 * MB;
export const DEFAULT_MEDIA_MIN_FREE_BYTES = 2048 * MB;

/** A released file stays this long: a device that was offline may bring its note back. */
export const RELEASED_TTL_MS = 30 * 24 * 60 * 60 * 1000;
/**
 * A name claimed this recently is not released: a device claims the name just before it sends the
 * note, so another device may see the name first and think nothing uses it.
 */
export const RELEASE_GRACE_MS = 60 * 60 * 1000;
/** Names one account may hold; an imported collection has far fewer. */
const MAX_NAMES = 100_000;
/** A device that sends hundreds of files wakes the others once in this while, not for each file. */
const ANNOUNCE_MS = 2_000;

export interface MediaServiceDeps {
    folders: MediaFolders;
    log: Logger;
    now?: () => number;
    quotaBytes?: number;
    maxFileBytes?: number;
    /** Uploads stop while the disk has less than this free, so media can never starve the databases. */
    minFreeBytes?: number;
    /** Bytes free on the media disk (replaced in tests). */
    freeBytes?: () => number;
    /** Tells the account's other devices that its media changed. */
    changed?: (userId: string, deviceId: string | null) => void;
    /** How long announcements are gathered; 0 tells at once (tests). */
    announceMs?: number;
}

function invalid(message: string): AccountError {
    return new AccountError('invalid_input', 400, message);
}

function parseClaims(raw: unknown): MediaClaim[] {
    if (!Array.isArray(raw) || raw.length > MEDIA_CLAIM_BATCH) throw invalid('Dosya listesi geçersiz.');
    return raw.map((entry: unknown) => {
        const { name, sha, size } = (entry && typeof entry === 'object' ? entry : {}) as Partial<MediaClaim>;
        if (!isValidMediaName(name) || !isValidSha256(sha)) throw invalid('Dosya bilgisi geçersiz.');
        if (typeof size !== 'number' || !Number.isSafeInteger(size) || size < 1) throw invalid('Dosya boyutu geçersiz.');
        return { name, sha, size };
    });
}

function parseChunk(header: string | null): { sha: string; offset: number } {
    const match = /^([0-9a-f]{64}):(\d{1,15})$/.exec(header ?? '');
    if (!match) throw invalid('Dosya parçası geçersiz.');
    return { sha: match[1], offset: Number(match[2]) };
}

function parseNumber(value: string | null): number {
    if (value === null || value === '') return 0;
    if (!/^\d{1,15}$/.test(value)) throw invalid('Sıra numarası geçersiz.');
    return Number(value);
}

export class MediaService {
    private readonly folders: MediaFolders;
    private readonly log: Logger;
    private readonly now: () => number;
    private readonly quotaBytes: number;
    private readonly maxFileBytes: number;
    private readonly minFreeBytes: number;
    private readonly freeBytes: () => number;
    private readonly changed: (userId: string, deviceId: string | null) => void;
    /** Each account's change counter, so a long poll's answer needs no file. */
    private readonly heads = new Map<string, number>();
    private sweepQueue: string[] = [];
    private readonly announceMs: number;
    /** Accounts about to be told, with the device that made the changes (null: more than one). */
    private readonly announcing = new Map<string, string | null>();

    constructor(deps: MediaServiceDeps) {
        this.folders = deps.folders;
        this.log = deps.log;
        this.now = deps.now ?? Date.now;
        this.quotaBytes = deps.quotaBytes ?? DEFAULT_MEDIA_QUOTA_BYTES;
        this.maxFileBytes = Math.min(deps.maxFileBytes ?? DEFAULT_MEDIA_FILE_BYTES, this.quotaBytes);
        this.minFreeBytes = deps.minFreeBytes ?? DEFAULT_MEDIA_MIN_FREE_BYTES;
        this.freeBytes = deps.freeBytes ?? (() => {
            const disk = statfsSync(deps.folders.dir);
            return disk.bavail * disk.bsize;
        });
        this.changed = deps.changed ?? (() => undefined);
        this.announceMs = deps.announceMs ?? ANNOUNCE_MS;
    }

    private account(folder: MediaFolder): MediaAccount {
        return { usn: folder.usn(), epoch: folder.epoch(), used: folder.usedBytes(), quota: this.quotaBytes, maxFile: this.maxFileBytes };
    }

    private announce(userId: string, folder: MediaFolder, before: number, deviceId: string | null): void {
        const usn = folder.usn();
        this.heads.set(userId, usn);
        if (usn === before) return;
        if (this.announceMs === 0) {
            this.changed(userId, deviceId);
            return;
        }
        if (this.announcing.has(userId)) {
            if (this.announcing.get(userId) !== deviceId) this.announcing.set(userId, null);
            return;
        }
        this.announcing.set(userId, deviceId);
        const timer = setTimeout(() => {
            const by = this.announcing.get(userId) ?? null;
            this.announcing.delete(userId);
            this.changed(userId, by);
        }, this.announceMs);
        (timer as { unref?: () => void }).unref?.();
    }

    /** The account's media change counter; 0 for an account that never had media. */
    head(userId: string): number {
        let head = this.heads.get(userId);
        if (head === undefined) {
            head = this.folders.has(userId) ? this.folders.get(userId).usn() : 0;
            this.heads.set(userId, head);
        }
        return head;
    }

    /** Makes names stand for files, before or without their bytes; says what is still to be sent. */
    claim(userId: string, deviceId: string | null, raw: unknown): MediaClaimReply {
        const claims = parseClaims(raw);
        const folder = this.folders.get(userId);
        const now = this.now();
        const before = folder.usn();
        const files = folder.transaction(() => {
            let usn: number | null = null;
            const stamp = () => (usn ??= folder.nextUsn());
            let names = folder.nameCount();
            return claims.map(({ name, sha, size }): MediaClaimResult => {
                if (size > this.maxFileBytes) return { name, status: 'too_large', sha, size, have: 0 };
                const current = folder.name(name);
                if (current && !current.del && current.sha !== sha) {
                    const blob = folder.blob(current.sha);
                    return { name, status: 'conflict', sha: current.sha, size: blob?.size ?? 0, have: blob?.have ?? 0 };
                }
                if (!current && names >= MAX_NAMES) return { name, status: 'full', sha, size, have: 0 };
                const stored = folder.blob(sha);
                if (stored && stored.size !== size) throw invalid('Dosya boyutu özetiyle uyuşmuyor.');
                let have = stored?.have ?? 0;
                let done = stored?.done === 1;
                if (done && !folder.fileIsWhole(sha, size)) {
                    // The index knows a file the disk lost (restored separately): it is sent again.
                    done = false;
                    have = folder.partBytes(sha);
                    folder.touchNames(sha, stamp());
                }
                folder.putBlob({ sha, size, have, done: done ? 1 : 0, released_at: null });
                if (!current || current.del) {
                    if (!current) names += 1;
                    folder.putName(name, sha, stamp(), false, now);
                    if (current && current.sha !== sha) this.releaseIfUnused(folder, current.sha, now);
                }
                return { name, status: 'ok', sha, size, have };
            });
        });
        this.announce(userId, folder, before, deviceId);
        return { ...this.account(folder), files };
    }

    list(userId: string, sinceParam: string | null, cursor: string | null): MediaListReply {
        const since = parseNumber(sinceParam);
        const [afterUsn, afterRowid] = (cursor ?? '0:0').split(':').map((part) => parseNumber(part));
        const folder = this.folders.get(userId);
        const rows = folder.page(since, afterUsn, afterRowid ?? 0, MEDIA_LIST_PAGE + 1);
        const page = rows.slice(0, MEDIA_LIST_PAGE);
        const last = page[page.length - 1];
        return {
            ...this.account(folder),
            files: page.map((row) => ({ name: row.name, sha: row.sha, size: Number(row.size ?? 0), ready: row.done === 1, del: row.del === 1 })),
            next: rows.length > page.length ? `${last.usn}:${last.rowid}` : null,
        };
    }

    /**
     * Takes one chunk. One that does not start where the file so far ends changes nothing: the
     * answer says where to continue, so a lost reply or a second device sending the same file is
     * nothing special.
     */
    put(userId: string, deviceId: string | null, header: string | null, bytes: Uint8Array): MediaPutReply {
        const { sha, offset } = parseChunk(header);
        const folder = this.folders.get(userId);
        const blob = folder.blob(sha);
        if (!blob || blob.released_at !== null) throw new AccountError('not_found', 404);
        if (blob.done === 1) return { have: blob.size, ready: true };
        const have = folder.partBytes(sha);
        if (offset !== have) {
            if (blob.have !== have) folder.putBlob({ ...blob, have });
            return { have, ready: false };
        }
        if (bytes.length > MEDIA_CHUNK_BYTES || have + bytes.length > blob.size || (bytes.length === 0 && have < blob.size)) {
            throw invalid('Dosya parçası geçersiz.');
        }
        this.makeRoom(folder, bytes.length);
        if (this.freeBytes() < this.minFreeBytes) throw new AccountError('storage_full', 507);
        folder.appendPart(sha, offset, bytes);
        const total = have + bytes.length;
        if (total < blob.size) {
            folder.putBlob({ ...blob, have: total });
            return { have: total, ready: false };
        }
        if (!folder.finishPart(sha)) {
            folder.putBlob({ ...blob, have: 0 });
            throw new AccountError('media_corrupt', 422);
        }
        const before = folder.usn();
        folder.transaction(() => {
            folder.putBlob({ ...blob, have: total, done: 1 });
            folder.touchNames(sha, folder.nextUsn());
        });
        this.announce(userId, folder, before, deviceId);
        return { have: total, ready: true };
    }

    /** One chunk of a whole file. */
    get(userId: string, header: string | null): Uint8Array<ArrayBuffer> {
        const { sha, offset } = parseChunk(header);
        const folder = this.folders.get(userId);
        const blob = folder.blob(sha);
        if (!blob || blob.done !== 1 || offset >= blob.size) throw new AccountError('not_found', 404);
        const bytes = folder.fileIsWhole(sha, blob.size) ? folder.read(sha, offset, MEDIA_CHUNK_BYTES) : null;
        if (!bytes) {
            // The disk lost it: say so to every device, and whichever still has the file sends it.
            const before = folder.usn();
            folder.transaction(() => {
                folder.putBlob({ ...blob, have: folder.partBytes(sha), done: 0 });
                folder.touchNames(sha, folder.nextUsn());
            });
            this.announce(userId, folder, before, null);
            throw new AccountError('not_found', 404);
        }
        return bytes;
    }

    /** Lets go of names no note uses. Their files stay for RELEASED_TTL_MS, or until space is needed. */
    release(userId: string, deviceId: string | null, raw: unknown): MediaReleaseReply {
        if (!Array.isArray(raw) || raw.length > MEDIA_CLAIM_BATCH || !raw.every(isValidMediaName)) throw invalid('Dosya listesi geçersiz.');
        const folder = this.folders.get(userId);
        const now = this.now();
        const before = folder.usn();
        const released = folder.transaction(() => {
            const gone: string[] = [];
            for (const name of raw as string[]) {
                const row = folder.name(name);
                if (!row || row.del || now - row.changed_at < RELEASE_GRACE_MS) continue;
                folder.putName(name, row.sha, gone.length > 0 ? folder.usn() : folder.nextUsn(), true, now);
                this.releaseIfUnused(folder, row.sha, now);
                gone.push(name);
            }
            return gone;
        });
        this.purge(folder);
        this.announce(userId, folder, before, deviceId);
        return { ...this.account(folder), released };
    }

    private releaseIfUnused(folder: MediaFolder, sha: string, now: number): void {
        const blob = folder.blob(sha);
        if (blob && folder.liveNames(sha) === 0) folder.putBlob({ ...blob, released_at: now });
    }

    /** Keeps the account's whole footprint within its quota: released files go first. */
    private makeRoom(folder: MediaFolder, bytes: number): void {
        if (folder.usedBytes() + bytes > this.quotaBytes) throw new AccountError('quota_exceeded', 507);
        let excess = folder.storedBytes() + bytes - this.quotaBytes;
        if (excess <= 0) return;
        for (const blob of folder.released()) {
            folder.removeBlob(blob.sha);
            excess -= blob.have;
            if (excess <= 0) return;
        }
    }

    private purge(folder: MediaFolder): number {
        const expired = folder.released(this.now() - RELEASED_TTL_MS);
        for (const blob of expired) folder.removeBlob(blob.sha);
        return expired.length;
    }

    /** Removes expired files of a few accounts per call, so upkeep never holds the server up. */
    sweep(accounts = 25): void {
        if (this.sweepQueue.length === 0) this.sweepQueue = this.folders.userIds();
        for (const userId of this.sweepQueue.splice(0, accounts)) {
            if (this.folders.has(userId)) this.purge(this.folders.get(userId));
        }
    }

    deleteUser(userId: string): void {
        this.folders.delete(userId);
        this.heads.delete(userId);
        this.log.info('[media] a deleted account’s files were removed');
    }

    /** Removes folders whose account is gone (the process stopped in the middle of a deletion). */
    sweepOrphans(exists: (userId: string) => boolean): void {
        for (const userId of this.folders.userIds()) {
            if (!exists(userId)) this.deleteUser(userId);
        }
    }
}
