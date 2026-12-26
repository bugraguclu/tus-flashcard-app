import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { Logger } from './mailer.ts';
import { MediaService } from './media.ts';
import { MediaFolders } from './mediaStore.ts';
import { AccountStore } from './store.ts';
import { SyncService } from './sync.ts';
import { SyncCollections } from './syncStore.ts';
import { countUnownedFiles, finishDeletions, removeAccountFiles, runJobs } from './upkeep.ts';

const SILENT: Logger = { info: () => undefined, warn: () => undefined, error: () => undefined };
const cleanups: Array<() => void> = [];

afterEach(() => {
    for (const cleanup of cleanups.splice(0).reverse()) cleanup();
});

/** Two accounts, each with a collection and a media folder on the disk. */
function setup() {
    const root = mkdtempSync(join(tmpdir(), 'tusankim-upkeep-'));
    const store = new AccountStore(join(root, 'accounts.sqlite'));
    const collections = new SyncCollections(join(root, 'collections'));
    const folders = new MediaFolders(join(root, 'media'));
    cleanups.push(() => {
        collections.closeAll();
        folders.closeAll();
        store.close();
        rmSync(root, { recursive: true, force: true });
    });
    for (const id of ['alice', 'bob']) {
        store.insertUser({ id, email: `${id}@example.com`, name: id, passwordHash: '', emailVerifiedAt: null, createdAt: 1, updatedAt: 1, googleSub: null, appleSub: null });
        collections.get(id).setUsn(1);
        folders.get(id);
    }
    const files = {
        store,
        sync: new SyncService({ accounts: store, collections, log: SILENT }),
        media: new MediaService({ folders, log: SILENT }),
        syncDirectory: collections.dir,
        mediaDirectory: folders.dir,
    };
    const remains = (id: string) => existsSync(join(collections.dir, `${id}.sqlite`)) || existsSync(join(folders.dir, id));
    return { root, store, collections, folders, files, remains };
}

describe('deleted accounts', () => {
    it('are finished by the next round when the process stopped half-way', () => {
        const { store, files, remains } = setup();
        store.transaction(() => store.deleteUser('bob', 5));
        expect(remains('bob')).toBe(true);

        finishDeletions(files);
        expect(remains('bob')).toBe(false);
        expect(remains('alice')).toBe(true);
        expect(store.deletedAccountIds()).toEqual([]);
    });

    it('stay on the list until every file is gone', () => {
        const { store, files, remains } = setup();
        store.transaction(() => store.deleteUser('bob', 5));
        const failing = { ...files, media: { deleteUser: () => { throw new Error('disk error'); } } };
        expect(() => removeAccountFiles(failing, 'bob')).toThrow('disk error');
        expect(store.deletedAccountIds()).toEqual(['bob']);
        finishDeletions(files);
        expect(remains('bob')).toBe(false);
    });

    it('leave nothing behind while sync is turned off', () => {
        const { store, collections, folders, files, remains } = setup();
        collections.closeAll();
        folders.closeAll();
        store.transaction(() => store.deleteUser('bob', 5));
        finishDeletions({ ...files, sync: null, media: null });
        expect(remains('bob')).toBe(false);
        expect(remains('alice')).toBe(true);
    });
});

describe('files nobody seems to own', () => {
    it('are counted and never removed: the account database may be the wrong one', () => {
        const { root, collections, folders, files, remains } = setup();
        const empty = new AccountStore(join(root, 'empty.sqlite'));
        cleanups.push(() => empty.close());
        expect(countUnownedFiles({ store: files.store, collections, folders })).toBe(0);
        expect(countUnownedFiles({ store: empty, collections, folders })).toBe(2);
        finishDeletions({ ...files, store: empty });
        expect(remains('alice') && remains('bob')).toBe(true);
    });
});

describe('jobs', () => {
    it('run even when an earlier one fails', () => {
        const done: string[] = [];
        const errors: string[] = [];
        runJobs({
            first: () => { throw new Error('no'); },
            second: () => done.push('second'),
        }, { ...SILENT, error: (message) => { errors.push(message); } });
        expect(done).toEqual(['second']);
        expect(errors).toEqual(['[account] upkeep: first failed']);
    });
});
