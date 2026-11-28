import { commitCollectionWrite } from './collectionWrite';
import { deleteStudySession, insertStudySession, readStudySession, restoreStudySessionRecord, updateStudySession, loadRunningStopwatch, loadStopwatchPrefs, saveRunningStopwatch, saveStopwatchPrefs } from './stopwatchStore';

/** A stopwatch action is acknowledged only after durable storage, including IndexedDB on web. */
export async function commitStopwatchWrite<T>(write: () => T, undoSession?: (result: T) => void): Promise<T> {
    const beforeRunning = loadRunningStopwatch();
    const beforePrefs = loadStopwatchPrefs();
    return commitCollectionWrite(write, (result) => {
        undoSession?.(result);
        saveRunningStopwatch(beforeRunning);
        saveStopwatchPrefs(beforePrefs);
    });
}


export async function saveStudySessionDurably(draft: import('./stopwatch').StudySessionDraft, recordId: number | null): Promise<void> {
    if (recordId === null) {
        await commitCollectionWrite(() => insertStudySession(draft, 'manual'), (record) => deleteStudySession(record.id));
        return;
    }
    const before = readStudySession(recordId);
    if (!before) throw new Error('Study session no longer exists');
    await commitCollectionWrite(() => updateStudySession(recordId, draft), () => updateStudySession(recordId, before));
}

export async function deleteStudySessionDurably(recordId: number): Promise<void> {
    const before = readStudySession(recordId);
    if (!before) return;
    await commitCollectionWrite(() => deleteStudySession(recordId), () => restoreStudySessionRecord(before));
}
