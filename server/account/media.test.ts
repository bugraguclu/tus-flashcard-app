import { createHash, randomBytes } from 'node:crypto';
import { createServer, request as httpRequest } from 'node:http';
import type { IncomingHttpHeaders, Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, truncateSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MEDIA_CHUNK_BYTES, MEDIA_LIST_PAGE } from '../../lib/mediaContract.ts';
import { loadConfig } from './config.ts';
import { createAccountHandler } from './http.ts';
import type { Logger } from './mailer.ts';
import { DEFAULT_MEDIA_QUOTA_BYTES, MediaService, RELEASED_TTL_MS, RELEASE_GRACE_MS } from './media.ts';
import type { MediaServiceDeps } from './media.ts';
import { runMediaBackup } from './mediaBackup.ts';
import { MEDIA_INDEX_FILE, MediaFolders } from './mediaStore.ts';
import { SyncService } from './sync.ts';
import { SyncCollections } from './syncStore.ts';
import { createClock, createHarness, registration } from './testing.ts';

const SILENT: Logger = { info: () => undefined, warn: () => undefined, error: () => undefined };
const PHONE = 'phone-device-0001';
const WEB = 'web-device-00002';
const USER = 'user-1';

const cleanups: Array<() => void | Promise<unknown>> = [];
afterEach(async () => {
    for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

function tempDir(): string {
    const dir = mkdtempSync(join(tmpdir(), 'tus-media-'));
    cleanups.push(() => rmSync(dir, { recursive: true, force: true }));
    return dir;
}

function setup(options: Partial<MediaServiceDeps> = {}, dir = tempDir()) {
    const clock = createClock();
    const folders = new MediaFolders(join(dir, 'media'));
    cleanups.push(() => folders.closeAll());
    const changed = vi.fn();
    const media = new MediaService({
        folders, log: SILENT, now: clock.now, changed, announceMs: 0, freeBytes: () => Number.MAX_SAFE_INTEGER, ...options,
    });
    return { dir, clock, folders, media, changed };
}

const shaOf = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const file = (name: string, bytes: Uint8Array) => ({ name, sha: shaOf(bytes), size: bytes.length });
const codeOf = (work: () => unknown): string => {
    try {
        work();
    } catch (error) {
        return (error as { code: string }).code;
    }
    return 'none';
};

function send(media: MediaService, bytes: Uint8Array, from = 0, user = USER) {
    const sha = shaOf(bytes);
    let have = from;
    for (;;) {
        const reply = media.put(user, PHONE, `${sha}:${have}`, bytes.subarray(have, have + MEDIA_CHUNK_BYTES));
        have = reply.have;
        if (reply.ready) return reply;
    }
}

function fetchAll(media: MediaService, sha: string, size: number, user = USER): Buffer {
    const parts: Uint8Array[] = [];
    let have = 0;
    while (have < size) {
        const part = media.get(user, `${sha}:${have}`);
        parts.push(part);
        have += part.length;
    }
    return Buffer.concat(parts);
}

describe('storing files', () => {
    it('takes a file in chunks and gives the same bytes back', () => {
        const { media } = setup();
        const bytes = randomBytes(MEDIA_CHUNK_BYTES * 2 + 123);
        const { files } = media.claim(USER, PHONE, [file('kalp.png', bytes)]);
        expect(files).toEqual([{ name: 'kalp.png', status: 'ok', sha: shaOf(bytes), size: bytes.length, have: 0 }]);
        expect(media.list(USER, '0', null).files[0]).toMatchObject({ name: 'kalp.png', ready: false, del: false });
        expect(send(media, bytes)).toEqual({ have: bytes.length, ready: true });
        const list = media.list(USER, '0', null);
        expect(list).toMatchObject({ used: bytes.length, quota: DEFAULT_MEDIA_QUOTA_BYTES, next: null });
        expect(list.files[0].ready).toBe(true);
        expect(fetchAll(media, shaOf(bytes), bytes.length).equals(bytes)).toBe(true);
    });

    it('continues an interrupted file, also after a restart and a lost reply', () => {
        const dir = tempDir();
        const first = setup({}, dir);
        const bytes = randomBytes(MEDIA_CHUNK_BYTES * 2 + 5);
        const sha = shaOf(bytes);
        first.media.claim(USER, PHONE, [file('ses.mp3', bytes)]);
        first.media.put(USER, PHONE, `${sha}:0`, bytes.subarray(0, MEDIA_CHUNK_BYTES));
        // The reply was lost: the same chunk again changes nothing and says where to continue.
        expect(first.media.put(USER, PHONE, `${sha}:0`, bytes.subarray(0, MEDIA_CHUNK_BYTES))).toEqual({ have: MEDIA_CHUNK_BYTES, ready: false });
        first.folders.closeAll();
        const second = setup({}, dir);
        const { files } = second.media.claim(USER, WEB, [file('ses.mp3', bytes)]);
        expect(files[0]).toMatchObject({ status: 'ok', have: MEDIA_CHUNK_BYTES });
        expect(send(second.media, bytes, files[0].have).ready).toBe(true);
        expect(fetchAll(second.media, sha, bytes.length).equals(bytes)).toBe(true);
    });

    it('refuses bytes that do not match the hash and starts that file over', () => {
        const { media } = setup();
        const bytes = randomBytes(2000);
        media.claim(USER, PHONE, [file('a.png', bytes)]);
        const wrong = Buffer.from(bytes);
        wrong[7] ^= 1;
        expect(codeOf(() => media.put(USER, PHONE, `${shaOf(bytes)}:0`, wrong))).toBe('media_corrupt');
        expect(codeOf(() => media.get(USER, `${shaOf(bytes)}:0`))).toBe('not_found');
        expect(media.claim(USER, PHONE, [file('a.png', bytes)]).files[0].have).toBe(0);
        expect(send(media, bytes).ready).toBe(true);
    });

    it('refuses malformed names, hashes, sizes, chunks and unclaimed files', () => {
        const { media } = setup();
        const bytes = randomBytes(10);
        const good = file('a.png', bytes);
        for (const bad of [{ name: '../a' }, { name: 'a/b' }, { name: '.x' }, { name: '' }, { name: 'a\u0000' }, { sha: 'XYZ' }, { sha: `../${good.sha}` }, { size: 0 }, { size: 1.5 }]) {
            expect(codeOf(() => media.claim(USER, PHONE, [{ ...good, ...bad }]))).toBe('invalid_input');
        }
        expect(codeOf(() => media.claim(USER, PHONE, 'x'))).toBe('invalid_input');
        expect(codeOf(() => media.put(USER, PHONE, `${good.sha}:0`, bytes))).toBe('not_found');
        for (const header of [null, '', good.sha, `${good.sha}:-1`, `../../etc:0`]) {
            expect(codeOf(() => media.put(USER, PHONE, header, bytes))).toBe('invalid_input');
            expect(codeOf(() => media.get(USER, header))).toBe('invalid_input');
        }
        media.claim(USER, PHONE, [good]);
        expect(codeOf(() => media.put(USER, PHONE, `${good.sha}:0`, randomBytes(11)))).toBe('invalid_input');
        expect(codeOf(() => media.put(USER, PHONE, `${good.sha}:0`, new Uint8Array(0)))).toBe('invalid_input');
    });

    it('keeps one copy of a file two names use, and nothing of one account in another', () => {
        const { media } = setup();
        const bytes = randomBytes(500);
        media.claim(USER, PHONE, [file('a.png', bytes), file('b.png', bytes)]);
        send(media, bytes);
        expect(media.list(USER, '0', null)).toMatchObject({ used: 500 });
        expect(media.list(USER, '0', null).files.every((entry) => entry.ready)).toBe(true);
        expect(codeOf(() => media.get('user-2', `${shaOf(bytes)}:0`))).toBe('not_found');
        // Another account learns nothing about a file somebody else holds.
        expect(media.claim('user-2', PHONE, [file('a.png', bytes)]).files[0].have).toBe(0);
    });
});

describe('names', () => {
    it('never changes the file of a name in use', () => {
        const { media } = setup();
        const mine = randomBytes(300);
        const other = randomBytes(400);
        media.claim(USER, PHONE, [file('image.png', mine)]);
        expect(media.claim(USER, WEB, [file('image.png', other)]).files[0]).toMatchObject({ status: 'conflict', sha: shaOf(mine), size: 300 });
        expect(media.list(USER, '0', null).files).toHaveLength(1);
    });

    it('lists in pages and only what changed', () => {
        const { media } = setup();
        const total = MEDIA_LIST_PAGE + 10;
        for (let start = 0; start < total; start += 500) {
            media.claim(USER, PHONE, Array.from({ length: Math.min(500, total - start) }, (_, index) => file(`f${start + index}.png`, Buffer.from(`x${start + index}`))));
        }
        const first = media.list(USER, '0', null);
        expect(first.files).toHaveLength(MEDIA_LIST_PAGE);
        const second = media.list(USER, '0', first.next);
        expect(second.next).toBeNull();
        expect(new Set([...first.files, ...second.files].map((entry) => entry.name)).size).toBe(total);
        expect(media.list(USER, String(second.usn), null).files).toHaveLength(0);
        send(media, Buffer.from('x3'));
        expect(media.list(USER, String(second.usn), null).files.map((entry) => entry.name)).toEqual(['f3.png']);
    });

    it('releases a name after a while, keeps its file for a month and takes it back meanwhile', () => {
        const { media, clock, folders } = setup();
        const bytes = randomBytes(300);
        const sha = shaOf(bytes);
        media.claim(USER, PHONE, [file('a.png', bytes)]);
        send(media, bytes);
        expect(media.release(USER, PHONE, ['a.png', 'unknown.png']).released).toEqual([]);
        clock.advance(RELEASE_GRACE_MS + 1);
        expect(media.release(USER, PHONE, ['a.png'])).toMatchObject({ released: ['a.png'], used: 0 });
        expect(media.list(USER, '0', null).files[0].del).toBe(true);
        // The note came back from a device that was offline: the bytes need not travel again.
        expect(media.claim(USER, WEB, [file('a.png', bytes)]).files[0]).toMatchObject({ status: 'ok', have: 300 });
        expect(media.get(USER, `${sha}:0`)).toHaveLength(300);
        clock.advance(RELEASE_GRACE_MS + 1);
        media.release(USER, PHONE, ['a.png']);
        clock.advance(RELEASED_TTL_MS + 1);
        media.sweep();
        expect(existsSync(folders.get(USER).path(sha))).toBe(false);
        // A released name can stand for another file.
        const other = randomBytes(50);
        expect(media.claim(USER, WEB, [file('a.png', other)]).files[0]).toMatchObject({ status: 'ok', have: 0 });
    });
});

describe('limits', () => {
    it('refuses a file over the size limit and says so for that name only', () => {
        const { media } = setup({ maxFileBytes: 100 });
        const { files } = media.claim(USER, PHONE, [file('big.mp4', randomBytes(101)), file('ok.png', randomBytes(100))]);
        expect(files.map((entry) => entry.status)).toEqual(['too_large', 'ok']);
        expect(media.list(USER, '0', null).files.map((entry) => entry.name)).toEqual(['ok.png']);
    });

    it('keeps an account within its quota, released files making room first', () => {
        const { media, clock, folders } = setup({ quotaBytes: 1000 });
        const [a, b, c] = [randomBytes(600), randomBytes(300), randomBytes(500)];
        media.claim(USER, PHONE, [file('a', a), file('b', b), file('c', c)]);
        send(media, a);
        send(media, b);
        expect(codeOf(() => send(media, c))).toBe('quota_exceeded');
        clock.advance(RELEASE_GRACE_MS + 1);
        media.release(USER, PHONE, ['a']);
        expect(folders.get(USER).storedBytes()).toBe(900);
        expect(send(media, c).ready).toBe(true);
        expect(folders.get(USER).storedBytes()).toBe(800);
        expect(existsSync(folders.get(USER).path(shaOf(a)))).toBe(false);
        // Another account has its own quota.
        media.claim('user-2', PHONE, [file('a', a)]);
        expect(send(media, a, 0, 'user-2').ready).toBe(true);
    });

    it('stops taking files while the disk is nearly full', () => {
        let free = 10;
        const { media } = setup({ minFreeBytes: 100, freeBytes: () => free });
        const bytes = randomBytes(5);
        media.claim(USER, PHONE, [file('a', bytes)]);
        expect(codeOf(() => send(media, bytes))).toBe('storage_full');
        free = 1000;
        expect(send(media, bytes).ready).toBe(true);
    });
});

describe('losing and removing files', () => {
    it('asks for a file again when the disk lost it', () => {
        const { media, folders } = setup();
        const bytes = randomBytes(700);
        const sha = shaOf(bytes);
        media.claim(USER, PHONE, [file('a.png', bytes)]);
        send(media, bytes);
        const { usn } = media.list(USER, '0', null);
        truncateSync(folders.get(USER).path(sha), 10);
        expect(codeOf(() => media.get(USER, `${sha}:0`))).toBe('not_found');
        expect(media.list(USER, String(usn), null).files).toEqual([{ name: 'a.png', sha, size: 700, ready: false, del: false }]);
        expect(send(media, bytes, 0).ready).toBe(true);
        expect(fetchAll(media, sha, 700).equals(bytes)).toBe(true);
    });

    it('removes everything with the account', () => {
        const { media, dir } = setup();
        media.claim(USER, PHONE, [file('a.png', randomBytes(10))]);
        media.claim('user-2', PHONE, [file('a.png', randomBytes(10))]);
        media.deleteUser(USER);
        expect(readdirSync(join(dir, 'media'))).toEqual(['user-2']);
        expect(media.head(USER)).toBe(0);
    });

    it('tells the other devices once for a burst of files', () => {
        vi.useFakeTimers();
        cleanups.push(() => { vi.useRealTimers(); });
        const { media, changed } = setup({ announceMs: 1000 });
        for (let index = 0; index < 5; index += 1) media.claim(USER, PHONE, [file(`${index}`, randomBytes(10))]);
        expect(changed).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1000);
        expect(changed.mock.calls).toEqual([[USER, PHONE]]);
    });
});

describe('backups', () => {
    it('copies files and an index with its own epoch, then only what changed', async () => {
        const { media, folders, dir, clock } = setup();
        const [a, b] = [randomBytes(400), randomBytes(500)];
        media.claim(USER, PHONE, [file('a', a), file('b', b)]);
        send(media, a);
        send(media, b);
        const target = join(dir, 'backup');
        const run = (exists: (id: string) => boolean = (id) => id === USER) => runMediaBackup({ dir: target, mediaDir: folders.dir, exists }, SILENT);
        expect(await run()).toMatchObject({ copied: 2, removed: 0, failures: 0 });
        expect(readdirSync(join(target, 'media'))).toEqual([USER]);
        const copyOf = (bytes: Uint8Array) => join(target, 'media', USER, shaOf(bytes).slice(0, 2), shaOf(bytes));
        expect(readFileSync(copyOf(a)).equals(a)).toBe(true);
        expect(await run()).toMatchObject({ copied: 0, removed: 0 });

        const restored = new MediaFolders(join(target, 'media'));
        cleanups.push(() => restored.closeAll());
        expect(restored.get(USER).epoch()).not.toBe(folders.get(USER).epoch());
        expect(restored.get(USER).fileIsWhole(shaOf(a), 400)).toBe(true);

        clock.advance(RELEASE_GRACE_MS + 1);
        media.release(USER, PHONE, ['a']);
        clock.advance(RELEASED_TTL_MS + 1);
        media.sweep();
        const c = randomBytes(20);
        media.claim(USER, PHONE, [file('c', c)]);
        send(media, c);
        expect(await run()).toMatchObject({ copied: 1, removed: 1 });
        expect(existsSync(copyOf(a))).toBe(false);
        expect(statSync(copyOf(c)).size).toBe(20);

        media.deleteUser(USER);
        // The folder alone went missing: the copy is what brings it back.
        await run(() => true);
        expect(readdirSync(join(target, 'media'))).toEqual([USER]);
        await run(() => false);
        expect(readdirSync(join(target, 'media'))).toEqual([]);
    });

    it('takes a file whose arrival the clock cannot tell from the last copy', async () => {
        const { media, folders, dir } = setup();
        const at = new Date();
        // The file clock moves in steps of some milliseconds: both arrivals carry the same time.
        const arrive = (name: string, bytes: Uint8Array) => {
            media.claim(USER, PHONE, [file(name, bytes)]);
            send(media, bytes);
            const index = join(folders.dir, USER, MEDIA_INDEX_FILE);
            for (const path of [index, `${index}-wal`]) if (existsSync(path)) utimesSync(path, at, at);
        };
        const run = () => runMediaBackup({ dir: join(dir, 'backup'), mediaDir: folders.dir, exists: () => true }, SILENT);
        arrive('a', randomBytes(400));
        expect(await run()).toMatchObject({ copied: 1, failures: 0 });
        arrive('b', randomBytes(500));
        expect(await run()).toMatchObject({ copied: 1, failures: 0 });
    });
});

describe('settings', () => {
    const base = { ACCOUNT_SECRET: 'x'.repeat(40), ACCOUNT_OPERATOR_NAME: 'Test', ACCOUNT_CONTACT_EMAIL: 'help@example.com', ACCOUNT_DEV: '1' };
    it('is on beside the database with cautious limits, and can be turned off alone', () => {
        const config = loadConfig({ ...base, ACCOUNT_DATABASE: '/srv/data/accounts.sqlite' });
        expect(config).toMatchObject({
            syncMedia: true, mediaDirectory: '/srv/data/media', mediaQuotaBytes: 250 * 1024 * 1024, mediaFileBytes: 25 * 1024 * 1024, mediaMinFreeBytes: 2048 * 1024 * 1024,
        });
        expect(loadConfig({ ...base, ACCOUNT_DATABASE: '/srv/a.sqlite', ACCOUNT_MEDIA: '0' })).toMatchObject({ syncMedia: false, syncEnabled: true });
        expect(loadConfig({ ...base, ACCOUNT_DATABASE: '/srv/a.sqlite', ACCOUNT_MEDIA_QUOTA_MB: '1000' }).mediaQuotaBytes).toBe(1000 * 1024 * 1024);
        expect(loadConfig({ ...base, ACCOUNT_DATABASE: ':memory:' }).syncMedia).toBe(false);
    });
});

describe('over HTTP', () => {
    async function start() {
        const harness = createHarness({ syncEnabled: true, syncMedia: true });
        const { folders } = setup();
        const collections = new SyncCollections(':memory:');
        const sync = new SyncService({ accounts: harness.store, collections, now: harness.clock.now, log: SILENT });
        const media = new MediaService({
            folders, log: SILENT, announceMs: 0, freeBytes: () => Number.MAX_SAFE_INTEGER, changed: (userId, deviceId) => sync.nudge(userId, deviceId),
        });
        const grant = await harness.service.register(registration(), harness.context) as { token: string; user: { id: string } };
        sync.state(grant.user.id, PHONE, 'iPhone', 1);
        sync.state(grant.user.id, WEB, 'Chrome', 1);
        const server: Server = createServer(createAccountHandler(harness.service, { allowedOrigins: ['https://app.example.com'], allowLocalOrigins: false, trustProxy: false }, SILENT, sync, null, media));
        cleanups.push(() => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); }));
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
        const { port } = server.address() as AddressInfo;
        const call = (method: string, path: string, headers: Record<string, string> = {}, body?: Uint8Array | object) =>
            new Promise<{ status: number; headers: IncomingHttpHeaders; raw: Buffer; body: any }>((resolve, reject) => {
                const payload = body === undefined ? null : body instanceof Uint8Array ? body : Buffer.from(JSON.stringify(body));
                const outgoing = httpRequest({
                    host: '127.0.0.1', port, method, path,
                    headers: {
                        authorization: `Bearer ${grant.token}`, 'x-device': PHONE,
                        ...(payload ? { 'content-type': body instanceof Uint8Array ? 'application/octet-stream' : 'application/json', 'content-length': String(payload.length) } : {}),
                        ...headers,
                    },
                }, (response) => {
                    const chunks: Buffer[] = [];
                    response.on('data', (chunk: Buffer) => chunks.push(chunk));
                    response.on('end', () => {
                        const raw = Buffer.concat(chunks);
                        const json = String(response.headers['content-type']).startsWith('application/json');
                        resolve({ status: response.statusCode ?? 0, headers: response.headers, raw, body: json ? JSON.parse(raw.toString('utf8')) : null });
                    });
                });
                outgoing.on('error', reject);
                if (payload) outgoing.write(payload);
                outgoing.end();
            });
        return { call, media, userId: grant.user.id };
    }

    it('moves a file up and down as raw bytes, for a signed-in account only', async () => {
        const { call } = await start();
        const bytes = randomBytes(MEDIA_CHUNK_BYTES + 77);
        const sha = shaOf(bytes);
        expect((await call('GET', '/v1/session')).body.config).toMatchObject({ sync: true, syncMedia: true });
        expect((await call('POST', '/v1/media/claim', { authorization: 'Bearer nobody' }, { files: [] })).status).toBe(401);
        expect((await call('PUT', '/v1/media/blob', { authorization: 'Bearer nobody', 'x-media': `${sha}:0` }, bytes.subarray(0, 10))).status).toBe(401);
        expect((await call('POST', '/v1/media/claim', {}, { files: [file('kalp.png', bytes)] })).body.files[0].status).toBe('ok');
        expect((await call('PUT', '/v1/media/blob', { 'x-media': `${sha}:0` }, bytes.subarray(0, MEDIA_CHUNK_BYTES))).body).toEqual({ have: MEDIA_CHUNK_BYTES, ready: false });
        expect((await call('PUT', '/v1/media/blob', { 'x-media': `${sha}:${MEDIA_CHUNK_BYTES}` }, bytes.subarray(MEDIA_CHUNK_BYTES))).body).toEqual({ have: bytes.length, ready: true });
        const down = await call('GET', '/v1/media/blob', { 'x-media': `${sha}:${MEDIA_CHUNK_BYTES}` });
        expect(down.headers).toMatchObject({ 'content-type': 'application/octet-stream', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' });
        expect(down.raw.equals(bytes.subarray(MEDIA_CHUNK_BYTES))).toBe(true);
        expect((await call('GET', '/v1/media/list?since=0')).body.files).toEqual([{ name: 'kalp.png', sha, size: bytes.length, ready: true, del: false }]);
        expect((await call('POST', '/v1/media/release', {}, { names: ['kalp.png'] })).body.released).toEqual([]);
        // Refused by its declared size. Nothing that large is really sent: the server closes the
        // connection, and a test still writing would sometimes fail on the closed pipe instead.
        const tooLarge = { 'x-media': `${sha}:0`, 'content-length': String(MEDIA_CHUNK_BYTES + 1) };
        expect((await call('PUT', '/v1/media/blob', tooLarge, randomBytes(10))).status).toBe(413);
    });

    it('lets the web app send chunks across origins and wakes the other device', async () => {
        const { call, media, userId } = await start();
        const preflight = await call('OPTIONS', '/v1/media/blob', { origin: 'https://app.example.com', 'access-control-request-method': 'PUT', 'access-control-request-headers': 'x-media' });
        expect(preflight.headers['access-control-allow-methods']).toContain('PUT');
        expect(preflight.headers['access-control-allow-headers']).toContain('x-media');
        const waiting = call('GET', '/v1/sync/wait?since=0', { 'x-device': WEB });
        await vi.waitFor(async () => {
            // Until the long poll is parked, a nudge has nobody to wake.
            media.claim(userId, PHONE, [file(`a${Math.random()}.png`, randomBytes(10))]);
            await expect(Promise.race([waiting, new Promise((_, reject) => { setTimeout(() => reject(new Error('waiting')), 20); })])).resolves.toBeTruthy();
        });
        expect((await waiting).body).toMatchObject({ changed: false, media: expect.any(Number) });
    });
});
