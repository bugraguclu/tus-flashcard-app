// Load test of the real account server (server/account/main.ts), not of the prototype.
//
//   node scripts/sync-verification/server-load.mjs <dir> [users=1000] [pushes/s=20] [seconds=25] [port=8799]
//
// It builds a fleet in <dir> (one SQLite collection per account, two devices each), starts the
// server on it with backups on (the first one copies every collection), and measures:
//   start    how long the server takes to answer its first request
//   steady   every device long-polls while answers arrive as Poisson pushes
//   link     five learners with years of history turn sync on at once
//   sign-in  100 people register at the same moment, all from different addresses
// NO_BACKUP=1 leaves the backups out (they write a full copy of the fleet: 4.5 GB per 1,000 accounts).
// A probe thread asks /v1/health every 20 ms throughout: its slowest answer is how long the
// server's single thread was busy with one thing, i.e. how long every learner waited.
import { spawn, execFileSync } from 'node:child_process';
import { constants, copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import http from 'node:http';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const ROOT = resolve(fileURLToPath(import.meta.url), '../../..');
const pct = (values, p) => {
    if (!values.length) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
};
const ms = (values) => `p50 ${pct(values, 50).toFixed(1)} · p99 ${pct(values, 99).toFixed(1)} · max ${Math.max(0, ...values).toFixed(0)} ms (n ${values.length})`;
const sleep = (time) => new Promise((done) => setTimeout(done, time));

function client(port) {
    const agent = new http.Agent({ keepAlive: true, maxSockets: Infinity });
    return function call(path, { token, device, body, ip } = {}) {
        return new Promise((done, fail) => {
            const payload = body ? Buffer.from(JSON.stringify(body)) : null;
            const headers = { 'accept-encoding': 'gzip' };
            if (token) headers.authorization = `Bearer ${token}`;
            if (device) headers['x-device'] = device;
            if (ip) headers['x-forwarded-for'] = ip;
            if (payload) Object.assign(headers, { 'content-type': 'application/json', 'content-length': payload.length });
            const request = http.request({ host: '127.0.0.1', port, path, method: payload ? 'POST' : 'GET', headers, agent }, (response) => {
                const chunks = [];
                response.on('data', (chunk) => chunks.push(chunk));
                response.on('error', fail);
                response.on('end', () => {
                    try {
                        const raw = Buffer.concat(chunks);
                        const text = response.headers['content-encoding'] === 'gzip' ? gunzipSync(raw) : raw;
                        const json = JSON.parse(text.toString());
                        if (response.statusCode >= 400) fail(new Error(`${response.statusCode} ${json.error?.code}`));
                        else done(Object.assign(json, { wire: raw.length, plain: text.length }));
                    } catch (error) {
                        fail(error);
                    }
                });
            });
            request.on('error', fail);
            request.end(payload ?? undefined);
        });
    };
}

if (!isMainThread) {
    const call = client(workerData.port);
    let samples = [];
    parentPort.on('message', () => {
        parentPort.postMessage(samples);
        samples = [];
    });
    for (;;) {
        const started = performance.now();
        await call('/v1/health').catch(() => null);
        samples.push(performance.now() - started);
        await sleep(20);
    }
}

const [dir, users = 1000, rate = 20, seconds = 25, port = 8799] = [process.argv[2], ...process.argv.slice(3).map(Number)];
if (!dir) throw new Error('usage: server-load.mjs <dir> [users] [pushes/s] [seconds] [port]');

const { AccountStore } = await import(join(ROOT, 'server/account/store.ts'));
const { CollectionDb } = await import(join(ROOT, 'server/account/syncStore.ts'));
const { hashToken, newSessionToken } = await import(join(ROOT, 'server/account/secrets.ts'));

const HLC = 1000;
const T0 = Date.now() - 400 * 86_400_000;
const PROFILES = { light: [1_500, 0, 3_000], typical: [6_000, 300, 37_500], heavy: [9_575, 2_000, 120_000] };
const cardGroups = (hlc) => ({
    sched: [[2, 2, 20_500, 12, 2500, 9, 1, 0, hlc / HLC, '{"s":42.1,"d":5.2,"dr":0.9,"lrt":1780000000}'], hlc],
});
const answer = (id, card) => ({ k: 'rev', id: String(id), ident: `${card}:${id % 1e9}`, f: { r: [[card, 3, 12, 5, 2500, 8000, 1], id * HLC] } });

/** Every object of a profile's collection, in the wire shape a device pushes. */
function* collection([cards, notes, reviews]) {
    for (let i = 0; i < cards; i += 1) yield { k: 'ccard', id: String(1_600_000_000_000 + i * 7), ident: `c${i}`, f: cardGroups((T0 + i) * HLC) };
    for (let i = 0; i < notes; i += 1) {
        yield { k: 'note', id: String(1_700_000_000_000 + i), ident: `g${i}`, f: { 'f:0': [`Soru ${i} `.repeat(12), (T0 + i) * HLC], 'f:1': [`Yanıt ${i} `.repeat(30), (T0 + i) * HLC] } };
        yield { k: 'card', id: String(1_700_000_000_000 + i), ident: `g${i}:0`, f: cardGroups((T0 + i) * HLC) };
    }
    for (let i = 0; i < reviews; i += 1) yield answer(T0 + i * 250_000, 1_600_000_000_000 + (i % cards) * 7);
}

function buildFleet() {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(join(dir, 'collections'), { recursive: true });
    const templates = {};
    for (const [name, sizes] of Object.entries(PROFILES)) {
        templates[name] = join(dir, `${name}.sqlite`);
        const db = new CollectionDb(templates[name]);
        db.transaction(() => {
            for (const { k, id, ident, f } of collection(sizes)) {
                db.put(k, id, ident, 1, JSON.stringify(Object.fromEntries(Object.entries(f).map(([group, [value, hlc]]) => [group, [value, hlc, 1]]))));
            }
            db.setUsn(1);
        });
        db.close();
    }
    const store = new AccountStore(join(dir, 'accounts.sqlite'));
    const now = Date.now();
    const fleet = [];
    store.transaction(() => {
        for (let i = 0; i < users; i += 1) {
            const id = `user-${i}`;
            store.insertUser({ id, email: `u${i}@example.com`, name: `U${i}`, passwordHash: '', emailVerifiedAt: now, createdAt: now, updatedAt: now, googleSub: null, appleSub: null });
            const devices = ['iphone', 'web'].map((name) => {
                const token = newSessionToken();
                store.insertSession({ tokenHash: hashToken(token), userId: id, createdAt: now, lastUsedAt: now, expiresAt: now + 30 * 86_400_000, client: name });
                return { token, device: `${name}-${i}-device`, since: 1 };
            });
            const share = (i * 37) % 100;
            const profile = i < 5 ? null : share < 40 ? 'light' : share < 85 ? 'typical' : 'heavy';
            // The first five accounts are new: the "link" phase fills them.
            if (profile) copyFileSync(templates[profile], join(dir, 'collections', `${id}.sqlite`), constants.COPYFILE_FICLONE);
            fleet.push(devices);
        }
    });
    store.close();
    return fleet;
}

console.log(`building ${users} accounts ...`);
const fleet = buildFleet();
const call = client(port);
const server = spawn(process.execPath, ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', '--max-old-space-size=768', join(ROOT, 'server/account/main.ts')], {
    env: {
        PATH: process.env.PATH, ACCOUNT_SECRET: 'load-test-secret-0123456789-0123456789', ACCOUNT_PORT: String(port), TRUST_PROXY: '1',
        ACCOUNT_DATABASE: join(dir, 'accounts.sqlite'), ACCOUNT_BACKUP_MINUTES: '5',
        ...(process.env.NO_BACKUP ? {} : { ACCOUNT_BACKUP_DIR: join(dir, 'backup') }),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
});
const serverLines = [];
for (const stream of [server.stdout, server.stderr]) stream.on('data', (chunk) => serverLines.push(...String(chunk).split('\n').filter(Boolean)));
process.on('exit', () => server.kill('SIGKILL'));

const spawned = performance.now();
for (;;) {
    if (await call('/v1/health').then(() => true, () => false)) break;
    if (server.exitCode !== null) throw new Error(serverLines.join('\n'));
    await sleep(50);
}
const report = { users, devices: users * 2, start: `${((performance.now() - spawned) / 1000).toFixed(2)} s` };
console.log('start', report.start);

const probe = new Worker(new URL(import.meta.url), { workerData: { port } });
const stalls = () => new Promise((done) => {
    probe.once('message', done);
    probe.postMessage('take');
});
const usage = () => {
    const [time, rss] = execFileSync('ps', ['-o', 'time=,rss=', '-p', String(server.pid)], { encoding: 'utf8' }).trim().split(/\s+/);
    return { cpu: time.split(':').reduce((total, part) => total * 60 + Number(part), 0), rss: Math.round(Number(rss) / 1024), at: performance.now() };
};
async function phase(name, work) {
    await stalls();
    const before = usage();
    const detail = await work();
    const after = usage();
    const waited = await stalls();
    report[name] = {
        ...detail,
        seconds: ((after.at - before.at) / 1000).toFixed(1),
        cpuPctOfOneCore: ((100 * (after.cpu - before.cpu)) / ((after.at - before.at) / 1000)).toFixed(1),
        rssMB: after.rss,
        otherRequestsWaited: ms(waited),
        stalledOver100ms: waited.filter((value) => value > 100).length,
    };
    console.log(name, report[name]);
}

const latency = { push: [], pull: [], seen: [] };
const errors = {};
const failed = (error) => { errors[error.message] = (errors[error.message] ?? 0) + 1; };
let stop = false;
let waits = 0;
let pullPlain = 0;
let pullWire = 0;

async function register(device) {
    const state = await call('/v1/sync/state?format=1', device);
    device.since = state.usn;
}

async function longPoll(devices, device) {
    while (!stop) {
        try {
            const reply = await call(`/v1/sync/wait?since=${device.since}`, device);
            waits += 1;
            if (reply.usn > device.since) {
                const started = performance.now();
                const page = await call(`/v1/sync/pull?since=${device.since}`, device);
                latency.pull.push(performance.now() - started);
                pullPlain += page.plain;
                pullWire += page.wire;
                if (devices.pushedAt) latency.seen.push(performance.now() - devices.pushedAt);
                device.since = page.usn;
            }
        } catch (error) {
            if (!stop) failed(error);
            await sleep(500);
        }
    }
}

let nextAnswer = Date.now();
async function pushAnswers(devices, device, count) {
    const objs = [];
    for (let i = 0; i < count; i += 1) {
        const card = 1_600_000_000_000 + Math.floor(Math.random() * 1_500) * 7;
        nextAnswer += 1;
        objs.push(answer(nextAnswer - 1e9, card), { k: 'ccard', id: String(card), ident: null, f: cardGroups(Date.now() * HLC + i) });
    }
    const started = performance.now();
    devices.pushedAt = started;
    try {
        const reply = await call('/v1/sync/push', { ...device, body: { format: 1, objs } });
        latency.push.push(performance.now() - started);
        if (reply.ownUsn === device.since + 1) device.since = reply.ownUsn;
    } catch (error) {
        failed(error);
    }
}

await phase('connect', async () => {
    const active = fleet.slice(5);
    for (let i = 0; i < active.length; i += 50) await Promise.all(active.slice(i, i + 50).flat().map((device) => register(device).catch(failed)));
    // Gently: macOS lets only 128 connections wait to be accepted.
    for (let i = 0; i < active.length; i += 25) {
        for (const devices of active.slice(i, i + 25)) for (const device of devices) void longPoll(devices, device);
        await sleep(20);
    }
    await sleep(2_000);
    return { errors: { ...errors } };
});

await phase('steady', async () => {
    waits = 0;
    const end = performance.now() + seconds * 1000;
    const running = new Set();
    let due = 0;
    while (performance.now() < end) {
        due += rate / 100;
        while (due >= Math.random()) {
            due -= 1;
            const devices = fleet[5 + Math.floor(Math.random() * (users - 5))];
            const job = pushAnswers(devices, devices[Math.random() < 0.6 ? 0 : 1], Math.random() < 0.02 ? 150 : 3);
            running.add(job);
            job.finally(() => running.delete(job));
        }
        await sleep(10);
    }
    await Promise.all(running);
    await sleep(500);
    return { pushes: latency.push.length, waits, push: ms(latency.push), pull: ms(latency.pull), otherDeviceSees: ms(latency.seen), errors: { ...errors } };
});

await phase('link', async () => {
    const parts = [];
    let part = [];
    let bytes = 0;
    for (const object of collection(PROFILES.heavy)) {
        part.push(object);
        bytes += JSON.stringify(object).length + 1;
        if (bytes > 768 * 1024) {
            parts.push(part);
            part = [];
            bytes = 0;
        }
    }
    parts.push(part);
    const total = [];
    const pulls = [];
    await Promise.all(fleet.slice(0, 5).map(async ([phone, web], index) => {
        await register(phone);
        await register(web);
        const started = performance.now();
        for (let i = 0; i < parts.length; i += 1) {
            await call('/v1/sync/push', { ...phone, body: { format: 1, objs: parts[i], batch: { id: `batch-${index}-link`, part: i, final: i === parts.length - 1 } } });
        }
        total.push(performance.now() - started);
        const pullStarted = performance.now();
        let cursor = '';
        let received = 0;
        do {
            const page = await call(`/v1/sync/pull?since=0${cursor && `&cursor=${cursor}`}`, web);
            received += page.objs.length;
            pullPlain += page.plain;
            pullWire += page.wire;
            cursor = page.next;
        } while (cursor);
        if (received !== 9_575 + 4_000 + 120_000) throw new Error(`the second device got ${received} objects`);
        pulls.push(performance.now() - pullStarted);
    }));
    return { parts: parts.length, upload: ms(total), secondDeviceDownload: ms(pulls) };
});

await phase('signIn', async () => {
    const took = [];
    await Promise.all(Array.from({ length: 100 }, async (_, i) => {
        const started = performance.now();
        await call('/v1/register', { ip: `198.51.100.${i}`, body: { name: 'Yük Testi', email: `yeni${i}@example.com`, password: 'kirmizi-elma-42', consent: true, locale: 'tr' } }).catch(failed);
        took.push(performance.now() - started);
    }));
    return { register: ms(took), errors: { ...errors } };
});

report.pullBytes = `${(pullWire / 1e6).toFixed(1)} MB sent for ${(pullPlain / 1e6).toFixed(1)} MB of JSON`;
stop = true;
const stopping = performance.now();
server.kill('SIGTERM');
await new Promise((done) => { if (server.exitCode !== null) done(); else server.once('exit', done); });
report.stop = `${((performance.now() - stopping) / 1000).toFixed(2)} s`;
report.server = serverLines.filter((line) => /backup|error|failed|vitals/i.test(line)).slice(-8);
console.log(JSON.stringify(report, null, 2));
// The accounts are copied last; a short run on a new fleet ends before every collection is copied.
if (!process.env.NO_BACKUP && !existsSync(join(dir, 'backup/accounts.sqlite'))) console.log('the first backup had not finished when the run ended');
process.exit(0);
