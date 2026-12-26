import type { MediaFiles } from '../mediaFiles';
import { runMediaRound, type MediaTransport } from './mediaRun';
import { forgetLocalMedia, hasMediaDirty, isMediaUsed } from './mediaState';
import { captureAll, type SyncEnv } from './syncCapture';
import { getNumberMeta, syncTablesExist, type SyncDb } from './syncDb';
import { errorCode } from './syncRun';

/*
 * When media rounds run (docs/HESAP_SENKRON.md §17.3). They have their own loop and their own
 * status: however a transfer goes, notes and answers sync as before. A round starts after a note
 * round, when a file changes here, and when the server says another device's files changed.
 */

export interface MediaSyncStatus {
    /** Whether the server keeps files at all. */
    on: boolean;
    phase: 'idle' | 'syncing' | 'offline' | 'error';
    uploads: number;
    downloads: number;
    /** Files another device has named but not sent completely yet. */
    waiting: number;
    tooLarge: string[];
    /** Files that do not fit in the account's space. */
    noRoom: number;
    used: number | null;
    quota: number | null;
    maxFile: number | null;
    errorCode: string | null;
}

export const NO_MEDIA_STATUS: MediaSyncStatus = {
    on: false, phase: 'idle', uploads: 0, downloads: 0, waiting: 0, tooLarge: [], noRoom: 0, used: null, quota: null, maxFile: null, errorCode: null,
};

export interface MediaEngineDeps {
    env: SyncEnv;
    transport: MediaTransport;
    files: MediaFiles;
    flush: () => Promise<void>;
    onStatus: (status: MediaSyncStatus) => void;
    /** Notes here changed because their file got another name. */
    onNotesChanged: (noteIds: ReadonlySet<number>) => void;
    /** Whether the notes were just synced completely, so unused files may be let go. */
    notesSettled: () => boolean;
}

const FIRST_RETRY_MS = 10_000;
const MAX_RETRY_MS = 5 * 60_000;
/** Files are written in bursts (an import): looked at once the burst is over. */
const FILES_SETTLE_MS = 1_500;
/** How long a note push waits for the names of its new files. */
export const NAMES_BUDGET_MS = 3_000;
const CONNECTION_CODES = new Set(['offline', 'timeout', 'rate_limited']);

export class MediaEngine {
    private readonly deps: MediaEngineDeps;
    private stopped = false;
    private round: Promise<void> | null = null;
    private again = false;
    /** The last round left something undone, or none has run yet. */
    private unfinished = true;
    private retryMs = 0;
    private retryAt = 0;
    private timer: ReturnType<typeof setTimeout> | null = null;
    private filesTimer: ReturnType<typeof setTimeout> | null = null;
    /** Names the round itself is writing: not a change to look at. */
    private readonly ownWrites = new Set<string>();
    private readonly files: MediaFiles;
    private status: MediaSyncStatus = { ...NO_MEDIA_STATUS, on: true };

    constructor(deps: MediaEngineDeps) {
        this.deps = deps;
        const own = async (name: string, write: () => Promise<void>) => {
            this.ownWrites.add(name);
            try {
                await write();
            } finally {
                this.ownWrites.delete(name);
            }
        };
        const { files } = deps;
        this.files = {
            ...files,
            copy: (from, to) => own(to, () => files.copy(from, to)),
            remove: (name) => own(name, () => files.remove(name)),
            finishPart: (sha, name) => own(name, () => files.finishPart(sha, name)),
        };
    }

    private publish(patch: Partial<MediaSyncStatus>): void {
        this.status = { ...this.status, ...patch };
        if (!this.stopped) this.deps.onStatus(this.status);
    }

    stop(): void {
        this.stopped = true;
        for (const timer of [this.timer, this.filesTimer]) if (timer) clearTimeout(timer);
        this.timer = null;
        this.filesTimer = null;
    }

    /** The app came to the front or the learner asked: try again now, whatever failed before. */
    retryNow(): Promise<void> {
        this.unfinished = true;
        this.retryAt = 0;
        return this.start();
    }

    /** After a completed note round: runs when there is something new to look at. */
    afterNotes(): void {
        const waiting = this.unfinished && !this.round && Date.now() >= this.retryAt;
        // A connection is back when notes went through; other failures keep their own pace.
        if (hasMediaDirty(this.deps.env.db) || waiting || this.status.phase === 'offline') void this.start();
    }

    /** What the server's long poll said about the account's files. */
    remoteHead(head: number | undefined): void {
        if (head !== undefined && head !== getNumberMeta(this.deps.env.db, 'mediaUsn', 0)) void this.start();
    }

    /** Files were written or removed here by something other than a round. */
    filesChanged(names: readonly string[]): void {
        const { db } = this.deps.env;
        if (!names.some((name) => !this.ownWrites.has(name) && isMediaUsed(db, name))) return;
        if (this.filesTimer) clearTimeout(this.filesTimer);
        this.filesTimer = setTimeout(() => {
            this.filesTimer = null;
            void this.start();
        }, FILES_SETTLE_MS);
    }

    /**
     * Before notes are pushed: names their new files, so a name taken by another device is changed
     * before anyone sees the note. Never fails and never takes longer than its budget; a running
     * round does the same work already.
     */
    async nameNewFiles(): Promise<void> {
        const { env, transport, flush, onNotesChanged } = this.deps;
        if (this.stopped || this.round || this.status.phase === 'offline') return;
        await captureAll(env);
        // A round may have started, or sync stopped, between two steps of the capture.
        if (this.stopped || this.round || !hasMediaDirty(env.db)) return;
        const until = Date.now() + NAMES_BUDGET_MS;
        this.round = runMediaRound(env, transport, this.files, { transfer: false, flush, shouldStop: () => this.stopped || Date.now() > until })
            .then((result) => { if (result.renamed.size > 0) onNotesChanged(result.renamed); })
            .catch(() => undefined)
            .finally(() => this.finished());
        this.unfinished = true;
        let timer: ReturnType<typeof setTimeout> | null = null;
        await Promise.race([this.round, new Promise<void>((resolve) => { timer = setTimeout(resolve, NAMES_BUDGET_MS); })]);
        if (timer) clearTimeout(timer);
    }

    private start(): Promise<void> {
        if (this.stopped) return Promise.resolve();
        if (this.round) {
            this.again = true;
            return this.round;
        }
        if (this.timer) clearTimeout(this.timer);
        this.timer = null;
        this.round = this.run().finally(() => this.finished());
        return this.round;
    }

    private finished(): void {
        this.round = null;
        if (!this.again) return;
        this.again = false;
        void this.start();
    }

    private async run(): Promise<void> {
        const { env, transport, flush, onNotesChanged, notesSettled } = this.deps;
        this.again = false;
        this.publish({ phase: 'syncing' });
        try {
            const result = await runMediaRound(env, transport, this.files, {
                flush,
                release: notesSettled,
                shouldStop: () => this.stopped || this.again,
                onProgress: (progress) => this.publish(progress),
            });
            if (this.stopped) return;
            if (result.renamed.size > 0) onNotesChanged(result.renamed);
            const { uploads, downloads, waiting, tooLarge, noRoom, used, quota, maxFile } = result;
            this.unfinished = uploads > 0 || downloads > 0;
            if (result.errorCode) this.scheduleRetry();
            else this.retryMs = 0;
            this.publish({
                phase: result.errorCode ? 'error' : 'idle', uploads, downloads, waiting, tooLarge, noRoom, used, quota, maxFile, errorCode: result.errorCode,
            });
        } catch (error) {
            if (this.stopped) return;
            const code = errorCode(error);
            this.unfinished = true;
            this.scheduleRetry();
            this.publish({ phase: code && CONNECTION_CODES.has(code) ? 'offline' : 'error', errorCode: code ?? 'server_error' });
            if (!code) console.warn('[Sync] media round failed:', error);
        }
    }

    private scheduleRetry(): void {
        this.retryMs = Math.min(MAX_RETRY_MS, this.retryMs ? this.retryMs * 2 : FIRST_RETRY_MS);
        this.retryAt = Date.now() + this.retryMs;
        if (this.timer) clearTimeout(this.timer);
        this.timer = setTimeout(() => {
            this.timer = null;
            void this.start();
        }, this.retryMs);
    }
}

/** Forgets the hashes of files changed here, also while signed out, so the change is noticed later. */
export function noteFilesChanged(db: SyncDb, names: readonly string[]): void {
    if (syncTablesExist(db)) forgetLocalMedia(db, names);
}
