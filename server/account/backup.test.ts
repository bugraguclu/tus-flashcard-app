import { existsSync, mkdtempSync, readdirSync, rmSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { runBackup } from './backup.ts';
import { BackupRunner } from './backupWorker.ts';
import type { Logger } from './mailer.ts';
import { AccountStore } from './store.ts';
import { SyncCollections } from './syncStore.ts';

const SILENT: Logger = { info: () => undefined, warn: () => undefined, error: () => undefined };
const roots: string[] = [];
const stores: AccountStore[] = [];

function setup() {
    const root = mkdtempSync(join(tmpdir(), 'tusankim-backup-'));
    roots.push(root);
    const accountsPath = join(root, 'data', 'accounts.sqlite');
    const store = new AccountStore(accountsPath);
    stores.push(store);
    // Only these accounts exist; any other collection file is an orphan.
    for (const id of ['alice', 'bob']) {
        store.insertUser({ id, email: `${id}@example.com`, name: id, passwordHash: '', emailVerifiedAt: null, createdAt: 1, updatedAt: 1, googleSub: null, appleSub: null });
    }
    const collections = new SyncCollections(join(root, 'data', 'collections'));
    const dir = join(root, 'backup');
    const paths = { dir, accountsPath, collectionsDir: collections.dir };
    return { root, store, collections, dir, paths, run: () => runBackup(paths, SILENT) };
}

function usnOf(path: string): number {
    const db = new DatabaseSync(path, { readOnly: true });
    try {
        return Number((db.prepare("SELECT v FROM meta WHERE k = 'usn'").get() as { v: number } | undefined)?.v ?? 0);
    } finally {
        db.close();
    }
}

function epochOf(path: string): number {
    const db = new DatabaseSync(path, { readOnly: true });
    try {
        return Number((db.prepare("SELECT v FROM meta WHERE k = 'epoch'").get() as { v: number }).v);
    } finally {
        db.close();
    }
}

afterEach(() => {
    for (const store of stores.splice(0)) store.close();
    for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('server snapshots', () => {
    it('copies the account database and every collection as whole, openable files', () => {
        const { collections, dir, run } = setup();
        collections.get('alice').setUsn(7);
        collections.get('bob').setUsn(3);

        const result = run();

        expect(result).toMatchObject({ collectionsCopied: 2, collectionsRemoved: 0, failures: 0 });
        expect(usnOf(join(dir, 'collections', 'alice.sqlite'))).toBe(7);
        expect(usnOf(join(dir, 'collections', 'bob.sqlite'))).toBe(3);
        const copy = new DatabaseSync(join(dir, 'accounts.sqlite'), { readOnly: true });
        expect((copy.prepare('PRAGMA integrity_check').get() as { integrity_check: string }).integrity_check).toBe('ok');
        copy.close();
        expect(readdirSync(join(dir, 'collections')).sort()).toEqual(['alice.sqlite', 'bob.sqlite']);
        collections.closeAll();
    });

    it('copies again only the collections that changed since their last copy', () => {
        const { collections, dir, run } = setup();
        collections.get('alice').setUsn(1);
        collections.get('bob').setUsn(1);
        run();
        // Make the existing copies look newer than any write so far, then change only alice.
        const later = new Date(Date.now() + 60_000);
        for (const name of ['alice', 'bob']) utimesSync(join(dir, 'collections', `${name}.sqlite`), later, later);
        collections.get('alice').setUsn(2);
        const path = join(collections.dir, 'alice.sqlite');
        const evenLater = new Date(Date.now() + 120_000);
        utimesSync(path, evenLater, evenLater);
        if (existsSync(`${path}-wal`)) utimesSync(`${path}-wal`, evenLater, evenLater);

        expect(run().collectionsCopied).toBe(1);
        expect(usnOf(join(dir, 'collections', 'alice.sqlite'))).toBe(2);
        collections.closeAll();
    });

    it("removes a deleted account's copy and leftover temporary files", () => {
        const { collections, dir, run } = setup();
        collections.get('alice').setUsn(1);
        collections.get('bob').setUsn(1);
        run();
        collections.delete('bob');

        const result = run();

        expect(result.collectionsRemoved).toBe(1);
        expect(readdirSync(join(dir, 'collections'))).toEqual(['alice.sqlite']);
        collections.closeAll();
    });

    it('gives every copy a new epoch, so a restore is noticed by the devices', () => {
        const { collections, dir, run } = setup();
        const live = collections.get('alice');
        live.setUsn(4);
        run();
        const copyEpoch = epochOf(join(dir, 'collections', 'alice.sqlite'));
        expect(copyEpoch).toBeGreaterThan(0);
        expect(copyEpoch).not.toBe(live.epoch());
        collections.closeAll();
    });

    it('does not copy, and removes, a collection that no account owns', () => {
        const { collections, dir, run } = setup();
        collections.get('alice').setUsn(1);
        collections.get('ghost').setUsn(1);
        run();
        expect(readdirSync(join(dir, 'collections'))).toEqual(['alice.sqlite']);
        collections.closeAll();
    });

    it('does not copy a collection again because somebody only opened it', () => {
        const { collections, run } = setup();
        collections.get('alice').setUsn(1);
        collections.closeAll();
        expect(run().collectionsCopied).toBe(1);
        // Opening makes a new, empty write-ahead log; nothing was written.
        expect(collections.get('alice').usn()).toBe(1);
        expect(run().collectionsCopied).toBe(0);
        collections.closeAll();
    });

    it('copies while the server holds the file open in the middle of a write', () => {
        const { collections, dir, run } = setup();
        const live = collections.get('alice');
        live.setUsn(4);
        live.begin();
        live.setUsn(5);
        expect(run()).toMatchObject({ collectionsCopied: 1, failures: 0 });
        live.commit();
        expect(usnOf(join(dir, 'collections', 'alice.sqlite'))).toBe(4);
        expect(live.usn()).toBe(5);
        collections.closeAll();
    });
});

describe('the backup thread', () => {
    const logger = () => {
        const lines: string[] = [];
        const add = (message: string) => { lines.push(message); };
        return { lines, log: { info: add, warn: add, error: add } as Logger };
    };

    it('copies on its own thread and joins a run already in progress', async () => {
        const { collections, dir, paths } = setup();
        collections.get('alice').setUsn(9);
        const { lines, log } = logger();
        const runner = new BackupRunner(paths, log);
        const first = runner.run();
        expect(runner.run()).toBe(first);
        await first;
        expect(lines).toEqual([expect.stringMatching(/backup: 1 collections copied, 0 removed, 0 failures/)]);
        expect(usnOf(join(dir, 'collections', 'alice.sqlite'))).toBe(9);
        collections.closeAll();
    });

    it('includes, when stopping, what changed after the run in progress started', async () => {
        const { collections, dir, paths } = setup();
        collections.get('alice').setUsn(1);
        const { log } = logger();
        const runner = new BackupRunner(paths, log);
        await runner.run();
        const later = new Date(Date.now() + 5_000);
        collections.get('alice').setUsn(2);
        collections.closeAll();
        utimesSync(join(collections.dir, 'alice.sqlite'), later, later);
        await runner.finalRun(20_000);
        expect(usnOf(join(dir, 'collections', 'alice.sqlite'))).toBe(2);
    });

    it('gives up on the last snapshot when its time is over', async () => {
        const { collections, paths } = setup();
        collections.get('alice').setUsn(1);
        const { lines, log } = logger();
        await new BackupRunner(paths, log).finalRun(0);
        expect(lines.some((line) => /cut off by the shutdown/.test(line))).toBe(true);
        collections.closeAll();
    });
});
