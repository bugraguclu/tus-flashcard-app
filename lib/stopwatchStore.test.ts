import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import initSqlJs from 'sql.js';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';

const dbHolder = vi.hoisted(() => ({ db: null as any }));

vi.mock('./db', () => ({ getDB: () => dbHolder.db }));

import {
    deleteStudySession,
    finishStoredStopwatch,
    startStoredStopwatch,
    fetchStudySessionsBetween,
    insertStudySession,
    latestStudyPass,
    loadRunningStopwatch,
    loadStopwatchPrefs,
    readStudySessionsForBackup,
    recentStudySubjects,
    replaceStudySessions,
    saveRunningStopwatch,
    saveStopwatchPrefs,
    saveStoredStopwatchAs,
    updateStudySession,
} from './stopwatchStore';
import { DEFAULT_STOPWATCH_PREFS, finishForgottenStopwatch, pauseStopwatch, startStopwatch, type StudySessionDraft } from './stopwatch';

const MINUTE = 60_000;
const T0 = new Date('2026-10-03T09:00:00').getTime();

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let db: SyncDb;

beforeAll(async () => {
    SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' });
});

beforeEach(() => {
    dbHolder.db = createAppDb(SQL);
    db = dbHolder.db;
});

afterEach(() => {
    db.close();
});

function draft(subject: string, startMs: number, studyMinutes: number, pass = 1): StudySessionDraft {
    return {
        subject, kind: 'pass', pass, startMs, endMs: startMs + studyMinutes * MINUTE,
        studyMs: studyMinutes * MINUTE, breakMs: 0, breakCount: 0, note: '',
    };
}

describe('study sessions', () => {
    it('stores a session and reads it back in its window', () => {
        const record = insertStudySession(draft('Fizyoloji', T0, 50), 'timer', T0 + 50 * MINUTE);
        expect(record.id).toBe(T0 + 50 * MINUTE);
        expect(fetchStudySessionsBetween(T0 - MINUTE, T0 + MINUTE)).toEqual([record]);
        expect(fetchStudySessionsBetween(T0 + 2 * 60 * MINUTE, T0 + 3 * 60 * MINUTE)).toEqual([]);
    });

    it('finds a session that started before the window but runs into it', () => {
        insertStudySession(draft('Anatomi', T0, 120), 'timer', T0);
        expect(fetchStudySessionsBetween(T0 + 60 * MINUTE, T0 + 90 * MINUTE)).toHaveLength(1);
    });

    it('gives every session its own id, even two saved in the same millisecond', () => {
        const first = insertStudySession(draft('Anatomi', T0, 10), 'manual', T0);
        const second = insertStudySession(draft('Anatomi', T0 + 20 * MINUTE, 10), 'manual', T0);
        expect(second.id).toBe(first.id + 1);
    });

    it('repairs a draft whose end is earlier than its own time, and refuses one without a subject', () => {
        const record = insertStudySession({ ...draft('Patoloji', T0, 30), endMs: T0 }, 'manual', T0);
        expect(record.endMs).toBe(T0 + 30 * MINUTE);
        expect(() => insertStudySession(draft('   ', T0, 30), 'manual', T0)).toThrow();
    });

    it('stores the type, break count and note, cleaning the note and clamping the count', () => {
        const record = insertStudySession(
            { ...draft('Farmakoloji', T0, 40), kind: 'questions', breakMs: 10 * MINUTE, endMs: T0 + 50 * MINUTE, breakCount: 500, note: `  ${'x'.repeat(120)}` },
            'manual',
            T0 + 50 * MINUTE,
        );
        expect(record).toMatchObject({ kind: 'questions', breakCount: 99, note: 'x'.repeat(100) });
        expect(readStudySessionsForBackup()).toEqual([record]);
    });

    it('stores an unknown type as "N. Tekrar"', () => {
        const record = insertStudySession({ ...draft('Anatomi', T0, 10), kind: 'nap' as never }, 'manual', T0);
        expect(record.kind).toBe('pass');
    });

    it('edits the type, break count and note of a session', () => {
        const record = insertStudySession(draft('Biyokimya', T0, 30), 'timer', T0);
        updateStudySession(record.id, { ...draft('Biyokimya', T0, 30), kind: 'video', breakCount: 3, note: 'Enzimler videosu' });
        expect(readStudySessionsForBackup()).toEqual([{ ...record, kind: 'video', breakCount: 3, note: 'Enzimler videosu' }]);
        updateStudySession(record.id, draft('Biyokimya', T0, 30));
        expect(readStudySessionsForBackup()).toEqual([record]);
    });

    it('edits and deletes a session by id', () => {
        const record = insertStudySession(draft('Biyokimya', T0, 30), 'timer', T0);
        updateStudySession(record.id, draft('Biyokimya', T0, 45, 2));
        const [edited] = readStudySessionsForBackup();
        expect(edited).toMatchObject({ id: record.id, source: 'timer', pass: 2, studyMs: 45 * MINUTE });
        deleteStudySession(record.id);
        expect(readStudySessionsForBackup()).toEqual([]);
    });

    it('continues a subject from the pass of its latest session', () => {
        insertStudySession(draft('Dahiliye', T0, 30, 1), 'timer', T0);
        insertStudySession(draft('Dahiliye', T0 + 60 * MINUTE, 30, 2), 'timer', T0 + 60 * MINUTE);
        expect(latestStudyPass('Dahiliye')).toBe(2);
        expect(latestStudyPass('Pediatri')).toBeNull();
    });

    it('continues the pass from the latest "N. Tekrar" session, not from a session of another type', () => {
        insertStudySession(draft('Dahiliye', T0, 30, 3), 'timer', T0);
        insertStudySession({ ...draft('Dahiliye', T0 + 60 * MINUTE, 30, 1), kind: 'questions' }, 'manual', T0 + 60 * MINUTE);
        expect(latestStudyPass('Dahiliye')).toBe(3);
        insertStudySession({ ...draft('Pediatri', T0, 30, 2), kind: 'video' }, 'manual', T0);
        expect(latestStudyPass('Pediatri')).toBeNull();
    });

    it('lists recent subjects newest first without repeats', () => {
        insertStudySession(draft('Anatomi', T0, 10), 'timer', T0);
        insertStudySession(draft('Fizyoloji', T0 + 30 * MINUTE, 10), 'timer', T0 + 30 * MINUTE);
        insertStudySession(draft('Anatomi', T0 + 60 * MINUTE, 10), 'timer', T0 + 60 * MINUTE);
        expect(recentStudySubjects(5)).toEqual(['Anatomi', 'Fizyoloji']);
        expect(recentStudySubjects(1)).toEqual(['Anatomi']);
    });

    it('replaces every session with a restored set', () => {
        insertStudySession(draft('Anatomi', T0, 10), 'timer', T0);
        const restored = {
            id: 42, subject: 'Mikrobiyoloji', kind: 'course' as const, pass: 3, startMs: T0, endMs: T0 + 20 * MINUTE,
            studyMs: 15 * MINUTE, breakMs: 5 * MINUTE, breakCount: 2, note: 'Dershane notları', source: 'manual' as const,
        };
        replaceStudySessions([restored]);
        expect(readStudySessionsForBackup()).toEqual([restored]);
    });

    it('restores a session saved before the type, break count and note as "N. Tekrar" without them', () => {
        const older = { id: 43, subject: 'Patoloji', pass: 2, startMs: T0, endMs: T0 + 20 * MINUTE, studyMs: 20 * MINUTE, breakMs: 0, source: 'timer' as const };
        replaceStudySessions([older]);
        expect(readStudySessionsForBackup()).toEqual([{ ...older, kind: 'pass', breakCount: 0, note: '' }]);
    });
});

describe('preferences and the running stopwatch', () => {
    it('reads defaults until something is saved, then what was saved', () => {
        expect(loadStopwatchPrefs()).toEqual(DEFAULT_STOPWATCH_PREFS);
        const saved = saveStopwatchPrefs({ ...DEFAULT_STOPWATCH_PREFS, dailyGoalMinutes: 390, examDate: '2027-03-21' });
        expect(loadStopwatchPrefs()).toEqual(saved);
        expect(saved.dailyGoalMinutes).toBe(390);
    });

    it('keeps the running stopwatch until it is cleared', () => {
        const state = startStopwatch('Farmakoloji', 1, T0, 'pastQuestions');
        saveRunningStopwatch(state);
        expect(loadRunningStopwatch()).toEqual(state);
        saveRunningStopwatch(null);
        expect(loadRunningStopwatch()).toBeNull();
    });
});


describe('stopwatch transitions are atomic and retryable', () => {
    it('does not report a running stopwatch or preferences as saved when SQLite rejects them', () => {
        db.execSync("CREATE TRIGGER reject_settings BEFORE INSERT ON settings BEGIN SELECT RAISE(ABORT, 'disk full'); END;");
        expect(() => saveRunningStopwatch(startStopwatch('Anatomi', 1, T0))).toThrow('disk full');
        expect(() => saveStopwatchPrefs(DEFAULT_STOPWATCH_PREFS)).toThrow('disk full');
    });

    it('does not mistake a read error for an idle stopwatch', () => {
        const spy = vi.spyOn(db, 'getFirstSync').mockImplementation(() => { throw new Error('read failed'); });
        expect(() => loadRunningStopwatch()).toThrow('read failed');
        expect(() => loadStopwatchPrefs()).toThrow('read failed');
        spy.mockRestore();
    });

    it('starts once and never replaces an existing session on a second tap', () => {
        const first = startStoredStopwatch('Anatomi', 2, 'video', T0);
        const second = startStoredStopwatch('Patoloji', 1, 'pass', T0 + MINUTE);
        expect(first.running).toEqual(startStopwatch('Anatomi', 2, T0, 'video'));
        expect(second).toEqual(first);
        expect(loadRunningStopwatch()).toEqual(first.running);
        expect(loadStopwatchPrefs().plan).toEqual({ subject: 'Anatomi', pass: 2, kind: 'video' });
    });

    it('rolls the remembered choice back if the stopwatch cannot be started', () => {
        saveStopwatchPrefs(DEFAULT_STOPWATCH_PREFS);
        db.execSync("CREATE TRIGGER reject_running BEFORE INSERT ON settings WHEN NEW.key = 'tus_stopwatch_running_v1' BEGIN SELECT RAISE(ABORT, 'disk full'); END;");
        expect(() => startStoredStopwatch('Anatomi', 2, 'video', T0)).toThrow('disk full');
        expect(loadRunningStopwatch()).toBeNull();
        expect(loadStopwatchPrefs()).toEqual(DEFAULT_STOPWATCH_PREFS);
    });

    it('keeps a forgotten stopwatch with under five minutes of study until its corrected session is saved', () => {
        // Studied two minutes, went on a break and never came back: "Evet, unuttum".
        const state = pauseStopwatch(startStopwatch('Patoloji', 1, T0), T0 + 2 * MINUTE);
        saveRunningStopwatch(state);
        const forgotten = finishForgottenStopwatch(state);
        expect(forgotten.studyMs).toBe(2 * MINUTE);
        // The editor moves the end to when the study really ended: 40 minutes in.
        const corrected: StudySessionDraft = { ...forgotten, endMs: T0 + 40 * MINUTE, studyMs: 40 * MINUTE, breakSpans: undefined };
        const saved = saveStoredStopwatchAs(corrected, T0 + 6 * 60 * MINUTE);
        expect(saved).toMatchObject({ subject: 'Patoloji', source: 'timer', studyMs: 40 * MINUTE });
        expect(loadRunningStopwatch()).toBeNull();
        expect(readStudySessionsForBackup()).toEqual([saved]);
        // A second save (a double tap) has no stopwatch left to replace.
        expect(() => saveStoredStopwatchAs(corrected)).toThrow('No running stopwatch');
        expect(readStudySessionsForBackup()).toHaveLength(1);
    });

    it('leaves the stopwatch running when its corrected session cannot be saved', () => {
        const state = startStopwatch('Patoloji', 1, T0);
        saveRunningStopwatch(state);
        db.execSync("CREATE TRIGGER reject_session BEFORE INSERT ON study_sessions BEGIN SELECT RAISE(ABORT, 'disk full'); END;");
        const draft: StudySessionDraft = { subject: 'Patoloji', kind: 'pass', pass: 1, startMs: T0, endMs: T0 + 30 * MINUTE, studyMs: 30 * MINUTE, breakMs: 0, breakCount: 0, note: '' };
        expect(() => saveStoredStopwatchAs(draft)).toThrow('disk full');
        expect(loadRunningStopwatch()).toEqual(state);
    });

    it('saves a finished session only once even when Finish is invoked twice', () => {
        const state = startStopwatch('Farmakoloji', 3, T0, 'questions');
        saveRunningStopwatch(state);
        const saved = finishStoredStopwatch(T0 + 50 * MINUTE);
        expect(saved).toMatchObject({ subject: 'Farmakoloji', kind: 'questions', pass: 3, studyMs: 50 * MINUTE });
        expect(loadRunningStopwatch()).toBeNull();
        expect(finishStoredStopwatch(T0 + 51 * MINUTE)).toBeNull();
        expect(readStudySessionsForBackup()).toEqual([saved]);
    });

    it('keeps the running session and removes the partial save if clearing it fails', () => {
        const state = startStopwatch('Farmakoloji', 3, T0);
        saveRunningStopwatch(state);
        db.execSync("CREATE TRIGGER reject_clear BEFORE DELETE ON settings WHEN OLD.key = 'tus_stopwatch_running_v1' BEGIN SELECT RAISE(ABORT, 'disk full'); END;");
        expect(() => finishStoredStopwatch(T0 + 50 * MINUTE)).toThrow('disk full');
        expect(loadRunningStopwatch()).toEqual(state);
        expect(readStudySessionsForBackup()).toEqual([]);
        db.execSync('DROP TRIGGER reject_clear;');
        expect(finishStoredStopwatch(T0 + 51 * MINUTE)?.studyMs).toBe(51 * MINUTE);
        expect(readStudySessionsForBackup()).toHaveLength(1);
    });

    it('keeps the stopwatch if inserting the session fails, and discards only confirmed short sessions', () => {
        const state = startStopwatch('Patoloji', 1, T0);
        saveRunningStopwatch(state);
        db.execSync("CREATE TRIGGER reject_session BEFORE INSERT ON study_sessions BEGIN SELECT RAISE(ABORT, 'disk full'); END;");
        expect(() => finishStoredStopwatch(T0 + 5 * MINUTE)).toThrow('disk full');
        expect(loadRunningStopwatch()).toEqual(state);
        expect(finishStoredStopwatch(T0 + 5 * MINUTE - 1)).toBeNull();
        expect(loadRunningStopwatch()).toBeNull();
        expect(readStudySessionsForBackup()).toEqual([]);
    });
});


it('keeps the TUS Buddy five-minute timer boundary exact', () => {
    saveRunningStopwatch(startStopwatch('Anatomi', 1, T0));
    expect(finishStoredStopwatch(T0 + 5 * MINUTE - 1)).toBeNull();
    saveRunningStopwatch(startStopwatch('Anatomi', 1, T0));
    expect(finishStoredStopwatch(T0 + 5 * MINUTE)?.studyMs).toBe(5 * MINUTE);
    expect(readStudySessionsForBackup()).toHaveLength(1);
});
