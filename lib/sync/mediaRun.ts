import { isCatalogMediaHash, isCatalogMediaName } from '../catalogMediaFiles';
import {
    MEDIA_CHUNK_BYTES,
    MEDIA_CLAIM_BATCH,
    type MediaAccount,
    type MediaClaim,
    type MediaClaimReply,
    type MediaClaimResult,
    type MediaListReply,
    type MediaPutReply,
    type MediaReleaseReply,
} from '../mediaContract';
import type { MediaFiles } from '../mediaFiles';
import { Sha256 } from '../sha256';
import { renamedMedia, renameOwnReferences, repeatRenames } from './mediaConflict';
import {
    forgetRemoteMedia,
    mediaRow,
    releasableMedia,
    scanMediaReferences,
    setLocalMedia,
    setRemoteMedia,
    startMediaScan,
    wantedMedia,
    type MediaRow,
} from './mediaState';
import { captureAll, type SyncEnv } from './syncCapture';
import { getMeta, getNumberMeta, inTransaction, setMeta } from './syncDb';
import { errorCode } from './syncRun';

/*
 * One media round (docs/HESAP_SENKRON.md §17.3): learn what the account holds, give a name to
 * every file the notes here use, send what it lacks, fetch what this device lacks, and let go of
 * what nothing uses. It runs beside the note sync and never holds it up. Every step is repeatable:
 * a round cut off anywhere leaves nothing half done that the next one would not finish.
 */

export interface MediaTransport {
    claim(files: MediaClaim[]): Promise<MediaClaimReply>;
    list(since: number, cursor: string | null): Promise<MediaListReply>;
    put(sha: string, offset: number, bytes: Uint8Array): Promise<MediaPutReply>;
    get(sha: string, offset: number): Promise<Uint8Array>;
    release(names: string[]): Promise<MediaReleaseReply>;
}

export interface MediaRoundOptions {
    /** False: only settle names, before the notes that use them are sent. */
    transfer?: boolean;
    /** Asked at the end: unused files may be let go, for the notes were just synced completely. */
    release?: () => boolean;
    /** Asked between files; true ends the round early, for a newer one. */
    shouldStop?: () => boolean;
    onProgress?: (progress: { uploads: number; downloads: number }) => void;
    /** Makes local writes durable (web) before a file that notes used to need is replaced. */
    flush?: () => Promise<void>;
    /** Lets the app draw between slices of work. */
    pause?: () => Promise<void>;
}

export interface MediaRoundResult {
    /** Files still to send or fetch after this round. */
    uploads: number;
    downloads: number;
    /** Files another device has named but not sent completely yet. */
    waiting: number;
    /** Names larger than the server takes. */
    tooLarge: string[];
    /** Files the account has no room for. */
    noRoom: number;
    used: number | null;
    quota: number | null;
    maxFile: number | null;
    /** Notes changed because their file got another name. */
    renamed: Set<number>;
    /** Why some files did not move, when the round itself went on. */
    errorCode: string | null;
}

const PARALLEL = 3;
/** Codes that concern the connection or the account, not one file: the round ends. */
const ROUND_ERRORS = new Set([
    'offline', 'timeout', 'rate_limited', 'unauthorized', 'device_unknown', 'server_error', 'format_too_old',
]);

const breathe = () => new Promise<void>((resolve) => { setTimeout(resolve, 0); });

/** The hash a file is known by, read in slices. Null when the file went away meanwhile. */
async function hashFile(files: MediaFiles, name: string, size: number, pause: () => Promise<void>): Promise<string | null> {
    const subtle = globalThis.crypto?.subtle;
    if (subtle) {
        const bytes = await files.read(name, 0, size);
        if (bytes?.length !== size) return null;
        const digest = new Uint8Array(await subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>));
        return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
    }
    const hasher = new Sha256();
    for (let offset = 0; offset < size;) {
        const bytes = await files.read(name, offset, Math.min(files.sliceBytes, size - offset));
        if (!bytes || bytes.length === 0) return null;
        hasher.update(bytes);
        offset += bytes.length;
        await pause();
    }
    return hasher.hex();
}

class MediaRound {
    private readonly env: SyncEnv;
    private readonly transport: MediaTransport;
    private readonly files: MediaFiles;
    private readonly options: MediaRoundOptions;
    private readonly pause: () => Promise<void>;
    private account: MediaAccount | null = null;
    private stored = new Set<string>();
    readonly result: MediaRoundResult = {
        uploads: 0, downloads: 0, waiting: 0, tooLarge: [], noRoom: 0, used: null, quota: null, maxFile: null, renamed: new Set(), errorCode: null,
    };

    constructor(env: SyncEnv, transport: MediaTransport, files: MediaFiles, options: MediaRoundOptions) {
        this.env = env;
        this.transport = transport;
        this.files = files;
        this.options = options;
        this.pause = options.pause ?? breathe;
    }

    private get db() {
        return this.env.db;
    }

    private stopped(): boolean {
        return this.options.shouldStop?.() === true;
    }

    private learn(reply: MediaAccount): void {
        this.account = { usn: reply.usn, epoch: reply.epoch, used: reply.used, quota: reply.quota, maxFile: reply.maxFile };
        Object.assign(this.result, { used: reply.used, quota: reply.quota, maxFile: reply.maxFile });
    }

    async scan(): Promise<void> {
        startMediaScan(this.db);
        // What was written a moment ago is captured first: the shadow says whose words they are.
        await captureAll(this.env);
        while (scanMediaReferences(this.db)) await this.pause();
        for (const id of repeatRenames(this.env)) this.result.renamed.add(id);
        while (scanMediaReferences(this.db)) { /* only what was just changed */ }
    }

    /** What changed on the account since the last round. */
    private async pullList(): Promise<void> {
        let since = getNumberMeta(this.db, 'mediaUsn', 0);
        let cursor: string | null = null;
        for (let page = 0; page < 10_000; page += 1) {
            const reply = await this.transport.list(since, cursor);
            this.learn(reply);
            const known = getMeta(this.db, 'mediaEpoch');
            if (known !== String(reply.epoch) || reply.usn < since) {
                // Another copy of the index: what it said before no longer holds.
                const first = known === null && since === 0;
                setMeta(this.db, 'mediaEpoch', String(reply.epoch));
                if (!first) {
                    forgetRemoteMedia(this.db);
                    since = 0;
                    cursor = null;
                    continue;
                }
            }
            inTransaction(this.db, 'sync_media_list', () => {
                for (const entry of reply.files) setRemoteMedia(this.db, entry);
            });
            if (reply.next) {
                cursor = reply.next;
                continue;
            }
            if (reply.usn !== since) setMeta(this.db, 'mediaUsn', String(reply.usn));
            return;
        }
    }

    /** Makes sure the hash of a file here is known. False when it takes no part in the sync. */
    private async identify(name: string, tooLargeAt: number): Promise<boolean> {
        const row = mediaRow(this.db, name);
        if (row?.hold === 'too_large' && Number(row.lsize) > tooLargeAt) return false;
        const size = await this.files.size(name);
        // An empty file has nothing to show; a name may also be left from an interrupted write.
        if (!size) return false;
        if (size > tooLargeAt) {
            setLocalMedia(this.db, name, null, size, 'too_large');
            return false;
        }
        const sha = await hashFile(this.files, name, size, this.pause);
        if (!sha) return false;
        setLocalMedia(this.db, name, sha, size);
        return true;
    }

    /** Gives this device's file under a taken name a new one, for the notes written here. */
    private async moveAside(name: string, sha: string, options: { everywhere?: boolean; keepOriginal?: boolean } = {}): Promise<void> {
        const renamed = renamedMedia(name, sha);
        const size = mediaRow(this.db, name)?.lsize ?? null;
        if (!this.stored.has(renamed)) {
            await this.files.copy(name, renamed);
            this.stored.add(renamed);
        }
        setLocalMedia(this.db, renamed, sha, size);
        for (const id of renameOwnReferences(this.env, name, renamed, options.everywhere)) this.result.renamed.add(id);
        while (scanMediaReferences(this.db)) { /* only what was just changed */ }
        if (options.keepOriginal) return;
        await this.options.flush?.();
        await this.files.remove(name);
        this.stored.delete(name);
        setLocalMedia(this.db, name, null, null);
    }

    /** Settles what every used name stands for: claims new names, renames files whose name is taken. */
    private async settleNames(): Promise<void> {
        // A rename adds a name that has to be claimed as well; a second pass takes it.
        for (let pass = 0; pass < 3; pass += 1) {
            const claims: MediaClaim[] = [];
            let moved = false;
            let looked = 0;
            for (const wanted of wantedMedia(this.db)) {
                looked += 1;
                if (looked % 500 === 0) await this.pause();
                if (this.stopped()) return;
                const { name } = wanted;
                let row: MediaRow | null = wanted;
                let here = this.stored.has(name);
                if (here && !row.lsha) {
                    here = await this.identify(name, this.result.maxFile ?? Number.MAX_SAFE_INTEGER);
                    row = mediaRow(this.db, name);
                }
                const live = Boolean(row?.rsha) && !row?.rdel;
                if (!here || !row?.lsha) {
                    // Let go of on the account while a note here still uses it: the file is kept
                    // there for a while, so asking for the name brings it back without the bytes.
                    if (row?.rsha && row.rdel && row.rsize) claims.push({ name, sha: row.rsha, size: row.rsize });
                    continue;
                }
                if (isCatalogMediaHash(row.lsha)) continue;
                if (isCatalogMediaName(name)) {
                    // The learner's own file under a name of the catalog's: another device may hold
                    // the catalog's picture there.
                    await this.moveAside(name, row.lsha, { everywhere: true, keepOriginal: true });
                    moved = true;
                } else if (live && row.rsha !== row.lsha) {
                    await this.moveAside(name, row.lsha);
                    moved = true;
                } else if (!live) {
                    claims.push({ name, sha: row.lsha, size: Number(row.lsize) });
                }
            }
            for (let start = 0; start < claims.length; start += MEDIA_CLAIM_BATCH) {
                if (this.stopped()) return;
                const reply = await this.transport.claim(claims.slice(start, start + MEDIA_CLAIM_BATCH));
                this.learn(reply);
                inTransaction(this.db, 'sync_media_claims', () => {
                    for (const file of reply.files) {
                        if (file.status === 'too_large' || file.status === 'full') {
                            const row = mediaRow(this.db, file.name);
                            if (row?.lsha) setLocalMedia(this.db, file.name, row.lsha, row.lsize, file.status);
                            continue;
                        }
                        setRemoteMedia(this.db, { name: file.name, sha: file.sha, size: file.size, ready: file.have >= file.size, del: false });
                        // Someone else took the name since the list was read: the next pass renames ours.
                        if (file.status === 'conflict') moved = true;
                    }
                });
            }
            if (!moved) return;
        }
    }

    /** The files to move, one entry per file however many names use it. */
    private plan(): { uploads: Map<string, string>; downloads: Map<string, string[]> } {
        const uploads = new Map<string, string>();
        const downloads = new Map<string, string[]>();
        const waiting = new Set<string>();
        const tooLarge: string[] = [];
        let noRoom = 0;
        for (const row of wantedMedia(this.db)) {
            const here = this.stored.has(row.name);
            if (here && row.hold === 'too_large') tooLarge.push(row.name);
            if (here && row.hold === 'full') noRoom += 1;
            if (!row.rsha || row.rdel) continue;
            if (here) {
                if (!row.rready && row.lsha === row.rsha) uploads.set(row.rsha, row.name);
            } else if (row.rready) {
                downloads.set(row.rsha, [...downloads.get(row.rsha) ?? [], row.name]);
            } else {
                waiting.add(row.rsha);
            }
        }
        this.result.tooLarge = tooLarge;
        this.result.noRoom = noRoom;
        if (noRoom > 0) this.result.errorCode = 'quota_exceeded';
        // A file this device holds under another name is not waited for.
        this.result.waiting = [...waiting].filter((sha) => !uploads.has(sha)).length;
        return { uploads, downloads };
    }

    /** How much of each file the account already holds: an interrupted one continues there. */
    private async claimUploads(uploads: ReadonlyMap<string, string>): Promise<Map<string, MediaClaimResult>> {
        const claims = [...uploads].map(([sha, name]) => ({ name, sha, size: Number(mediaRow(this.db, name)?.lsize ?? 0) }));
        const files = new Map<string, MediaClaimResult>();
        for (let start = 0; start < claims.length; start += MEDIA_CLAIM_BATCH) {
            const reply = await this.transport.claim(claims.slice(start, start + MEDIA_CLAIM_BATCH));
            this.learn(reply);
            for (const file of reply.files) if (file.status === 'ok') files.set(file.sha, file);
        }
        return files;
    }

    private async upload({ sha, name, size, have }: MediaClaimResult): Promise<void> {
        const account = this.account!;
        if (account.used + size - have > account.quota) throw Object.assign(new Error('quota_exceeded'), { code: 'quota_exceeded' });
        account.used += size - have;
        let offset = have;
        // Two devices may send the same file at once; the server says where to continue.
        for (let chunk = 0; offset < size; chunk += 1) {
            if (chunk > size / MEDIA_CHUNK_BYTES + 20) throw new Error('MEDIA_UPLOAD_STUCK');
            const bytes = await this.files.read(name, offset, Math.min(MEDIA_CHUNK_BYTES, size - offset));
            if (!bytes || bytes.length === 0) {
                // Removed or replaced while it was being sent: the next round looks at it again.
                setLocalMedia(this.db, name, null, null);
                return;
            }
            const reply = await this.transport.put(sha, offset, bytes);
            offset = reply.have;
            if (reply.ready) break;
            await this.pause();
        }
        this.db.runSync('UPDATE sync_media SET rready = 1 WHERE rsha = ?', sha);
    }

    private async download(sha: string, names: readonly string[]): Promise<void> {
        const size = Number(mediaRow(this.db, names[0])?.rsize ?? 0);
        const twin = this.db.getAllSync<{ name: string }>('SELECT name FROM sync_media WHERE lsha = ?', sha).find((row) => this.stored.has(row.name))?.name;
        let source = twin ?? null;
        if (!source) {
            let have = await this.files.partSize(sha);
            if (have > size) {
                await this.files.dropPart(sha);
                have = 0;
            }
            const hasher = new Sha256();
            for (let offset = 0; offset < have; offset += this.files.sliceBytes) {
                const bytes = await this.files.readPart(sha, offset, Math.min(this.files.sliceBytes, have - offset));
                if (bytes) hasher.update(bytes);
                await this.pause();
            }
            while (have < size) {
                const bytes = await this.transport.get(sha, have);
                if (bytes.length === 0 || have + bytes.length > size) break;
                for (let offset = 0; offset < bytes.length; offset += this.files.sliceBytes) {
                    const slice = bytes.subarray(offset, offset + this.files.sliceBytes);
                    await this.files.appendPart(sha, have, slice);
                    hasher.update(slice);
                    have += slice.length;
                    await this.pause();
                }
            }
            if (have !== size || hasher.hex() !== sha) {
                await this.files.dropPart(sha);
                throw Object.assign(new Error('media_corrupt'), { code: 'media_corrupt' });
            }
        }
        for (const name of names) {
            // The learner added a file under this name meanwhile: the next round settles the two.
            if (await this.files.size(name) !== null) continue;
            if (source) await this.files.copy(source, name);
            else await this.files.finishPart(sha, name);
            source ??= name;
            this.stored.add(name);
            setLocalMedia(this.db, name, sha, size);
        }
    }

    /** Runs the transfers, a few at a time. One file's trouble leaves the others going. */
    private async transfer(): Promise<void> {
        const { uploads: wanted, downloads } = this.plan();
        const uploads = await this.claimUploads(wanted);
        this.result.uploads = uploads.size;
        this.result.downloads = downloads.size;
        const report = () => this.options.onProgress?.({ uploads: this.result.uploads, downloads: this.result.downloads });
        report();
        const jobs = [
            ...[...downloads].map(([sha, names]) => ({ kind: 'downloads' as const, run: () => this.download(sha, names), name: names[0] })),
            ...[...uploads.values()].map((file) => ({ kind: 'uploads' as const, run: () => this.upload(file), name: file.name })),
        ];
        const blocked = new Set<string>();
        let fatal: unknown = null;
        const worker = async () => {
            for (let job = jobs.shift(); job && !fatal && !this.stopped(); job = jobs.shift()) {
                if (blocked.has(job.kind)) continue;
                try {
                    await job.run();
                    this.result[job.kind] -= 1;
                    report();
                } catch (error) {
                    const code = errorCode(error);
                    if (code && ROUND_ERRORS.has(code)) {
                        fatal ??= error;
                    } else if (code === 'quota_exceeded') {
                        this.result.noRoom += 1;
                        this.result.uploads -= 1;
                        this.result.errorCode = code;
                    } else if (code === 'storage_full') {
                        blocked.add('uploads');
                        this.result.errorCode = code;
                    } else if (code === 'not_found' && job.kind === 'downloads') {
                        // The server lost the file; whichever device still has it sends it again.
                        this.db.runSync('UPDATE sync_media SET rready = 0 WHERE name = ?', job.name);
                        this.result.downloads -= 1;
                        this.result.waiting += 1;
                    } else if (code) {
                        if (job.kind === 'uploads') setLocalMedia(this.db, job.name, null, null);
                        this.result.errorCode ??= code;
                    } else {
                        // This device could not store the file: most likely its space ran out.
                        console.warn('[Sync] a media file could not be stored:', error);
                        if (job.kind === 'downloads') blocked.add('downloads');
                        this.result.errorCode ??= 'device_storage';
                    }
                }
            }
        };
        await Promise.all(Array.from({ length: Math.min(PARALLEL, jobs.length) }, worker));
        if (fatal) throw fatal;
        if (downloads.size > 0 && this.result.downloads === 0) await this.files.clearParts().catch(() => undefined);
    }

    private async release(): Promise<void> {
        const names = releasableMedia(this.db);
        for (let start = 0; start < names.length; start += MEDIA_CLAIM_BATCH) {
            const reply = await this.transport.release(names.slice(start, start + MEDIA_CLAIM_BATCH));
            this.learn(reply);
            inTransaction(this.db, 'sync_media_release', () => {
                for (const name of reply.released) this.db.runSync('UPDATE sync_media SET rdel = 1 WHERE name = ?', name);
            });
        }
    }

    async run(): Promise<MediaRoundResult> {
        await this.scan();
        await this.pullList();
        this.stored = new Set(await this.files.list());
        await this.settleNames();
        if (this.options.transfer === false) return this.result;
        await this.transfer();
        if (!this.stopped() && this.options.release?.()) await this.release();
        if (this.account) Object.assign(this.result, { used: this.account.used });
        return this.result;
    }
}

export async function runMediaRound(
    env: SyncEnv,
    transport: MediaTransport,
    files: MediaFiles,
    options: MediaRoundOptions = {},
): Promise<MediaRoundResult> {
    return new MediaRound(env, transport, files, options).run();
}
