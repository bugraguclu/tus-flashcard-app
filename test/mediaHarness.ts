// Devices with files, on top of test/syncHarness.ts: the app's own media round against the
// server's own media service, each device with a file store in memory.
import { createHash } from 'node:crypto';
import type { SqlJsStatic } from 'sql.js';
import { MediaService, type MediaServiceDeps } from '../server/account/media.ts';
import { MediaFolders } from '../server/account/mediaStore.ts';
import type { MediaFiles } from '../lib/mediaFiles';
import { runMediaRound, type MediaRoundOptions, type MediaRoundResult, type MediaTransport } from '../lib/sync/mediaRun';
import { forgetLocalMedia } from '../lib/sync/mediaState';
import { SyncWorld, TestClient, TransportError, type DbHolder } from './syncHarness';

const SILENT = { info: () => undefined, warn: () => undefined, error: () => undefined };

export const shaOf = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

export class MediaWorld extends SyncWorld {
    folders: MediaFolders;
    media: MediaService;
    private readonly deps: Partial<MediaServiceDeps>;
    private readonly mediaDir: string;

    constructor(mediaDir: string, deps: Partial<MediaServiceDeps> = {}) {
        super();
        this.mediaDir = mediaDir;
        this.deps = deps;
        this.folders = new MediaFolders(mediaDir);
        this.media = this.service_();
    }

    private service_(): MediaService {
        return new MediaService({
            folders: this.folders, log: SILENT, now: () => this.serverNow(), announceMs: 0, freeBytes: () => Number.MAX_SAFE_INTEGER, ...this.deps,
        });
    }

    /** The server process stops, `work` changes its files, and it starts again. */
    restart(work: () => void = () => undefined): void {
        this.folders.closeAll();
        work();
        this.folders = new MediaFolders(this.mediaDir);
        this.media = this.service_();
    }

    /** name → hash of every name in use, and whether its file is whole. */
    names(): Record<string, string> {
        const reply = this.media.list(this.userId, '0', null);
        return Object.fromEntries(reply.files.filter((file) => !file.del).map((file) => [file.name, file.ready ? file.sha : `${file.sha} (missing)`]).sort());
    }
}

export class MediaClient extends TestClient {
    /** This device's media folder. */
    readonly stored = new Map<string, Uint8Array>();
    readonly parts = new Map<string, Uint8Array>();
    /** Requests that carried file bytes. */
    chunks = 0;
    /** Makes writing a file here fail, as on a full disk. */
    diskFull = false;
    private readonly mediaWorld: MediaWorld;

    constructor(SQL: SqlJsStatic, world: MediaWorld, holder: DbHolder, name: string) {
        super(SQL, world, holder, name);
        this.mediaWorld = world;
    }

    private write(map: Map<string, Uint8Array>, key: string, bytes: Uint8Array): void {
        if (this.diskFull) throw new Error('disk full');
        map.set(key, Uint8Array.from(bytes));
    }

    /** The learner adds or replaces a file, as the editor or an import does. */
    addFile(name: string, bytes: Uint8Array): void {
        this.stored.set(name, Uint8Array.from(bytes));
        try { forgetLocalMedia(this.db, [name]); } catch { /* sync is not on yet */ }
    }

    readonly files: MediaFiles = {
        sliceBytes: 64 * 1024,
        list: async () => [...this.stored.keys()],
        size: async (name) => this.stored.get(name)?.length ?? null,
        read: async (name, offset, length) => this.stored.get(name)?.slice(offset, offset + length) ?? null,
        copy: async (from, to) => this.write(this.stored, to, this.stored.get(from)!),
        remove: async (name) => { this.stored.delete(name); },
        partSize: async (sha) => this.parts.get(sha)?.length ?? 0,
        readPart: async (sha, offset, length) => this.parts.get(sha)?.slice(offset, offset + length) ?? null,
        appendPart: async (sha, offset, bytes) => {
            const before = this.parts.get(sha) ?? new Uint8Array(0);
            if (offset !== before.length) throw new Error('a gap in a received file');
            this.write(this.parts, sha, Buffer.concat([before, bytes]));
        },
        finishPart: async (sha, name) => {
            this.write(this.stored, name, this.parts.get(sha)!);
            this.parts.delete(sha);
        },
        dropPart: async (sha) => { this.parts.delete(sha); },
        clearParts: async () => { this.parts.clear(); },
    };

    readonly mediaTransport: MediaTransport = {
        claim: async (files) => this.request(() => this.mediaWorld.media.claim(this.mediaWorld.userId, this.deviceId, structuredClone(files))),
        list: async (since, cursor) => this.request(() => this.mediaWorld.media.list(this.mediaWorld.userId, String(since), cursor)),
        release: async (names) => this.request(() => this.mediaWorld.media.release(this.mediaWorld.userId, this.deviceId, names)),
        put: async (sha, offset, bytes) => this.request(() => {
            this.chunks += 1;
            return this.mediaWorld.media.put(this.mediaWorld.userId, this.deviceId, `${sha}:${offset}`, bytes);
        }),
        get: async (sha, offset) => this.request(() => {
            this.chunks += 1;
            return this.mediaWorld.media.get(this.mediaWorld.userId, `${sha}:${offset}`);
        }),
    };

    /** One media round; null when the network failed part-way. */
    async syncMedia(options: MediaRoundOptions = {}): Promise<MediaRoundResult | null> {
        this.activate();
        try {
            return await runMediaRound(this.env, this.mediaTransport, this.files, { release: () => true, pause: async () => undefined, ...options });
        } catch (error) {
            if (error instanceof TransportError) return null;
            throw error;
        }
    }

    /** What the app does after a change: names, notes, files. */
    async syncAll(): Promise<MediaRoundResult | null> {
        const settled = await this.sync();
        return this.syncMedia({ release: () => settled !== null });
    }
}

/** Syncs notes and files everywhere until nothing changes any more. */
export async function syncAllUntilQuiet(clients: readonly MediaClient[], maxPasses = 12): Promise<void> {
    let before = '';
    for (let pass = 0; pass < maxPasses; pass += 1) {
        for (const client of clients) {
            if (!await client.syncAll()) throw new Error(`${client.name} could not sync`);
        }
        const now = JSON.stringify(clients.map((client) => [
            client.db.getAllSync('SELECT * FROM sync_media ORDER BY name'),
            client.db.getAllSync('SELECT id, sfld, data FROM notes ORDER BY id'),
            [...client.stored.keys()].sort(),
        ]));
        if (now === before) return;
        before = now;
    }
    throw new Error('files did not settle');
}
