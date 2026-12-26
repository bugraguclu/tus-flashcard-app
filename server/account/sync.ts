import {
    HLC_SCALE,
    MAX_CLOCK_AHEAD_MS,
    SYNC_FORMAT,
    SYNC_PULL_PAGE,
    SYNC_WAIT_MS,
    compareVersion,
    isSyncKind,
    isValidGroupName,
    isValidObjectId,
    isValidStamp,
} from '../../lib/syncContract.ts';
import type {
    PullReply,
    PushObject,
    PushReply,
    SyncConflict,
    SyncDeviceInfo,
    SyncKind,
    SyncStateReply,
    WaitReply,
    WireGroup,
    WireObject,
} from '../../lib/syncContract.ts';
import { statfsSync } from 'node:fs';
import { setImmediate } from 'node:timers';
import { AccountError } from './errors.ts';
import type { Logger } from './mailer.ts';
import type { AccountStore } from './store.ts';
import type { CollectionDb, SyncCollections } from './syncStore.ts';

/*
 * The sync service (docs/HESAP_SENKRON.md §8). It keeps, for every group of every object, the
 * version with the larger (stamp, device) pair, and hands each device the objects that changed
 * since the change counter (`usn`) it last saw. It never reads the values it stores.
 */

/** Unfinished multi-part pushes are dropped after this long. */
const STAGED_TTL_MS = 60 * 60 * 1000;
/** A collection larger than this refuses further pushes (§12: per-account quota). */
export const DEFAULT_COLLECTION_QUOTA_BYTES = 512 * 1024 * 1024;
/** Pushes stop while the disk has less than this free: a full disk stops every account, not one. */
export const DEFAULT_SYNC_MIN_FREE_BYTES = 512 * 1024 * 1024;
/** Most objects one request may carry; the client sends far fewer per part. */
const MAX_OBJECTS_PER_PART = 50_000;
const MAX_PARTS = 2_000;
/** Most a multi-part push may stage before its final part; larger ones go in several pushes. */
export const MAX_BATCH_BYTES = 64 * 1024 * 1024;
/** Most groups one object may hold, and most bytes it may take as stored (§12 limits). */
export const MAX_GROUPS_PER_OBJECT = 2_000;
export const MAX_OBJECT_BYTES = 2 * 1024 * 1024;
/** A pull page ends after this many bytes of objects, even below SYNC_PULL_PAGE objects. */
export const PULL_PAGE_BYTES = 4 * 1024 * 1024;
const DEVICE_NAME_LIMIT = 60;
/** How long a merge may hold the thread before other requests get a turn. */
const SLICE_MS = 10;
const OBJECTS_PER_STEP = 32;
/** An app sends one request at a time; past this many waiting, an account is told to slow down. */
const MAX_QUEUED_PER_ACCOUNT = 8;

export interface SyncServiceDeps {
    accounts: AccountStore;
    collections: SyncCollections;
    now?: () => number;
    log: Logger;
    quotaBytes?: number;
    /** Pushes are refused while the disk has less than this free. */
    minFreeBytes?: number;
    /** Bytes free on the collections' disk (replaced in tests). */
    freeBytes?: () => number;
}

interface Waiter {
    since: number;
    deviceId: string;
    resolve: (reply: WaitReply) => void;
}

function invalid(message: string): AccountError {
    return new AccountError('invalid_input', 400, message);
}

function parseFields(raw: string): Record<string, WireGroup> {
    try {
        const parsed = JSON.parse(raw) as Record<string, WireGroup>;
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

function asObject(value: unknown): Record<string, unknown> | null {
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

/** Checks a pushed object's shape; returns it typed or throws `invalid_input`. */
export function validatePushObject(raw: unknown): PushObject {
    const object = asObject(raw);
    if (!object) throw invalid('Nesne biçimi geçersiz.');
    const { k, id, ident, f } = object;
    if (!isSyncKind(k)) throw invalid('Nesne türü geçersiz.');
    if (!isValidObjectId(id)) throw invalid('Nesne kimliği geçersiz.');
    if (ident !== null && ident !== undefined && (typeof ident !== 'string' || ident.length > 400)) throw invalid('Kimlik izi geçersiz.');
    const fields = asObject(f);
    if (!fields) throw invalid('Alan grupları geçersiz.');
    const groups: Record<string, [unknown, number]> = {};
    const entries = Object.entries(fields);
    if (entries.length > MAX_GROUPS_PER_OBJECT) throw new AccountError('payload_too_large', 413);
    for (const [name, group] of entries) {
        if (!isValidGroupName(name)) throw invalid('Alan grubu adı geçersiz.');
        if (!Array.isArray(group) || group.length < 2 || !isValidStamp(group[1])) throw invalid('Alan grubu geçersiz.');
        groups[name] = [group[0] === undefined ? null : group[0], group[1]];
    }
    return { k, id, ident: typeof ident === 'string' ? ident : null, f: groups };
}

export function validatePushObjects(raw: unknown): PushObject[] {
    if (!Array.isArray(raw)) throw invalid('Gönderim listesi geçersiz.');
    if (raw.length > MAX_OBJECTS_PER_PART) throw new AccountError('payload_too_large', 413);
    return raw.map(validatePushObject);
}

function cleanDeviceId(value: string | null): string {
    if (!value || !/^[A-Za-z0-9_-]{8,80}$/.test(value)) throw invalid('Cihaz kimliği geçersiz.');
    return value;
}

function parseCursor(value: string | null): [number, number] {
    if (!value) return [0, 0];
    const match = /^(\d{1,15}):(\d{1,15})$/.exec(value);
    if (!match) throw invalid('İmleç geçersiz.');
    return [Number(match[1]), Number(match[2])];
}

function parseSince(value: string | null): number {
    if (value === null || value === '') return 0;
    if (!/^\d{1,15}$/.test(value)) throw invalid('Sıra numarası geçersiz.');
    return Number(value);
}

export class SyncService {
    private readonly accounts: AccountStore;
    private readonly collections: SyncCollections;
    private readonly now: () => number;
    private readonly log: Logger;
    private readonly quotaBytes: number;
    private readonly minFreeBytes: number;
    private readonly freeBytes: () => number;
    private readonly waiters = new Map<string, Set<Waiter>>();
    /** Devices heard from since the last `flushSeen`, with when. */
    private readonly seen = new Map<string, { userId: string; deviceId: string; at: number }>();
    /** The last collection job of each account that has one running (`exclusive`). */
    private readonly queues = new Map<string, { last: Promise<unknown>; length: number }>();

    constructor(deps: SyncServiceDeps) {
        this.accounts = deps.accounts;
        this.collections = deps.collections;
        this.now = deps.now ?? Date.now;
        this.log = deps.log;
        this.quotaBytes = deps.quotaBytes ?? DEFAULT_COLLECTION_QUOTA_BYTES;
        this.minFreeBytes = deps.minFreeBytes ?? DEFAULT_SYNC_MIN_FREE_BYTES;
        this.freeBytes = deps.freeBytes ?? (() => {
            if (deps.collections.dir === ':memory:') return Number.POSITIVE_INFINITY;
            const disk = statfsSync(deps.collections.dir);
            return disk.bavail * disk.bsize;
        });
    }

    /** The device's number; registers it (with the client label as its name) on first sight. */
    state(userId: string, deviceIdHeader: string | null, clientLabel: string | null, format: number): SyncStateReply {
        if (!(format >= SYNC_FORMAT)) throw new AccountError('format_too_old', 426);
        const deviceId = cleanDeviceId(deviceIdHeader);
        const name = (clientLabel ?? '').slice(0, DEVICE_NAME_LIMIT) || 'Cihaz';
        const device = this.accounts.registerSyncDevice(userId, deviceId, name, this.now());
        return { ...this.collections.head(userId), dev: device.dev, now: this.now(), format: SYNC_FORMAT };
    }

    private deviceNumber(userId: string, deviceIdHeader: string | null): { deviceId: string; dev: number } {
        const deviceId = cleanDeviceId(deviceIdHeader);
        const device = this.accounts.findSyncDevice(userId, deviceId);
        if (!device) throw new AccountError('device_unknown', 409);
        this.seen.set(`${userId}:${deviceId}`, { userId, deviceId, at: this.now() });
        return { deviceId, dev: device.dev };
    }

    /**
     * Writes when each device was last heard from, all in one transaction: one disk flush a minute
     * for everybody instead of one per device.
     */
    flushSeen(): void {
        if (this.seen.size === 0) return;
        const seen = [...this.seen.values()];
        this.seen.clear();
        this.accounts.touchSyncDevices(seen);
    }

    /** Merges a push in one go. The HTTP layer uses `pushInSlices`. */
    push(userId: string, deviceIdHeader: string | null, body: Record<string, unknown>): PushReply {
        const steps = this.pushSteps(userId, deviceIdHeader, body);
        for (;;) {
            const step = steps.next();
            if (step.done) return step.value;
        }
    }

    /**
     * The same merge, letting other learners' requests run every few milliseconds: a first link of
     * years of reviews is seconds of work on this one thread. The merge is still one transaction,
     * and this account's other pushes and pulls wait for it (`exclusive`).
     */
    pushInSlices(userId: string, deviceIdHeader: string | null, body: Record<string, unknown>): Promise<PushReply> {
        return this.exclusive(userId, async () => {
            const steps = this.pushSteps(userId, deviceIdHeader, body);
            this.collections.pin(userId);
            try {
                let sliceEnds = performance.now() + SLICE_MS;
                for (;;) {
                    const step = steps.next();
                    if (step.done) return step.value;
                    if (performance.now() < sliceEnds) continue;
                    await new Promise<void>((resolve) => setImmediate(resolve));
                    sliceEnds = performance.now() + SLICE_MS;
                }
            } finally {
                this.collections.unpin(userId);
            }
        });
    }

    /** A pull that waits for this account's sliced merge, so it never reads half of one. */
    pullWhenFree(userId: string, deviceIdHeader: string | null, sinceParam: string | null, cursorParam: string | null): Promise<PullReply> {
        return this.exclusive(userId, async () => this.pull(userId, deviceIdHeader, sinceParam, cursorParam));
    }

    /** Runs one account's collection work strictly one after another; accounts do not wait for each other. */
    private async exclusive<T>(userId: string, work: () => Promise<T>): Promise<T> {
        const queue = this.queues.get(userId) ?? { last: Promise.resolve(), length: 0 };
        if (queue.length >= MAX_QUEUED_PER_ACCOUNT) throw new AccountError('rate_limited', 429, undefined, { retryAfter: 5 });
        const run = queue.length > 0 ? queue.last.then(work, work) : work();
        queue.last = run;
        queue.length += 1;
        this.queues.set(userId, queue);
        try {
            return await run;
        } finally {
            queue.length -= 1;
            if (queue.length === 0) this.queues.delete(userId);
        }
    }

    /** One push as resumable steps: each `yield` is a point where other requests may run. */
    private *pushSteps(userId: string, deviceIdHeader: string | null, body: Record<string, unknown>): Generator<void, PushReply> {
        const format = typeof body.format === 'number' ? body.format : 0;
        if (format < SYNC_FORMAT) throw new AccountError('format_too_old', 426);
        const { deviceId, dev } = this.deviceNumber(userId, deviceIdHeader);
        const objs = validatePushObjects(body.objs);
        const now = this.now();
        const limit = (now + MAX_CLOCK_AHEAD_MS) * HLC_SCALE;
        for (const obj of objs) {
            for (const group of Object.values(obj.f)) {
                if (group[1] > limit) throw new AccountError('clock_ahead', 409, undefined, { retryAfter: 0 });
            }
        }
        const db = this.collections.get(userId);
        db.purgeStaged(now - STAGED_TTL_MS);

        const batch = asObject(body.batch);
        let batchId: string | null = null;
        let parts: number[] = [];
        if (batch) {
            batchId = typeof batch.id === 'string' && /^[A-Za-z0-9_-]{8,80}$/.test(batch.id) ? batch.id : null;
            const part = typeof batch.part === 'number' && Number.isInteger(batch.part) && batch.part >= 0 && batch.part < MAX_PARTS
                ? batch.part
                : null;
            if (batchId === null || part === null) throw invalid('Parça bilgisi geçersiz.');
            if (batch.final !== true) {
                this.assertQuota(userId);
                const body = JSON.stringify(objs);
                if (db.stagedBytes(batchId) + body.length > MAX_BATCH_BYTES) {
                    db.dropBatch(batchId);
                    throw new AccountError('payload_too_large', 413);
                }
                db.stagePart(batchId, part, body, now);
                return { usn: db.usn(), now, staged: true, ownUsn: null, win: [], conflicts: [], epoch: db.epoch() };
            }
            parts = db.stagedParts(batchId);
            // Every part before the final one must have arrived, or the batch is sent again.
            if (parts.length !== part || parts.some((stored, index) => stored !== index)) {
                db.dropBatch(batchId);
                throw new AccountError('batch_expired', 409);
            }
        }
        this.assertQuota(userId);

        const reply: PushReply = { usn: db.usn(), now, ownUsn: null, win: [], conflicts: [] };
        db.begin();
        try {
            // One part at a time in memory, however large the batch is.
            for (const part of parts) {
                yield* this.mergeSteps(db, validatePushObjects(JSON.parse(db.stagedBody(batchId as string, part))), dev, reply);
            }
            yield* this.mergeSteps(db, objs, dev, reply);
            if (reply.ownUsn !== null) db.setUsn(reply.usn);
            if (batchId) db.dropBatch(batchId);
            db.commit();
        } catch (error) {
            db.rollback();
            if (!db.isOpen) throw new AccountError('unauthorized', 401);
            if (batchId) db.dropBatch(batchId);
            throw error;
        }
        const epoch = db.epoch();
        this.collections.setHead(userId, { usn: reply.usn, epoch });
        if (reply.ownUsn !== null) this.wake(userId, reply.usn, deviceId);
        // A large batch leaves a large write-ahead log behind; fold it back in at once.
        if (batchId) db.checkpoint();
        return { ...reply, epoch };
    }

    private assertQuota(userId: string): void {
        if (this.freeBytes() < this.minFreeBytes) throw new AccountError('storage_full', 507);
        if (this.collections.bytes(userId) > this.quotaBytes) throw new AccountError('quota_exceeded', 507);
    }

    /** Merges `objs` into the open transaction, adding what lost and what clashed to `reply`. */
    private *mergeSteps(db: CollectionDb, objs: PushObject[], dev: number, reply: PushReply): Generator<void, void> {
        for (let index = 0; index < objs.length; index += 1) {
            if (index % OBJECTS_PER_STEP === 0) yield;
            const obj = objs[index];
            const stored = db.get(obj.k, obj.id);
            if (stored && stored.ident !== null && obj.ident !== null && stored.ident !== obj.ident) {
                reply.conflicts.push({ k: obj.k, id: obj.id, ident: stored.ident, f: parseFields(stored.fields) });
                continue;
            }
            const fields = stored ? parseFields(stored.fields) : {};
            const lost: Record<string, WireGroup> = {};
            let changed = !stored;
            for (const [name, [value, hlc]] of Object.entries(obj.f)) {
                const current = Object.prototype.hasOwnProperty.call(fields, name) ? fields[name] : undefined;
                const order = current ? compareVersion(hlc, dev, current[1], current[2]) : 1;
                if (order > 0) {
                    fields[name] = [value, hlc, dev];
                    changed = true;
                } else if (order < 0 && current) {
                    lost[name] = current;
                } else if (order === 0 && current && process.env.SYNC_STRICT_SERVER && JSON.stringify(current[0]) !== JSON.stringify(value)) {
                    throw new Error(`same version, different value: ${obj.k}/${obj.id}/${name} ${hlc}:${dev} ${JSON.stringify(current[0])} vs ${JSON.stringify(value)}`);
                }
            }
            const ident = stored?.ident ?? obj.ident;
            if (changed || (stored && stored.ident === null && ident !== null)) {
                const json = JSON.stringify(fields);
                // Refused as a whole (the transaction rolls back), so nothing is half-applied.
                if (json.length > MAX_OBJECT_BYTES || Object.keys(fields).length > MAX_GROUPS_PER_OBJECT) {
                    throw new AccountError('payload_too_large', 413);
                }
                if (reply.ownUsn === null || reply.ownUsn === undefined) {
                    reply.usn += 1;
                    reply.ownUsn = reply.usn;
                }
                db.put(obj.k, obj.id, ident, reply.ownUsn, json);
            }
            if (Object.keys(lost).length > 0) reply.win.push({ k: obj.k, id: obj.id, ident, f: lost });
        }
    }

    pull(userId: string, deviceIdHeader: string | null, sinceParam: string | null, cursorParam: string | null): PullReply {
        this.deviceNumber(userId, deviceIdHeader);
        const since = parseSince(sinceParam);
        const [afterUsn, afterRowid] = parseCursor(cursorParam);
        const db = this.collections.get(userId);
        const usn = db.usn();
        const rows = db.page(since, afterUsn, afterRowid, SYNC_PULL_PAGE + 1);
        let more = rows.length > SYNC_PULL_PAGE;
        let page = more ? rows.slice(0, SYNC_PULL_PAGE) : rows;
        // Big objects end a page early, so one reply stays a few MB whatever the collection holds.
        let bytes = 0;
        for (let index = 0; index < page.length; index += 1) {
            bytes += page[index].fields.length + page[index].id.length + 64;
            if (bytes > PULL_PAGE_BYTES && index > 0) {
                page = page.slice(0, index);
                more = true;
                break;
            }
        }
        const last = page[page.length - 1];
        return {
            objs: page.map((row) => ({ k: row.kind as SyncKind, id: row.id, ident: row.ident, f: parseFields(row.fields) })),
            usn,
            next: more && last ? `${last.usn}:${last.rowid}` : null,
            now: this.now(),
            epoch: db.epoch(),
        };
    }

    /** Answers as soon as another device changes the account, or after SYNC_WAIT_MS. */
    wait(userId: string, deviceIdHeader: string | null, sinceParam: string | null, signal?: AbortSignal): Promise<WaitReply> {
        const { deviceId } = this.deviceNumber(userId, deviceIdHeader);
        const since = parseSince(sinceParam);
        const { usn, epoch } = this.collections.head(userId);
        // `usn < since` means the collection was rolled back (a restore): the device must look now.
        if (usn !== since) return Promise.resolve({ usn, now: this.now(), changed: true, epoch });
        return new Promise((resolve) => {
            let set = this.waiters.get(userId);
            if (!set) {
                set = new Set();
                this.waiters.set(userId, set);
            }
            const waiters = set;
            let timer: ReturnType<typeof setTimeout> | null = null;
            const finish = (reply: WaitReply) => {
                if (timer) clearTimeout(timer);
                waiters.delete(waiter);
                if (waiters.size === 0) this.waiters.delete(userId);
                signal?.removeEventListener('abort', onAbort);
                resolve(reply);
            };
            const waiter: Waiter = { since, deviceId, resolve: finish };
            // Runs outside any request: a failure to reopen the file (disk full, I/O error) must
            // answer this poll, not take the process down.
            const settle = () => {
                try {
                    finish({ usn: this.collections.head(userId).usn, now: this.now(), changed: false, epoch });
                } catch (error) {
                    this.log.error('[sync] a long poll could not read its collection', error);
                    finish({ usn: since, now: this.now(), changed: false, epoch });
                }
            };
            const onAbort = settle;
            timer = setTimeout(settle, SYNC_WAIT_MS);
            (timer as { unref?: () => void }).unref?.();
            signal?.addEventListener('abort', onAbort, { once: true });
            waiters.add(waiter);
        });
    }

    /** Wakes the account's long polls, except those of the device whose push caused the change. */
    private wake(userId: string, usn: number, pushingDeviceId: string): void {
        const set = this.waiters.get(userId);
        if (!set) return;
        for (const waiter of [...set]) {
            if (waiter.deviceId === pushingDeviceId) continue;
            if (usn > waiter.since) waiter.resolve({ usn, now: this.now(), changed: true, epoch: this.collections.head(userId).epoch });
        }
    }

    /**
     * Ends the account's long polls, except those of the device that made the change: something
     * beside the collection changed (its media), and the HTTP layer's answer says what.
     */
    nudge(userId: string, deviceId: string | null): void {
        for (const waiter of [...this.waiters.get(userId) ?? []]) {
            if (waiter.deviceId !== deviceId) waiter.resolve({ usn: waiter.since, now: this.now(), changed: false });
        }
    }

    devices(userId: string, deviceIdHeader: string | null): { devices: SyncDeviceInfo[] } {
        const current = deviceIdHeader ?? '';
        this.flushSeen();
        return {
            devices: this.accounts.listSyncDevices(userId).map((device) => ({
                dev: device.dev,
                name: device.name,
                platform: '',
                lastSeenAt: new Date(device.lastSeenAt).toISOString(),
                current: device.deviceId === current,
            })),
        };
    }

    removeDevice(userId: string, dev: number): Record<string, never> {
        if (!Number.isInteger(dev) || dev <= 0) throw invalid('Cihaz numarası geçersiz.');
        if (this.accounts.removeSyncDevice(userId, dev) === 0) throw new AccountError('not_found', 404);
        return {};
    }

    /** Drops the account's synced collection (account deletion). */
    deleteUser(userId: string): void {
        this.collections.delete(userId);
        const set = this.waiters.get(userId);
        if (set) for (const waiter of [...set]) waiter.resolve({ usn: 0, now: this.now(), changed: false });
        this.log.info('[sync] a deleted account’s collection was removed');
    }

    /** Answers every pending long poll at once (shutdown): each device simply polls again. */
    releaseWaiters(): void {
        for (const set of [...this.waiters.values()]) {
            for (const waiter of [...set]) waiter.resolve({ usn: waiter.since, now: this.now(), changed: false });
        }
    }

    /** Pending long polls (for the shutdown path and tests). */
    waitingCount(): number {
        let total = 0;
        for (const set of this.waiters.values()) total += set.size;
        return total;
    }
}
