import { commitCollectionWrite } from './collectionWrite';
import { getDB } from './db';
import { getDbSetting } from './dbSettings';
import {
    clearStudySessions,
    deleteStudySession,
    insertStudySession,
    CLEARED_STUDY_SESSIONS_KEY,
    loadRunningStopwatch,
    loadStopwatchPrefs,
    readStudySession,
    readStudySessionsForBackup,
    restoreClearedStudySessions,
    restoreStudySessionRecord,
    saveRunningStopwatch,
    saveStopwatchPrefs,
    studySessionsStartedBetween,
    updateStudySession,
} from './stopwatchStore';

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

/** `stopwatchStore`'s key for the sessions "Çalışmaları Temizle" keeps for "Geri Yükle". */
const CLEARED_SESSIONS_KEY = CLEARED_STUDY_SESSIONS_KEY;

/** Put the kept copy of cleared sessions back as it was, or remove it if there was none. */
function putBackClearedArchive(raw: string | null): void {
    if (raw === null) getDB().runSync('DELETE FROM settings WHERE key = ?', CLEARED_SESSIONS_KEY);
    else getDB().runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', CLEARED_SESSIONS_KEY, raw);
}

/**
 * "Çalışmaları Temizle": clears the sessions that started in the range and returns how many, only
 * once storage holds the change. If it cannot be stored, the sessions and the kept copy go back.
 */
export async function clearStudySessionsDurably(fromYmd: string, throughYmd: string, rolloverHour: number): Promise<number> {
    const removed = studySessionsStartedBetween(fromYmd, throughYmd, rolloverHour);
    const archiveBefore = getDbSetting(CLEARED_SESSIONS_KEY);
    return commitCollectionWrite(
        () => clearStudySessions(fromYmd, throughYmd, rolloverHour),
        (count) => {
            if (count === 0) return;
            for (const session of removed) {
                deleteStudySession(session.id);
                restoreStudySessionRecord(session);
            }
            putBackClearedArchive(archiveBefore);
        },
    );
}

/** "Geri Yükle": puts every cleared session back, only acknowledged once storage holds it. */
export async function restoreClearedStudySessionsDurably(nowMs: number = Date.now()): Promise<number> {
    const idsBefore = new Set(readStudySessionsForBackup().map((session) => session.id));
    const archiveBefore = getDbSetting(CLEARED_SESSIONS_KEY);
    return commitCollectionWrite(
        () => restoreClearedStudySessions(nowMs),
        () => {
            for (const session of readStudySessionsForBackup()) {
                if (!idsBefore.has(session.id)) deleteStudySession(session.id);
            }
            putBackClearedArchive(archiveBefore);
        },
    );
}
