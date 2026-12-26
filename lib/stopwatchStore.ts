/**
 * Persistence for the Kronometre: stored sessions in `study_sessions`, the learner's preferences
 * and the stopwatch that is still running, both kept as keys of the SQLite settings table.
 *
 * The running stopwatch is deliberately not part of backups: a restore brings back finished
 * sessions, never a clock that started on another day.
 */

import { getDB } from './db';
import { getDbSetting } from './dbSettings';
import type { StopwatchProgram } from './stopwatchProgram';
import { editedBreakSpans, normalizeBreakSpans, serializeBreakSpans } from './studyBreakSpans';
import {
    MIN_SESSION_MS,
    finishForgottenStopwatch,
    finishStopwatch,
    startStopwatch,
    clampBreakCount,
    clampPass,
    isValidStudySessionRecord,
    normalizeStopwatchPrefs,
    normalizeStudyKind,
    normalizeStudyNote,
    normalizeSubjectName,
    parseRunningStopwatch,
    setStopwatchDetails,
    studySubjectKey,
    touchStopwatch,
    withStudySessionDefaults,
    type RunningStopwatch,
    type StopwatchPrefs,
    type StudyKind,
    type StudySessionDraft,
    type StudySessionRecord,
    type StudySessionRow,
    type StudySessionSource,
} from './stopwatch';

const PREFS_KEY = 'tus_stopwatch_prefs_v1';
const RUNNING_KEY = 'tus_stopwatch_running_v1';
/** Sessions "Çalışmaları Temizle" removed, kept until the learner restores them. */
/** Where "Çalışmaları Temizle" keeps the sessions it removed, for "Geri Yükle". */
export const CLEARED_STUDY_SESSIONS_KEY = 'tus_study_sessions_cleared_v1';
const CLEARED_KEY = CLEARED_STUDY_SESSIONS_KEY;

const SESSION_COLUMNS = 'id, subject, kind, pass, startMs, endMs, studyMs, breakMs, breakCount, note, source, breakSpans';
const SESSION_PLACEHOLDERS = '?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?';

function sessionValues(record: StudySessionRecord): unknown[] {
    return [
        record.id, record.subject, record.kind, record.pass, record.startMs, record.endMs,
        record.studyMs, record.breakMs, record.breakCount, record.note, record.source,
        serializeBreakSpans(record.breakSpans),
    ];
}

// Unlike optional metadata, the stopwatch must distinguish a failed read/write from success.
function readSetting(key: string): string | null {
    return getDB().getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key)?.value ?? null;
}

function writeSetting(key: string, value: string): void {
    getDB().runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', key, value);
}

function transition<T>(write: () => T): T {
    const db = getDB();
    db.execSync('SAVEPOINT stopwatch_transition;');
    try {
        const result = write();
        db.execSync('RELEASE SAVEPOINT stopwatch_transition;');
        return result;
    } catch (error) {
        db.execSync('ROLLBACK TO SAVEPOINT stopwatch_transition;');
        db.execSync('RELEASE SAVEPOINT stopwatch_transition;');
        throw error;
    }
}

export function loadStopwatchPrefs(): StopwatchPrefs {
    const raw = readSetting(PREFS_KEY);
    if (!raw) return normalizeStopwatchPrefs(null);
    try {
        return normalizeStopwatchPrefs(JSON.parse(raw));
    } catch {
        return normalizeStopwatchPrefs(null);
    }
}

/** Store the preferences after normalizing them, and return what was stored. */
export function saveStopwatchPrefs(prefs: StopwatchPrefs): StopwatchPrefs {
    const normalized = normalizeStopwatchPrefs(prefs);
    writeSetting(PREFS_KEY, JSON.stringify(normalized));
    return normalized;
}

export function loadRunningStopwatch(): RunningStopwatch | null {
    return parseRunningStopwatch(readSetting(RUNNING_KEY));
}

/** Persist the running stopwatch, or forget it when `state` is null. */
export function saveRunningStopwatch(state: RunningStopwatch | null): void {
    if (state) {
        writeSetting(RUNNING_KEY, JSON.stringify(state));
        return;
    }
    getDB().runSync('DELETE FROM settings WHERE key = ?', RUNNING_KEY);
}

/** Start and remember the choice together; an already running session always wins. */
export function startStoredStopwatch(subject: string, pass: number, kind: StudyKind, nowMs = Date.now(), program?: StopwatchProgram) {
    return transition(() => {
        const prefs = loadStopwatchPrefs();
        const existing = loadRunningStopwatch();
        if (existing) return { running: existing, prefs };
        const running = startStopwatch(subject, pass, nowMs, kind, program);
        if (!running.subject) throw new Error('Invalid study subject');
        const nextPrefs = saveStopwatchPrefs({ ...prefs, ...(program ? { program } : {}), plan: { subject: running.subject, kind: running.kind, pass: running.pass } });
        saveRunningStopwatch(running);
        return { running, prefs: nextPrefs };
    });
}

/**
 * Correct the running session's subject, type and note. The next start offers the corrected
 * subject and type, not the one chosen by mistake. Nothing happens if no stopwatch runs.
 */
export function updateStoredStopwatchDetails(
    details: Pick<RunningStopwatch, 'subject' | 'kind' | 'pass' | 'note'>,
    nowMs = Date.now(),
): void {
    transition(() => {
        const current = loadRunningStopwatch();
        if (!current) return;
        const next = touchStopwatch(setStopwatchDetails(current, details), nowMs);
        saveRunningStopwatch(next);
        saveStopwatchPrefs({ ...loadStopwatchPrefs(), plan: { subject: next.subject, kind: next.kind, pass: next.pass } });
    });
}

/**
 * Save and clear as one SQLite operation. Retrying Finish cannot insert the same session twice.
 * `forgotten`: the learner said they left it running, so it ends where it started to look
 * forgotten (`finishForgottenStopwatch`) instead of now.
 */
export function finishStoredStopwatch(nowMs = Date.now(), forgotten = false): StudySessionRecord | null {
    return transition(() => {
        const running = loadRunningStopwatch();
        if (!running) return null;
        const draft = forgotten ? finishForgottenStopwatch(running) : finishStopwatch(running, nowMs);
        const record = draft.studyMs >= MIN_SESSION_MS ? insertStudySession(draft, 'timer', nowMs) : null;
        saveRunningStopwatch(null);
        return record;
    });
}

/**
 * Save a stopwatch as the session the learner corrected and clear it, as one SQLite operation. Used
 * when a forgotten stopwatch measured less than five minutes of study: rather than dropping it,
 * the learner moves its end in the editor and the corrected session replaces the stopwatch.
 */
export function saveStoredStopwatchAs(draft: StudySessionDraft, nowMs = Date.now()): StudySessionRecord {
    return transition(() => {
        if (!loadRunningStopwatch()) throw new Error('No running stopwatch');
        const record = insertStudySession(draft, 'timer', nowMs);
        saveRunningStopwatch(null);
        return record;
    });
}

function readRecords(sql: string, ...params: unknown[]): StudySessionRecord[] {
    return getDB()
        .getAllSync<StudySessionRow>(sql, ...params)
        .filter(isValidStudySessionRecord)
        .map(withStudySessionDefaults);
}

/**
 * A row id for a new session: its creation time, as Anki ids are, moved past the newest id so a
 * restored backup holding later ids (or two saves in one millisecond) can never collide.
 */
function nextSessionId(nowMs: number): number {
    const row = getDB().getFirstSync<{ maxId: number | null }>('SELECT MAX(id) AS maxId FROM study_sessions');
    return Math.max(Math.floor(nowMs), (row?.maxId ?? 0) + 1);
}

function sanitizeDraft(draft: StudySessionDraft): StudySessionDraft {
    const studyMs = Math.max(0, Math.round(draft.studyMs));
    const breakMs = Math.max(0, Math.round(draft.breakMs));
    const startMs = Math.round(draft.startMs);
    const endMs = Math.max(Math.round(draft.endMs), startMs + studyMs + breakMs);
    const breakSpans = normalizeBreakSpans(draft.breakSpans, startMs, endMs, breakMs);
    return {
        subject: normalizeSubjectName(draft.subject),
        kind: normalizeStudyKind(draft.kind),
        pass: clampPass(draft.pass),
        startMs,
        endMs,
        studyMs,
        breakMs,
        breakCount: clampBreakCount(draft.breakCount),
        note: normalizeStudyNote(draft.note),
        ...(breakSpans.length > 0 ? { breakSpans } : {}),
    };
}

export function insertStudySession(
    draft: StudySessionDraft,
    source: StudySessionSource,
    nowMs: number = Date.now(),
): StudySessionRecord {
    const record: StudySessionRecord = { id: nextSessionId(nowMs), source, ...sanitizeDraft(draft) };
    if (!isValidStudySessionRecord(record)) throw new Error('Invalid study session');
    getDB().runSync(`INSERT INTO study_sessions (${SESSION_COLUMNS}) VALUES (${SESSION_PLACEHOLDERS})`, ...sessionValues(record));
    return record;
}

/**
 * Rewrite an existing session in place; its id and source stay as they were. A draft from the
 * editor carries no break times: the session keeps those of its own that still fit the edit.
 */
export function updateStudySession(id: number, draft: StudySessionDraft): void {
    const existing = draft.breakSpans === undefined ? readStudySession(id) : null;
    const clean = sanitizeDraft(existing ? { ...draft, breakSpans: editedBreakSpans(existing, sanitizeDraft(draft)) } : draft);
    const probe = { id, source: 'manual', ...clean };
    if (!isValidStudySessionRecord(probe)) throw new Error('Invalid study session');
    getDB().runSync(
        `UPDATE study_sessions SET subject = ?, kind = ?, pass = ?, startMs = ?, endMs = ?, studyMs = ?, breakMs = ?,
            breakCount = ?, note = ?, breakSpans = ? WHERE id = ?`,
        clean.subject, clean.kind, clean.pass, clean.startMs, clean.endMs, clean.studyMs, clean.breakMs,
        clean.breakCount, clean.note, serializeBreakSpans(clean.breakSpans), id,
    );
}

export function readStudySession(id: number): StudySessionRecord | null {
    return readRecords(`SELECT ${SESSION_COLUMNS} FROM study_sessions WHERE id = ?`, id)[0] ?? null;
}

/** Reinsert the exact row after a failed durable deletion, without overwriting another record. */
export function restoreStudySessionRecord(record: StudySessionRecord): void {
    if (!isValidStudySessionRecord(record)) throw new Error('Invalid study session');
    getDB().runSync(`INSERT INTO study_sessions (${SESSION_COLUMNS}) VALUES (${SESSION_PLACEHOLDERS})`, ...sessionValues(record));
}

export function deleteStudySession(id: number): void {
    getDB().runSync('DELETE FROM study_sessions WHERE id = ?', id);
}

/** Sessions that overlap `[startMs, endMs]`, oldest first. */
export function fetchStudySessionsBetween(startMs: number, endMs: number): StudySessionRecord[] {
    if (!(endMs > startMs)) return [];
    return readRecords(
        `SELECT ${SESSION_COLUMNS} FROM study_sessions WHERE endMs >= ? AND startMs <= ? ORDER BY startMs ASC, id ASC`,
        startMs,
        endMs,
    );
}

/**
 * The pass of the latest "N. Tekrar" session of a subject, so a new session continues where it
 * stopped. Sessions of another type (question practice, a video lesson...) do not move it.
 */
export function latestStudyPass(subject: string): number | null {
    // Subjects compare as `studySubjectKey` does (`Fizyoloji` is `FİZYOLOJİ`), which SQLite's
    // own case folding cannot do for Turkish letters, so the newest sessions are read and folded.
    const key = studySubjectKey(subject);
    if (!key) return null;
    const rows = getDB().getAllSync<{ subject: string; pass: number }>(
        `SELECT subject, pass FROM study_sessions WHERE kind = 'pass' ORDER BY startMs DESC, id DESC`,
    );
    const row = rows.find((candidate) => studySubjectKey(candidate.subject) === key);
    return row ? clampPass(row.pass) : null;
}

/** Subjects of the most recent sessions, newest first and without repeats, however they are spelt. */
export function recentStudySubjects(limit: number): string[] {
    const max = Math.max(1, Math.floor(limit));
    const rows = getDB().getAllSync<{ subject: string }>(
        `SELECT subject FROM study_sessions GROUP BY subject ORDER BY MAX(startMs) DESC`,
    );
    const seen = new Set<string>();
    const subjects: string[] = [];
    for (const { subject } of rows) {
        const key = typeof subject === 'string' ? studySubjectKey(subject) : '';
        if (!key || seen.has(key)) continue;
        seen.add(key);
        subjects.push(subject);
        if (subjects.length >= max) break;
    }
    return subjects;
}

// --- Çalışmaları Temizle ---

/** When a study day starts: its date at the rollover hour, local time. */
function studyDayStartMs(ymd: string, rolloverHour: number, dayOffset = 0): number {
    const [year, month, day] = ymd.split('-').map(Number);
    return new Date(year, month - 1, day + dayOffset, rolloverHour).getTime();
}

/**
 * Sessions that started on a study day from `fromYmd` through `throughYmd`, both included, newest
 * first. A day turns over at the rollover hour, as in the Study Calendar, so a session past
 * midnight belongs to the day it started on.
 */
export function studySessionsStartedBetween(fromYmd: string, throughYmd: string, rolloverHour: number): StudySessionRecord[] {
    if (throughYmd < fromYmd) return [];
    return readRecords(
        `SELECT ${SESSION_COLUMNS} FROM study_sessions WHERE startMs >= ? AND startMs < ? ORDER BY startMs DESC, id DESC`,
        studyDayStartMs(fromYmd, rolloverHour),
        studyDayStartMs(throughYmd, rolloverHour, 1),
    );
}

/**
 * The sessions cleared so far and not restored. Throws when the stored list cannot be read, so a
 * later clear never overwrites sessions it could not keep.
 */
export function loadClearedStudySessions(): StudySessionRecord[] {
    const raw = getDbSetting(CLEARED_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('Temizlenen çalışmalar okunamadı.');
    return parsed.filter(isValidStudySessionRecord).map(withStudySessionDefaults);
}

/**
 * Remove the sessions that started in the range, keeping them for "Geri Yükle". The kept copy is
 * written in the same transaction that deletes them, and earlier clears stay restorable too. The
 * running stopwatch is not a stored session and is never touched. Returns how many were removed.
 */
export function clearStudySessions(fromYmd: string, throughYmd: string, rolloverHour: number): number {
    const removed = studySessionsStartedBetween(fromYmd, throughYmd, rolloverHour);
    if (removed.length === 0) return 0;
    const kept = loadClearedStudySessions();
    const keptIds = new Set(kept.map((session) => session.id));
    const archive = [...kept, ...removed.filter((session) => !keptIds.has(session.id))];
    const db = getDB();
    db.execSync('BEGIN TRANSACTION;');
    try {
        // Written directly, not through setDbSetting, which swallows a failure: the sessions must
        // not be deleted unless their copy is stored.
        db.runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', CLEARED_KEY, JSON.stringify(archive));
        for (const session of removed) db.runSync('DELETE FROM study_sessions WHERE id = ?', session.id);
        db.execSync('COMMIT;');
    } catch (error) {
        db.execSync('ROLLBACK;');
        throw error;
    }
    return removed.length;
}

/**
 * Put every cleared session back and forget the kept copy. A session already in the table (an
 * interrupted restore) is not added twice; a different session that took its id since is kept,
 * and the cleared one comes back under a new id. Returns how many sessions were added.
 */
export function restoreClearedStudySessions(nowMs: number = Date.now()): number {
    const cleared = loadClearedStudySessions();
    const db = getDB();
    let restored = 0;
    db.execSync('BEGIN TRANSACTION;');
    try {
        for (const session of cleared) {
            const existing = db.getFirstSync<{ startMs: number; subject: string }>(
                'SELECT startMs, subject FROM study_sessions WHERE id = ?',
                session.id,
            );
            if (existing && existing.startMs === session.startMs && existing.subject === session.subject) continue;
            const record = existing ? { ...session, id: nextSessionId(nowMs) } : session;
            db.runSync(`INSERT INTO study_sessions (${SESSION_COLUMNS}) VALUES (${SESSION_PLACEHOLDERS})`, ...sessionValues(record));
            restored += 1;
        }
        db.runSync('DELETE FROM settings WHERE key = ?', CLEARED_KEY);
        db.execSync('COMMIT;');
    } catch (error) {
        db.execSync('ROLLBACK;');
        throw error;
    }
    return restored;
}

// --- Backup ---

export function readStudySessionsForBackup(): StudySessionRecord[] {
    return readRecords(`SELECT ${SESSION_COLUMNS} FROM study_sessions ORDER BY id`);
}

/**
 * Replace every stored session. Runs inside the restore's own transaction. Rows from a backup
 * made before the type, break count and note existed come back as "N. Tekrar", with no breaks
 * counted and no note.
 */
export function replaceStudySessions(rows: readonly StudySessionRow[]): void {
    const db = getDB();
    db.execSync('DELETE FROM study_sessions;');
    for (const row of rows) {
        db.runSync(`INSERT INTO study_sessions (${SESSION_COLUMNS}) VALUES (${SESSION_PLACEHOLDERS})`, ...sessionValues(withStudySessionDefaults(row)));
    }
}
