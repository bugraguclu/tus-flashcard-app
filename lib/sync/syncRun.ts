import {
    SYNC_FORMAT,
    SYNC_BATCH_PARTS,
    SYNC_PART_BYTES,
    type PullReply,
    type PushReply,
    type PushRequest,
    type SyncKind,
    type SyncStateReply,
    type WaitReply,
    type WireObject,
} from '../syncContract';
import { applyRemote, countDeletions, emptySummary, sortByKind, type ApplySummary } from './syncApply';
import {
    acknowledge,
    captureAll,
    captureNow,
    dropShadow,
    markEverything,
    readOutboxPart,
    readShadow,
    type OutboxEntry,
    type OutboxPosition,
    type SyncEnv,
} from './syncCapture';
import { getMeta, getNumberMeta, inTransaction, setDeviceNumber, setMeta, withGuard } from './syncDb';
import { holdOversized, pushAround } from './syncHeld';
import { STEP_MS, pauseForApp, stepClock } from './syncPause';
import { reidLocalObject } from './syncReid';

/*
 * One sync round (docs/HESAP_SENKRON.md §8.3): capture → push → pull → apply. Network-agnostic:
 * the app passes an HTTP transport (lib/sync/syncApi.ts), the tests the server's service itself.
 */

export interface SyncTransport {
    state(): Promise<SyncStateReply>;
    push(body: PushRequest): Promise<PushReply>;
    pull(since: number, cursor: string | null): Promise<PullReply>;
    wait(since: number, signal?: AbortSignal): Promise<WaitReply>;
}

export interface RoundHooks {
    /** Called once before applying a page with a large wave of deletions (a restore elsewhere). */
    beforeLargeDeletion?: (counts: { objects: number; answers: number }) => Promise<void>;
    now?: () => number;
    /** Tests: applies at most this many incoming objects per step. */
    objectsPerStep?: number;
    /** True once this round belongs to the past: signed out, sync turned off, another account. */
    cancelled?: () => boolean;
}

/** The round was cancelled (`RoundHooks.cancelled`); like a lost connection, nothing is half-done. */
export class SyncCancelledError extends Error {}

export interface RoundResult {
    summary: ApplySummary;
    pushed: number;
    pulled: number;
    usn: number;
}

/** A wave this large is backed up first (§7.6). */
export const LARGE_DELETION = { objects: 1_000, answers: 100 };

export function errorCode(error: unknown): string | null {
    const code = (error as { code?: unknown } | null)?.code;
    return typeof code === 'string' ? code : null;
}

function randomId(): string {
    const bytes = new Uint8Array(12);
    if (typeof globalThis.crypto?.getRandomValues === 'function') globalThis.crypto.getRandomValues(bytes);
    else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Whether the server's collection is no longer the one this device synced with: its epoch changed
 * (replaced, or restored from a backup copy) or its change counter went below what this device has
 * already seen. Records the first epoch the device meets.
 */
export function serverWentBack(env: SyncEnv, epoch: number | undefined, usn: number): boolean {
    const since = getNumberMeta(env.db, 'since', 0);
    if (epoch === undefined) return usn < since;
    const known = getMeta(env.db, 'epoch');
    if (!known) {
        setMeta(env.db, 'epoch', String(epoch));
        return usn < since;
    }
    return known !== String(epoch) || usn < since;
}

/**
 * After the server went back in time (§8.5): pull the whole collection again and queue every
 * group this device holds with the stamp it already carries. Nothing local is dropped or made
 * newer; the server simply regains what its copy lacks, and every device converges again.
 */
export function resyncAfterServerRollback(env: SyncEnv, epoch: number | undefined): void {
    const { db } = env;
    inTransaction(db, 'sync_rollback', () => {
        if (epoch !== undefined) setMeta(db, 'epoch', String(epoch));
        setMeta(db, 'since', '0');
        db.runSync("DELETE FROM sync_meta WHERE k = 'cursor'");
        // The resend starts once the whole copy is pulled (applying a page captures what is marked).
        setMeta(db, 'resendPending', '1');
    });
}

/** Queues the resend once the pull after a server rollback has finished. */
function startPendingResend(env: SyncEnv): void {
    const { db } = env;
    if (getMeta(db, 'resendPending') !== '1') return;
    inTransaction(db, 'sync_resend', () => {
        setMeta(db, 'resendScan', '1');
        db.runSync("DELETE FROM sync_meta WHERE k = 'resendPending'");
    });
    markEverything(db);
}

/** Re-stamps every waiting group after the server said this device's clock ran ahead (§6.1). */
function restampOutbox(env: SyncEnv, serverNow: number): void {
    const { db } = env;
    env.clock.resetAfterClockAhead(serverNow);
    inTransaction(db, 'sync_restamp', () => {
        const rows = db.getAllSync<{ kind: string; id: string; grp: string }>('SELECT kind, id, grp FROM sync_out ORDER BY rowid');
        for (const row of rows) {
            const stamp = env.clock.tick();
            db.runSync('UPDATE sync_out SET hlc = ? WHERE kind = ? AND id = ? AND grp = ?', stamp, row.kind, row.id, row.grp);
            const shadow = readShadow(db, row.kind as never, row.id);
            if (shadow?.f[row.grp]) {
                shadow.f[row.grp] = [shadow.f[row.grp][0], stamp, env.dev];
                db.runSync('UPDATE sync_shadow SET f = ? WHERE kind = ? AND id = ?', JSON.stringify(shadow.f), row.kind, row.id);
            }
        }
        env.clock.save();
    });
}

/** Everything a step of a round needs. */
interface Round {
    env: SyncEnv;
    transport: SyncTransport;
    summary: ApplySummary;
    hooks: RoundHooks;
    now: () => number;
    /** Throws once the round is cancelled; called after everything that waits. */
    check: () => void;
}

/**
 * Captures what the learner wrote while the answer was on its way, right before that answer is
 * applied: compared with an older shadow, their change would lose to one made before it.
 */
async function captureBeforeApply(round: Round): Promise<void> {
    await captureAll(round.env, round.check);
    // Nothing can run between this and the caller's next line.
    captureNow(round.env);
}

/** What cards and notes refer to. These are few, and the repairs judge them together. */
const STRUCTURE: ReadonlySet<SyncKind> = new Set<SyncKind>(['ntype', 'preset', 'cpreset', 'deck', 'cdeck']);

/**
 * Applies incoming objects in steps of a few frames with a pause between them, as if the server
 * had sent them in smaller pages. Each step is one finished transaction with its repairs, and a
 * round that stops halfway gets the same page again. Note types, presets and decks go in one step,
 * so a deck deleted and another made under its name are never seen apart.
 */
async function applyInSteps(round: Round, objects: readonly WireObject[]): Promise<void> {
    const sorted = sortByKind(objects);
    const structure = sorted.findIndex((object) => !STRUCTURE.has(object.k));
    let size = round.hooks.objectsPerStep ?? 100;
    for (let from = 0; from < sorted.length;) {
        const to = Math.max(from + size, from === 0 ? (structure < 0 ? sorted.length : structure) : 0);
        await captureBeforeApply(round);
        const started = stepClock();
        applyRemote(round.env, sorted.slice(from, to), round.summary);
        const took = Math.max(1, stepClock() - started);
        size = round.hooks.objectsPerStep ?? Math.min(1_000, Math.max(50, Math.round(((to - from) * 2 * STEP_MS) / took)));
        from = to;
        if (from < sorted.length) {
            await pauseForApp();
            round.check();
        }
    }
}

/** Takes in the server's answer to one merged batch: objects that lost, and id conflicts. */
async function applyPushAnswer(round: Round, reply: PushReply): Promise<void> {
    if (reply.conflicts.length === 0 && reply.win.length === 0) return;
    const { env, summary } = round;
    const { db } = env;
    await captureBeforeApply(round);
    // Objects the server holds under the same id are someone else's: move ours, take theirs.
    if (reply.conflicts.length > 0) {
        withGuard(db, () => inTransaction(db, 'sync_conflicts', () => {
            for (const conflict of reply.conflicts) {
                const shadow = readShadow(db, conflict.k, conflict.id);
                if (shadow?.lid) reidLocalObject(env, conflict.k, shadow.lid);
                dropShadow(db, conflict.k, conflict.id);
                summary.reIdentified += 1;
            }
        }));
        applyRemote(env, reply.conflicts.map((conflict) => ({ k: conflict.k, id: conflict.id, ident: conflict.ident, f: conflict.f })), summary);
    }
    if (reply.win.length > 0) await applyInSteps(round, reply.win);
}

const ACK_ROWS = 1_000;

/** Forgets a merged batch. Interrupted half-way, the rest is sent again and changes nothing. */
async function acknowledgeBatch({ env, check }: Round, sent: readonly OutboxEntry[][]): Promise<void> {
    for (const entries of sent) {
        for (let start = 0; start < entries.length; start += ACK_ROWS) {
            if (start > 0) {
                await pauseForApp();
                check();
            }
            const chunk = entries.slice(start, start + ACK_ROWS);
            acknowledge(env.db, chunk);
            for (const entry of chunk) env.clock.accepted(entry.hlc);
        }
    }
    env.clock.save();
}

async function pushOutbox(round: Round): Promise<number> {
    const { env, transport, now, check } = round;
    const { db } = env;
    holdOversized(db);
    // A very large outbox (a first link of years of reviews) goes as several batches, each merged
    // at once, acknowledged and answered on its own, within the server's limit on what one batch
    // may stage.
    let position: OutboxPosition | null = null;
    let reply: PushReply | null = null;
    let batches = 0;
    let pushed = 0;
    do {
        let part = readOutboxPart(db, SYNC_PART_BYTES, position);
        if (part.objs.length === 0) break;
        const batchId = part.next ? randomId() : null;
        const sent: OutboxEntry[][] = [];
        for (let index = 0; ; index += 1) {
            const final = part.next === null || index === SYNC_BATCH_PARTS - 1;
            const sentAt = now();
            reply = await transport.push({
                format: SYNC_FORMAT,
                objs: part.objs,
                ...(batchId ? { batch: { id: batchId, part: index, final } } : {}),
            });
            check();
            env.clock.calibrate(reply.now, sentAt, now());
            sent.push(part.entries);
            pushed += part.entries.length;
            position = part.next;
            if (final) break;
            part = readOutboxPart(db, SYNC_PART_BYTES, position);
        }
        batches += 1;
        await acknowledgeBatch(round, sent);
        await applyPushAnswer(round, reply);
    } while (position);
    if (!reply) return 0;

    // Nobody else wrote in between: this device has everything up to its own push. (Not after
    // several batches, nor when the server is another copy now: the pull that follows notices.)
    const since = getNumberMeta(db, 'since', 0);
    const sameCopy = reply.epoch === undefined || getMeta(db, 'epoch') === String(reply.epoch);
    if (batches === 1 && sameCopy && reply.ownUsn !== null && reply.ownUsn !== undefined && reply.ownUsn === since + 1 && !getMeta(db, 'cursor')) {
        setMeta(db, 'since', String(reply.ownUsn));
    }
    return pushed;
}

/** After the server refused a push as too large: each part on its own, around the object at fault. */
async function pushAroundOversized(round: Round): Promise<number> {
    const { env, transport, now, check } = round;
    let position: OutboxPosition | null = null;
    let pushed = 0;
    do {
        const part = readOutboxPart(env.db, SYNC_PART_BYTES, position);
        pushed += await pushAround(env.db, part.objs, part.entries, async (objs, sent) => {
            const sentAt = now();
            const reply = await transport.push({ format: SYNC_FORMAT, objs });
            check();
            env.clock.calibrate(reply.now, sentAt, now());
            await acknowledgeBatch(round, [sent]);
            await applyPushAnswer(round, reply);
        }, (error) => errorCode(error) === 'payload_too_large');
        position = part.next;
    } while (position);
    return pushed;
}

async function pushWithRecovery(round: Round): Promise<number> {
    const { env, transport, check } = round;
    for (let attempt = 0; ; attempt += 1) {
        try {
            return await pushOutbox(round);
        } catch (error) {
            const code = errorCode(error);
            if (attempt >= 2) throw error;
            if (code === 'clock_ahead') {
                const state = await transport.state();
                check();
                restampOutbox(env, state.now);
                continue;
            }
            if (code === 'batch_expired') continue;
            if (code === 'payload_too_large') return await pushAroundOversized(round);
            if (code === 'device_unknown') {
                const state = await transport.state();
                check();
                env.dev = state.dev;
                setDeviceNumber(env.db, state.dev);
                continue;
            }
            throw error;
        }
    }
}

async function pullAll(round: Round): Promise<{ pulled: number; usn: number }> {
    const { env, transport, summary, hooks, check } = round;
    const { db } = env;
    let since = getNumberMeta(db, 'since', 0);
    let cursor = getMeta(db, 'cursor');
    let pulled = 0;
    let warned = false;
    let restarted = false;
    for (let page = 0; page < 100_000; page += 1) {
        const reply = await transport.pull(since, cursor);
        check();
        if (!restarted && serverWentBack(env, reply.epoch, reply.usn)) {
            restarted = true;
            resyncAfterServerRollback(env, reply.epoch);
            summary.serverRollback = true;
            since = 0;
            cursor = null;
            continue;
        }
        if (!warned && hooks.beforeLargeDeletion) {
            const counts = countDeletions(reply.objs);
            if (counts.objects >= LARGE_DELETION.objects || counts.answers >= LARGE_DELETION.answers) {
                warned = true;
                await hooks.beforeLargeDeletion(counts);
                check();
            }
        }
        if (reply.objs.length > 0) {
            await applyInSteps(round, reply.objs);
        }
        pulled += reply.objs.length;
        if (reply.next) {
            cursor = reply.next;
            setMeta(db, 'cursor', cursor);
            continue;
        }
        since = Math.max(since, reply.usn);
        setMeta(db, 'since', String(since));
        db.runSync("DELETE FROM sync_meta WHERE k = 'cursor'");
        return { pulled, usn: since };
    }
    return { pulled, usn: since };
}

/**
 * A full round. Pending changes go first, so the server's answer can correct them at once; then
 * everything other devices wrote is pulled. Repairs made while applying are pushed in the same
 * round.
 */
export async function runSyncRound(env: SyncEnv, transport: SyncTransport, hooks: RoundHooks = {}): Promise<RoundResult> {
    const summary = emptySummary();
    const check = () => {
        if (hooks.cancelled?.()) throw new SyncCancelledError('The sync round was cancelled');
    };
    const round: Round = { env, transport, summary, hooks, now: hooks.now ?? Date.now, check };
    await captureAll(env, check);
    let pushed = await pushWithRecovery(round);
    const { pulled, usn } = await pullAll(round);
    startPendingResend(env);
    // What waited for something local (the catalog installed since, a note written here) is tried
    // again even when nothing new came in.
    if (env.db.getFirstSync('SELECT 1 AS x FROM sync_parked LIMIT 1')) {
        await captureBeforeApply(round);
        applyRemote(env, [], summary);
    }
    for (let again = 0; again < 3; again += 1) {
        await captureAll(env, check);
        const more = await pushWithRecovery(round);
        if (more === 0) break;
        pushed += more;
    }
    summary.parked = Number(env.db.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM sync_parked')?.n ?? 0);
    return { summary, pushed, pulled, usn: Math.max(usn, getNumberMeta(env.db, 'since', 0)) };
}
