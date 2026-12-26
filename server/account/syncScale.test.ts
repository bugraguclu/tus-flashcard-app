import { createServer, request as httpRequest } from 'node:http';
import type { IncomingHttpHeaders, Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { afterEach, describe, expect, it } from 'vitest';
import { HLC_SCALE, SYNC_FORMAT, SYNC_PULL_PAGE } from '../../lib/syncContract.ts';
import type { PushObject } from '../../lib/syncContract.ts';
import { createAccountHandler } from './http.ts';
import type { Logger } from './mailer.ts';
import { SyncService } from './sync.ts';
import { SyncCollections } from './syncStore.ts';
import { createHarness, registration } from './testing.ts';

/*
 * What keeps one account's work from being everybody's wait (docs/HESAP_SENKRON.md §16): sliced
 * merges, long polls answered from memory, compressed pages. The load test itself is
 * scripts/sync-verification/server-load.mjs.
 */

const SILENT: Logger = { info: () => undefined, warn: () => undefined, error: () => undefined };
const PHONE = 'phone-device-0001';
const WEB = 'web-device-00002';
const cleanups: Array<() => unknown> = [];

afterEach(async () => {
    for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function setup() {
    const root = mkdtempSync(join(tmpdir(), 'tusankim-scale-'));
    cleanups.push(() => rmSync(root, { recursive: true, force: true }));
    const harness = createHarness();
    const collections = new SyncCollections(join(root, 'collections'));
    cleanups.push(() => collections.closeAll());
    const sync = new SyncService({ accounts: harness.store, collections, now: harness.clock.now, log: SILENT });
    const account = async (email: string) => {
        const grant = await harness.service.register(registration({ email }), harness.context) as { token: string; user: { id: string } };
        for (const device of [PHONE, WEB]) sync.state(grant.user.id, device, device, SYNC_FORMAT);
        return { id: grant.user.id, token: grant.token };
    };
    const stamp = harness.clock.now() * HLC_SCALE;
    const objects = (count: number, from = 0): PushObject[] => Array.from({ length: count }, (_, index) => ({
        k: 'rev', id: String(from + index + 1), ident: `r${from + index}`, f: { r: [[from + index, 3, 12, 5, 2500, 8000, 1], stamp] },
    }));
    const batch = (id: string, part: number, final: boolean) => ({ batch: { id, part, final } });
    return { ...harness, collections, sync, account, objects, batch };
}

describe('a large first link', () => {
    it('lets other accounts through while it merges, and lands as one change', async () => {
        const { sync, account, objects, batch } = await setup();
        const heavy = await account('heavy@example.com');
        const other = await account('other@example.com');
        for (let part = 0; part < 3; part += 1) {
            await sync.pushInSlices(heavy.id, PHONE, { format: SYNC_FORMAT, objs: objects(12_000, part * 12_000), ...batch('batch-0001', part, false) });
        }
        const order: string[] = [];
        const merge = sync.pushInSlices(heavy.id, PHONE, { format: SYNC_FORMAT, objs: objects(12_000, 36_000), ...batch('batch-0001', 3, true) })
            .then((reply) => { order.push('heavy'); return reply; });
        const small = sync.pushInSlices(other.id, PHONE, { format: SYNC_FORMAT, objs: objects(3) }).then(() => order.push('other'));
        // The same account's other device never sees half of the merge.
        expect(sync.state(heavy.id, WEB, 'web', SYNC_FORMAT).usn).toBe(0);
        const pull = sync.pullWhenFree(heavy.id, WEB, '0', null).then((page) => { order.push('pull'); return page; });

        const [reply, page] = [await merge, await pull, await small];
        expect(order).toEqual(['other', 'heavy', 'pull']);
        expect(reply).toMatchObject({ usn: 1, ownUsn: 1, win: [], conflicts: [] });
        expect(page.objs).toHaveLength(SYNC_PULL_PAGE);
        expect(sync.state(heavy.id, WEB, 'web', SYNC_FORMAT).usn).toBe(1);
    });

    it('leaves nothing behind when it is refused half-way', async () => {
        const { sync, collections, account, objects, batch } = await setup();
        const { id } = await account('heavy@example.com');
        await sync.pushInSlices(id, PHONE, { format: SYNC_FORMAT, objs: objects(5_000), ...batch('batch-0002', 0, false) });
        const huge: PushObject = { k: 'note', id: '1', ident: 'g', f: Object.fromEntries(['a', 'b', 'c'].map((name) => [name, ['x'.repeat(800_000), 1]])) };
        await expect(sync.pushInSlices(id, PHONE, { format: SYNC_FORMAT, objs: [huge], ...batch('batch-0002', 1, true) })).rejects.toMatchObject({ code: 'payload_too_large' });
        expect(collections.get(id).count()).toBe(0);
        expect(collections.get(id).stagedParts('batch-0002')).toEqual([]);
        expect(sync.state(id, WEB, 'web', SYNC_FORMAT).usn).toBe(0);
        // The account keeps working.
        expect((await sync.pushInSlices(id, PHONE, { format: SYNC_FORMAT, objs: objects(2) })).usn).toBe(1);
    });

    it('stops quietly when the account is deleted meanwhile', async () => {
        const { sync, collections, store, account, objects, batch } = await setup();
        const { id } = await account('heavy@example.com');
        await sync.pushInSlices(id, PHONE, { format: SYNC_FORMAT, objs: objects(20_000), ...batch('batch-0003', 0, false) });
        const merge = sync.pushInSlices(id, PHONE, { format: SYNC_FORMAT, objs: objects(20_000, 20_000), ...batch('batch-0003', 1, true) });
        store.deleteUser(id, 1);
        sync.deleteUser(id);
        await expect(merge).rejects.toMatchObject({ code: 'unauthorized' });
        expect(collections.userIds()).toEqual([]);
    });

    it('tells an account that floods it to slow down', async () => {
        const { sync, account, objects, batch } = await setup();
        const { id } = await account('heavy@example.com');
        await sync.pushInSlices(id, PHONE, { format: SYNC_FORMAT, objs: objects(20_000), ...batch('batch-0004', 0, false) });
        const merge = sync.pushInSlices(id, PHONE, { format: SYNC_FORMAT, objs: objects(1), ...batch('batch-0004', 1, true) });
        const flood = await Promise.allSettled(Array.from({ length: 20 }, () => sync.pullWhenFree(id, WEB, '0', null)));
        await merge;
        expect(flood.filter((result) => result.status === 'fulfilled')).toHaveLength(7);
        expect(flood.find((result) => result.status === 'rejected')).toMatchObject({ reason: { code: 'rate_limited' } });
        await expect(sync.pullWhenFree(id, WEB, '0', null)).resolves.toMatchObject({ usn: 1 });
    });
});

describe('thousands of idle devices', () => {
    it('answers a long poll without opening the collection file', async () => {
        const { sync, collections, account } = await setup();
        const { id } = await account('a@example.com');
        collections.closeAll();
        sync.state(id, PHONE, 'iPhone', SYNC_FORMAT);
        const other = await account('b@example.com');
        collections.get(id).close();
        (collections as unknown as { open: Map<string, unknown> }).open.delete(id);
        const before = collections.openCount;
        const waiting = sync.wait(id, PHONE, '0');
        expect(collections.openCount).toBe(before);
        // Another account's push does not wake it; its own other device does, with the new counter.
        await sync.pushInSlices(other.id, PHONE, { format: SYNC_FORMAT, objs: [] });
        expect(sync.waitingCount()).toBe(1);
        await sync.pushInSlices(id, WEB, { format: SYNC_FORMAT, objs: [{ k: 'rev', id: '1', ident: 'x', f: { r: [1, 1] } }] });
        await expect(waiting).resolves.toMatchObject({ changed: true, usn: 1 });
    });

    it('saves when devices were last heard from together, and at once when the list is shown', async () => {
        const { sync, store, clock, account } = await setup();
        const { id } = await account('a@example.com');
        const registered = clock.now();
        clock.advance(90_000);
        sync.pull(id, PHONE, '0', null);
        const lastSeen = () => store.findSyncDevice(id, PHONE)?.lastSeenAt;
        expect(lastSeen()).toBe(registered);
        const shown = sync.devices(id, WEB).devices.find((device) => device.name === PHONE);
        expect(shown?.lastSeenAt).toBe(new Date(clock.now()).toISOString());
        expect(lastSeen()).toBe(clock.now());
    });
});

describe('compressed pages', () => {
    async function serve() {
        const world = await setup();
        const user = await world.account('a@example.com');
        const settings = { allowedOrigins: [], allowLocalOrigins: false, trustProxy: false };
        const server: Server = createServer(createAccountHandler(world.service, settings, SILENT, world.sync));
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
        cleanups.push(() => new Promise((resolve) => server.close(resolve)));
        const get = (path: string, encoding?: string) => new Promise<{ headers: IncomingHttpHeaders; raw: Buffer }>((resolve, reject) => {
            httpRequest({
                port: (server.address() as AddressInfo).port,
                path,
                headers: { authorization: `Bearer ${user.token}`, 'x-device': WEB, ...(encoding ? { 'accept-encoding': encoding } : {}) },
            }, (response) => {
                const chunks: Buffer[] = [];
                response.on('data', (chunk: Buffer) => chunks.push(chunk));
                response.on('end', () => resolve({ headers: response.headers, raw: Buffer.concat(chunks) }));
            }).on('error', reject).end();
        });
        return { ...world, user, get };
    }

    it('gzips a pull page for a client that reads gzip, with the same content', async () => {
        const { sync, user, objects, get } = await serve();
        sync.push(user.id, PHONE, { format: SYNC_FORMAT, objs: objects(1_000) });
        const plain = await get('/v1/sync/pull?since=0');
        const zipped = await get('/v1/sync/pull?since=0', 'gzip, deflate, br');
        expect(plain.headers['content-encoding']).toBeUndefined();
        expect(zipped.headers['content-encoding']).toBe('gzip');
        expect(zipped.headers.vary).toContain('Accept-Encoding');
        expect(Number(zipped.headers['content-length'])).toBe(zipped.raw.length);
        expect(gunzipSync(zipped.raw).equals(plain.raw)).toBe(true);
        expect(zipped.raw.length).toBeLessThan(plain.raw.length / 4);
        expect((await get('/v1/sync/pull?since=0', 'gzip;q=0')).headers['content-encoding']).toBeUndefined();
    });

    it('leaves small answers and the account endpoints alone', async () => {
        const { get } = await serve();
        expect((await get('/v1/sync/pull?since=0', 'gzip')).headers['content-encoding']).toBeUndefined();
        expect((await get('/v1/session', 'gzip')).headers['content-encoding']).toBeUndefined();
    });
});
