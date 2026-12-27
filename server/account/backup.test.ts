import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, utimesSync } from 'node:fs';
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

/** Dates the last write to a collection an hour back, as on a server where the run comes later. */
function settle(collections: SyncCollections, userId: string, at = new Date(Date.now() - 3_600_000)): Date {
    const path = join(collections.dir, `${userId}.sqlite`);
    utimesSync(path, at, at);
    if (existsSync(`${path}-wal`)) utimesSync(`${path}-wal`, at, at);
    return at;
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
        settle(collections, 'alice');
        settle(collections, 'bob');
        run();
        expect(run().collectionsCopied).toBe(0);
        collections.get('alice').setUsn(2);

        expect(run().collectionsCopied).toBe(1);
        expect(usnOf(join(dir, 'collections', 'alice.sqlite'))).toBe(2);
        collections.closeAll();
    });

    it("removes a deleted account's copy and leftover temporary files", () => {
        const { store, collections, dir, run } = setup();
        collections.get('alice').setUsn(1);
        collections.get('bob').setUsn(1);
        run();
        store.transaction(() => store.deleteUser('bob', 2));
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

    it('keeps what looks wrong: a collection no account owns, and the copy of one that went missing', () => {
        const { collections, dir, run } = setup();
        collections.get('alice').setUsn(1);
        collections.get('ghost').setUsn(1);
        run();
        collections.delete('alice');
        expect(run()).toMatchObject({ collectionsRemoved: 0, failures: 0 });
        expect(readdirSync(join(dir, 'collections')).sort()).toEqual(['alice.sqlite', 'ghost.sqlite']);
        collections.closeAll();
    });

    it('takes a change that arrives while the collection is being copied on the next run', () => {
        const { collections, dir, run } = setup();
        collections.get('alice').setUsn(1);
        settle(collections, 'alice');
        // A push lands after the copy was read and before it is in place.
        const { prepare } = DatabaseSync.prototype;
        let pushed = false;
        DatabaseSync.prototype.prepare = function patched(this: DatabaseSync, sql: string) {
            if (!pushed && sql.includes("VALUES ('epoch'")) {
                pushed = true;
                collections.get('alice').setUsn(2);
            }
            return prepare.call(this, sql);
        };
        try {
            run();
        } finally {
            DatabaseSync.prototype.prepare = prepare;
        }
        expect(pushed).toBe(true);
        expect(usnOf(join(dir, 'collections', 'alice.sqlite'))).toBe(1);
        run();
        expect(usnOf(join(dir, 'collections', 'alice.sqlite'))).toBe(2);
        collections.closeAll();
    });

    it('takes a change the clock cannot tell from the one just copied', () => {
        const { collections, dir, run } = setup();
        collections.get('alice').setUsn(1);
        const at = settle(collections, 'alice', new Date());
        run();
        // The file clock moves in steps of some milliseconds: both writes carry the same time.
        collections.get('alice').setUsn(2);
        settle(collections, 'alice', at);
        run();
        expect(usnOf(join(dir, 'collections', 'alice.sqlite'))).toBe(2);
        collections.closeAll();
    });

    it('never writes over the backup of another account database', () => {
        const { root, collections, dir, run } = setup();
        collections.get('alice').setUsn(5);
        run();
        // The server comes up on an empty volume, and somebody signs up on it.
        const wrong = new AccountStore(join(root, 'wrong', 'accounts.sqlite'));
        stores.push(wrong);
        wrong.insertUser({ id: 'carol', email: 'carol@example.com', name: 'carol', passwordHash: '', emailVerifiedAt: null, createdAt: 1, updatedAt: 1, googleSub: null, appleSub: null });
        const empty = new SyncCollections(join(root, 'wrong', 'collections'));
        const errors: unknown[] = [];
        const result = runBackup({ dir, accountsPath: wrong.path, collectionsDir: empty.dir }, { error: (_, error) => { errors.push(error); } });
        expect(result).toMatchObject({ collectionsCopied: 0, collectionsRemoved: 0, failures: 1 });
        expect(String(errors[0])).toMatch(/another account database/);
        expect(usnOf(join(dir, 'collections', 'alice.sqlite'))).toBe(5);

        // The backup itself, restored, goes on being backed up in the same place.
        cpSync(dir, join(root, 'restored'), { recursive: true });
        const restored = new AccountStore(join(root, 'restored', 'accounts.sqlite'));
        stores.push(restored);
        expect(runBackup({ dir, accountsPath: restored.path, collectionsDir: join(root, 'restored', 'collections') }, SILENT).failures).toBe(0);
        collections.closeAll();
    });

    it('does not copy a collection again because somebody only opened it', () => {
        const { collections, run } = setup();
        collections.get('alice').setUsn(1);
        collections.closeAll();
        settle(collections, 'alice');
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
