import initSqlJs from 'sql.js';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';
const storage = vi.hoisted(() => ({ db: null as any, flush: vi.fn(), readOnly: vi.fn() }));
vi.mock('./db', () => ({ getDB: () => storage.db, flushDatabaseWrites: storage.flush, readOnlyTabMessage: storage.readOnly }));
import { clearStudySessionsDurably, deleteStudySessionDurably, restoreClearedStudySessionsDurably, saveStudySessionDurably } from './stopwatchWrites';
import { insertStudySession, loadClearedStudySessions, readStudySessionsForBackup } from './stopwatchStore';
import { type StudySessionDraft } from './stopwatch';
const T0 = 1_800_000_000_000;
const draft: StudySessionDraft = { subject: 'Anatomi', kind: 'pass', pass: 1, startMs: T0, endMs: T0 + 600_000, studyMs: 600_000, breakMs: 0, breakCount: 0, note: '' };
let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let db: SyncDb;
beforeAll(async () => { SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' }); });
beforeEach(() => {
    storage.db = db = createAppDb(SQL);
    storage.flush.mockReset().mockResolvedValue(undefined);
    storage.readOnly.mockReset().mockReturnValue(null);
});
afterEach(() => db.close());

it('removes an uncommitted manual recording so a retry inserts only one', async () => {
    storage.flush.mockRejectedValueOnce(new Error('Quota exceeded'));
    await expect(saveStudySessionDurably(draft, null)).rejects.toThrow('Quota exceeded');
    expect(readStudySessionsForBackup()).toEqual([]);
    await saveStudySessionDurably(draft, null);
    expect(readStudySessionsForBackup()).toHaveLength(1);
});
it('restores every field and the source when an edited session cannot commit', async () => {
    const original = insertStudySession(draft, 'timer', T0);
    storage.flush.mockRejectedValueOnce(new Error('Quota exceeded'));
    await expect(saveStudySessionDurably({ ...draft, subject: 'Patoloji', studyMs: 300_000, note: 'edited' }, original.id)).rejects.toThrow();
    expect(readStudySessionsForBackup()).toEqual([original]);
});
it('restores the same recording and id when deletion cannot commit', async () => {
    const original = insertStudySession(draft, 'manual', T0);
    storage.flush.mockRejectedValueOnce(new Error('Quota exceeded'));
    await expect(deleteStudySessionDurably(original.id)).rejects.toThrow();
    expect(readStudySessionsForBackup()).toEqual([original]);
    await deleteStudySessionDurably(original.id);
    expect(readStudySessionsForBackup()).toEqual([]);
});
it('rejects read-only manual writes before changing data', async () => {
    storage.readOnly.mockReturnValue('Read only');
    await expect(saveStudySessionDurably(draft, null)).rejects.toThrow('Read only');
    expect(readStudySessionsForBackup()).toEqual([]);
});

describe('Çalışmaları Temizle', () => {
    const range = () => {
        const ymd = new Date(T0).toLocaleDateString('sv-SE');
        return [ymd, ymd] as const;
    };
    it('clears and restores through the durable commit', async () => {
        const original = insertStudySession(draft, 'timer', T0);
        const [from, through] = range();
        expect(await clearStudySessionsDurably(from, through, 0)).toBe(1);
        expect(storage.flush).toHaveBeenCalledTimes(1);
        expect(readStudySessionsForBackup()).toEqual([]);
        expect(await restoreClearedStudySessionsDurably(T0)).toBe(1);
        expect(storage.flush).toHaveBeenCalledTimes(2);
        expect(readStudySessionsForBackup()).toEqual([original]);
        expect(loadClearedStudySessions()).toEqual([]);
    });
    it('puts the sessions and the kept copy back when the clear cannot commit', async () => {
        const original = insertStudySession(draft, 'timer', T0);
        const [from, through] = range();
        storage.flush.mockRejectedValueOnce(new Error('Quota exceeded'));
        await expect(clearStudySessionsDurably(from, through, 0)).rejects.toThrow('Quota exceeded');
        expect(readStudySessionsForBackup()).toEqual([original]);
        expect(loadClearedStudySessions()).toEqual([]);
    });
    it('keeps the cleared copy and adds nothing when the restore cannot commit', async () => {
        const original = insertStudySession(draft, 'timer', T0);
        const [from, through] = range();
        await clearStudySessionsDurably(from, through, 0);
        storage.flush.mockRejectedValueOnce(new Error('Quota exceeded'));
        await expect(restoreClearedStudySessionsDurably(T0)).rejects.toThrow('Quota exceeded');
        expect(readStudySessionsForBackup()).toEqual([]);
        expect(loadClearedStudySessions()).toEqual([original]);
    });
    it('rejects a read-only tab before clearing anything', async () => {
        insertStudySession(draft, 'timer', T0);
        storage.readOnly.mockReturnValue('Read only');
        const [from, through] = range();
        await expect(clearStudySessionsDurably(from, through, 0)).rejects.toThrow('Read only');
        expect(readStudySessionsForBackup()).toHaveLength(1);
    });
});
