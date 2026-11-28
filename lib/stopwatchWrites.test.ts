import initSqlJs from 'sql.js';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';
const storage = vi.hoisted(() => ({ db: null as any, flush: vi.fn(), readOnly: vi.fn() }));
vi.mock('./db', () => ({ getDB: () => storage.db, flushDatabaseWrites: storage.flush, readOnlyTabMessage: storage.readOnly }));
import { deleteStudySessionDurably, saveStudySessionDurably } from './stopwatchWrites';
import { insertStudySession, readStudySessionsForBackup } from './stopwatchStore';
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
