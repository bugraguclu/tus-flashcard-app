// Two (or more) devices against one in-process sync server, each with its own real SQLite
// collection, running the app's own lib/ code (docs/HESAP_SENKRON.md §9.1: "the real bar is the
// same invariants on two sql.js clients with the real lib/ code").
import { join } from 'node:path';
import { SYNC_MAX_BODY_BYTES } from '../lib/syncContract';
import type { SqlJsStatic } from 'sql.js';
import { AccountStore } from '../server/account/store.ts';
import { SyncService } from '../server/account/sync.ts';
import { SyncCollections } from '../server/account/syncStore.ts';
import { SYNC_FORMAT, type PullReply, type PushReply, type PushRequest, type SyncStateReply, type WaitReply } from '../lib/syncContract';
import { SyncClock } from '../lib/sync/syncClock';
import { createEnv, markEverything, type SyncEnv } from '../lib/sync/syncCapture';
import { ensureSyncTables, installCaptureTriggers, setMeta } from '../lib/sync/syncDb';
import { runSyncRound, type RoundResult, type SyncTransport } from '../lib/sync/syncRun';
import { createAppDb, type SyncDb } from './sqljsHarness';

export interface DbHolder {
    db: any;
}

export class TransportError extends Error {
    readonly code: string;
    constructor(code: string) {
        super(code);
        this.code = code;
    }
}

export interface Faults {
    /** Probability a request is lost before the server sees it. */
    dropRequest: number;
    /** Probability the server's answer is lost after it acted. */
    dropReply: number;
    random: () => number;
}

const SILENT = { info: () => undefined, warn: () => undefined, error: () => undefined };

export class SyncWorld {
    readonly accountsPath: string;
    readonly accounts: AccountStore;
    readonly collections: SyncCollections;
    readonly service: SyncService;
    readonly userId = 'user0000000001';
    serverNow: () => number = () => Date.now();

    /** `dir`: keep the server's collections as files there (to back them up and restore them). */
    constructor(dir = ':memory:') {
        this.accountsPath = dir === ':memory:' ? dir : join(dir, '..', 'accounts.sqlite');
        this.accounts = new AccountStore(this.accountsPath);
        this.collections = new SyncCollections(dir);
        this.service = new SyncService({ accounts: this.accounts, collections: this.collections, log: SILENT, now: () => this.serverNow() });
        const now = Date.now();
        this.accounts.insertUser({
            id: this.userId, email: 'a@example.com', name: 'A', passwordHash: '', emailVerifiedAt: now,
            createdAt: now, updatedAt: now, googleSub: null, appleSub: null,
        });
    }

    /** What the server holds, as plain data. */
    serverObjects(): Array<{ k: string; id: string; f: Record<string, [unknown, number, number]> }> {
        const all: Array<{ k: string; id: string; f: Record<string, [unknown, number, number]> }> = [];
        const device = 'inspector-device-01';
        this.service.state(this.userId, device, 'inspector', SYNC_FORMAT);
        let cursor: string | null = null;
        do {
            const page: PullReply = this.service.pull(this.userId, device, '0', cursor);
            all.push(...page.objs.map((obj) => ({ k: obj.k, id: obj.id, f: obj.f as never })));
            cursor = page.next;
        } while (cursor);
        return all;
    }
}

export class TestClient {
    readonly name: string;
    readonly db: SyncDb;
    env!: SyncEnv;
    readonly deviceId: string;
    online = true;
    faults: Faults | null = null;
    /** Runs after the server answered and before the device reads it: the learner keeps working. */
    inFlight: (() => void) | null = null;
    /** How many incoming objects one step applies; the app's own pace when not set. */
    objectsPerStep: number | undefined = undefined;
    /** Local clock skew in ms (the device's wall clock minus the true time). */
    skewMs = 0;
    private readonly world: SyncWorld;
    private readonly holder: DbHolder;

    constructor(SQL: SqlJsStatic, world: SyncWorld, holder: DbHolder, name: string) {
        this.name = name;
        this.world = world;
        this.holder = holder;
        this.db = createAppDb(SQL);
        this.deviceId = `device-${name}-0000000`;
    }

    now = (): number => Date.now() + this.skewMs;

    /** Runs app code against this device's collection. */
    run<T>(work: () => T): T {
        this.holder.db = this.db;
        return work();
    }

    readonly transport: SyncTransport = {
        state: async (): Promise<SyncStateReply> => this.call(() => this.world.service.state(this.world.userId, this.deviceId, this.name, SYNC_FORMAT)),
        push: async (body: PushRequest): Promise<PushReply> => this.call(() => {
            // As the server's HTTP layer refuses it.
            if (Buffer.byteLength(JSON.stringify(body)) > SYNC_MAX_BODY_BYTES) throw Object.assign(new Error('too large'), { code: 'payload_too_large' });
            return this.world.service.push(this.world.userId, this.deviceId, body as never);
        }),
        pull: async (since: number, cursor: string | null): Promise<PullReply> =>
            this.call(() => this.world.service.pull(this.world.userId, this.deviceId, String(since), cursor)),
        wait: async (since: number): Promise<WaitReply> => this.call(() => this.world.service.wait(this.world.userId, this.deviceId, String(since))) as never,
    };

    /** Makes this device's collection the one app code sees. */
    protected activate(): void {
        this.holder.db = this.db;
    }

    /** One request to the server, with this device's connection and faults. */
    protected request<T>(work: () => T): T {
        return this.call(work);
    }

    private call<T>(work: () => T): T {
        if (!this.online) throw new TransportError('offline');
        if (this.faults && this.faults.random() < this.faults.dropRequest) throw new TransportError('offline');
        let result: T;
        try {
            result = work();
        } catch (error) {
            const code = (error as { code?: string }).code;
            if (!code) throw error;
            throw new TransportError(code);
        }
        this.inFlight?.();
        if (this.faults && this.faults.random() < this.faults.dropReply) throw new TransportError('timeout');
        return result;
    }

    /** Signs in and turns sync on: the device's own collection becomes ordinary changes. */
    async link(): Promise<void> {
        const state = await this.transport.state();
        ensureSyncTables(this.db);
        setMeta(this.db, 'dev', String(state.dev));
        setMeta(this.db, 'deviceId', this.deviceId);
        installCaptureTriggers(this.db);
        this.env = createEnv(this.db, new SyncClock(this.db, this.now), state.dev, this.now);
        markEverything(this.db, { link: true });
    }

    /** One sync round; returns null when the network failed part-way. */
    async sync(): Promise<RoundResult | null> {
        this.holder.db = this.db;
        try {
            return await runSyncRound(this.env, this.transport, { now: this.now, objectsPerStep: this.objectsPerStep });
        } catch (error) {
            if (error instanceof TransportError) return null;
            throw error;
        }
    }

    close(): void {
        this.db.close();
    }
}

/** Syncs every device until a whole pass changes nothing anywhere. */
export async function syncUntilQuiet(clients: readonly TestClient[], maxPasses = 10): Promise<void> {
    for (let pass = 0; pass < maxPasses; pass += 1) {
        let activity = 0;
        for (const client of clients) {
            const result = await client.sync();
            if (!result) throw new Error(`${client.name} could not sync`);
            activity += result.pushed + result.summary.changed.size;
        }
        if (activity === 0) return;
    }
}
