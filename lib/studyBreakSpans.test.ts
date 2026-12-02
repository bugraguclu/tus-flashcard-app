import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import initSqlJs from 'sql.js';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';

const dbHolder = vi.hoisted(() => ({ db: null as any }));

vi.mock('./db', () => ({ getDB: () => dbHolder.db }));

import {
    alignStopwatchToClock,
    finishStopwatch,
    isValidStudySessionRecord,
    parseRunningStopwatch,
    pauseStopwatch,
    resumeStopwatch,
    startStopwatch,
    stopwatchElapsed,
    touchStopwatch,
} from './stopwatch';
import {
    finishStoredStopwatch,
    insertStudySession,
    latestStudyPass,
    readStudySession,
    readStudySessionsForBackup,
    recentStudySubjects,
    replaceStudySessions,
    saveRunningStopwatch,
    updateStudySession,
} from './stopwatchStore';
import { editedBreakSpans, normalizeBreakSpans, studySpans, validBreakSpans } from './studyBreakSpans';
import { pendingStopwatchReminders } from './stopwatchReminderTimes';
import { sessionCodec } from './sync/syncCodecsOther';
import { analyzeStudyPeriod, apportion, repetitionGroups, sharePercents } from './studyAnalysis';
import { computeTodayPlanProgress } from './todayPlanProgress';
import type { StudyPlanBlock } from './studyPlans';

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

/** Study 20 min, break 10 (cards on it), study 15, break 5, study 10. */
function stopwatchWithBreaks() {
    let state = startStopwatch('Anatomi', 1, T0);
    state = pauseStopwatch(state, T0 + 20 * MINUTE);
    state = resumeStopwatch(state, T0 + 30 * MINUTE);
    state = pauseStopwatch(state, T0 + 45 * MINUTE);
    state = resumeStopwatch(state, T0 + 50 * MINUTE);
    return state;
}

describe('break times (A1)', () => {
    it('keeps each ended break as a span and saves them with the session', () => {
        const state = stopwatchWithBreaks();
        expect(state.breakSpans).toEqual([
            { startMs: T0 + 20 * MINUTE, endMs: T0 + 30 * MINUTE },
            { startMs: T0 + 45 * MINUTE, endMs: T0 + 50 * MINUTE },
        ]);
        const draft = finishStopwatch(state, T0 + 60 * MINUTE);
        expect(draft).toMatchObject({ studyMs: 45 * MINUTE, breakMs: 15 * MINUTE, breakCount: 2 });
        expect(draft.breakSpans).toHaveLength(2);
    });

    it('closes the break a stopwatch is finished on', () => {
        const state = pauseStopwatch(startStopwatch('Anatomi', 1, T0), T0 + 30 * MINUTE);
        expect(finishStopwatch(state, T0 + 40 * MINUTE).breakSpans).toEqual([{ startMs: T0 + 30 * MINUTE, endMs: T0 + 40 * MINUTE }]);
    });

    it('survives a reload of the running stopwatch', () => {
        const state = stopwatchWithBreaks();
        expect(parseRunningStopwatch(JSON.stringify(state))?.breakSpans).toEqual(state.breakSpans);
    });

    it('stores, backs up and restores the spans', () => {
        saveRunningStopwatch(stopwatchWithBreaks());
        const record = finishStoredStopwatch(T0 + 60 * MINUTE);
        expect(record?.breakSpans).toHaveLength(2);
        expect(readStudySession(record!.id)).toEqual(record);
        const backup = readStudySessionsForBackup();
        expect(backup.every(isValidStudySessionRecord)).toBe(true);
        replaceStudySessions(JSON.parse(JSON.stringify(backup)));
        expect(readStudySession(record!.id)?.breakSpans).toEqual(record?.breakSpans);
    });

    it('reads an older session, and a backup row without spans, as having none', () => {
        const record = insertStudySession({
            subject: 'Anatomi', kind: 'pass', pass: 1, startMs: T0, endMs: T0 + 60 * MINUTE,
            studyMs: 50 * MINUTE, breakMs: 10 * MINUTE, breakCount: 1, note: '',
        }, 'manual', T0);
        expect(record.breakSpans).toBeUndefined();
        expect(readStudySession(record.id)?.breakSpans).toBeUndefined();
    });

    it('refuses spans in a backup that lie outside the session or exceed its break time', () => {
        const row = { id: 1, subject: 'Anatomi', pass: 1, startMs: T0, endMs: T0 + 60 * MINUTE, studyMs: 50 * MINUTE, breakMs: 10 * MINUTE, source: 'timer' };
        expect(isValidStudySessionRecord({ ...row, breakSpans: [{ startMs: T0 + MINUTE, endMs: T0 + 11 * MINUTE }] })).toBe(true);
        expect(isValidStudySessionRecord({ ...row, breakSpans: [{ startMs: T0 - MINUTE, endMs: T0 + 5 * MINUTE }] })).toBe(false);
        expect(isValidStudySessionRecord({ ...row, breakSpans: [{ startMs: T0, endMs: T0 + 20 * MINUTE }] })).toBe(false);
        expect(validBreakSpans([{ startMs: T0 + 5, endMs: T0 + 6 }, { startMs: T0 + 1, endMs: T0 + 2 }], T0, T0 + 10, 10)).toBe(false);
    });

    it('keeps the spans that still fit an edit, and drops them when the break total is rewritten', () => {
        saveRunningStopwatch(stopwatchWithBreaks());
        const record = finishStoredStopwatch(T0 + 60 * MINUTE)!;
        updateStudySession(record.id, { ...record, breakSpans: undefined, endMs: T0 + 70 * MINUTE });
        expect(readStudySession(record.id)?.breakSpans).toEqual(record.breakSpans);
        updateStudySession(record.id, { ...record, breakSpans: undefined, startMs: T0 + 25 * MINUTE, endMs: T0 + 70 * MINUTE });
        expect(readStudySession(record.id)?.breakSpans).toEqual([
            { startMs: T0 + 25 * MINUTE, endMs: T0 + 30 * MINUTE },
            { startMs: T0 + 45 * MINUTE, endMs: T0 + 50 * MINUTE },
        ]);
        updateStudySession(record.id, { ...record, breakSpans: undefined, breakMs: 20 * MINUTE, studyMs: 40 * MINUTE });
        expect(readStudySession(record.id)?.breakSpans).toBeUndefined();
        expect(editedBreakSpans({ breakMs: 5 }, { startMs: 0, endMs: 10, breakMs: 5 })).toEqual([]);
    });

    it('carries the spans through sync, and keeps them when an older build sends none', () => {
        saveRunningStopwatch(stopwatchWithBreaks());
        const record = finishStoredStopwatch(T0 + 60 * MINUTE)!;
        const ctx = { db } as any;
        const encoded = sessionCodec.encode(ctx, String(record.id), () => null)!;
        expect(typeof (encoded.groups.r as Record<string, unknown>).breakSpans).toBe('string');
        const older = { ...(encoded.groups.r as Record<string, unknown>) };
        delete older.breakSpans;
        sessionCodec.write(ctx, 'sess', String(record.id), String(record.id), encoded.ident, { r: older });
        expect(readStudySession(record.id)?.breakSpans).toEqual(record.breakSpans);
        sessionCodec.write(ctx, 'sess', String(record.id), String(record.id), encoded.ident, { r: { ...older, breakMs: 5 * MINUTE, studyMs: 55 * MINUTE } });
        expect(readStudySession(record.id)?.breakSpans).toBeUndefined();
        sessionCodec.write(ctx, 'sess', String(record.id), String(record.id), encoded.ident, encoded.groups);
        expect(readStudySession(record.id)?.breakSpans).toEqual(record.breakSpans);
    });

    it('reads malformed stored spans as none rather than failing the session', () => {
        expect(normalizeBreakSpans('not json', 0, 10, 10)).toEqual([]);
        expect(normalizeBreakSpans([{ startMs: 2, endMs: 8 }, { startMs: 5, endMs: 9 }], 0, 10, 10)).toEqual([
            { startMs: 2, endMs: 8 }, { startMs: 8, endMs: 9 },
        ]);
        expect(studySpans(0, 10, [{ startMs: 2, endMs: 4 }])).toEqual([{ startMs: 0, endMs: 2 }, { startMs: 4, endMs: 10 }]);
    });
});

describe('a clock set backwards (A10)', () => {
    it('goes on counting from now instead of standing still', () => {
        const running = startStopwatch('Anatomi', 1, T0);
        const back = T0 + 30 * MINUTE - 60 * MINUTE; // 30 min in, the clock goes back an hour
        expect(stopwatchElapsed(running, back).studyMs).toBe(0);
        const aligned = alignStopwatchToClock(running, back);
        expect(stopwatchElapsed(aligned, back + 10 * MINUTE).studyMs).toBe(10 * MINUTE);
        expect(aligned.startedAtMs).toBe(back);
    });

    it('keeps time already counted and shifts the breaks with the clock', () => {
        const state = stopwatchWithBreaks();
        const back = T0;
        const aligned = alignStopwatchToClock(state, back);
        expect(aligned.studyMs).toBe(state.studyMs);
        expect(aligned.breakSpans![1]!.endMs).toBe(back);
        // The screen realigns within a second of the jump; the study after it then counts.
        const paused = pauseStopwatch(aligned, back + 5 * MINUTE);
        expect(stopwatchElapsed(paused, back + 5 * MINUTE).studyMs).toBe(state.studyMs + 5 * MINUTE);
        const draft = finishStopwatch(resumeStopwatch(paused, back + 8 * MINUTE), back + 9 * MINUTE);
        expect(isValidStudySessionRecord({ id: 1, source: 'timer', ...draft })).toBe(true);
        expect(touchStopwatch(state, back).phaseStartedAtMs).toBe(back);
    });

    it('leaves a stopwatch the clock has not gone behind alone', () => {
        const state = stopwatchWithBreaks();
        expect(alignStopwatchToClock(state, T0 + 60 * MINUTE)).toBe(state);
    });
});

describe('a block reminder due within a second (A10)', () => {
    it('is still set, a second from now, while one already past is not', () => {
        const program = { mode: 'fixed' as const, studyMinutes: [60], breakMinutes: [10] };
        let state = startStopwatch('Anatomi', 1, T0, 'pass', program);
        state = pauseStopwatch(state, T0 + 60 * MINUTE - 500);
        state = resumeStopwatch(state, T0 + 70 * MINUTE);
        const now = T0 + 70 * MINUTE;
        const alerts = pendingStopwatchReminders(state, { focusMinutes: 60, breakMinutes: 10 }, {}, now);
        expect(alerts[0]).toMatchObject({ kind: 'focus', atMs: now + 1000 });
        expect(pendingStopwatchReminders(state, { focusMinutes: 60, breakMinutes: 10 }, {}, now + 2000)).toEqual([]);
    });
});

describe('subject spelling (A10)', () => {
    const session = (subject: string, startMs: number, minutes: number, pass = 1) => ({
        subject, kind: 'pass' as const, pass, startMs, endMs: startMs + minutes * MINUTE,
        studyMs: minutes * MINUTE, breakMs: 0, breakCount: 0, note: '',
    });

    it('continues a pass and lists recent subjects however the subject is spelt', () => {
        insertStudySession(session('Fizyoloji', T0, 30, 3), 'timer', T0);
        insertStudySession(session('FİZYOLOJİ', T0 + 60 * MINUTE, 30, 4), 'timer', T0 + 60 * MINUTE);
        insertStudySession(session('Anatomi', T0 + 120 * MINUTE, 30), 'timer', T0 + 120 * MINUTE);
        expect(latestStudyPass('fizyoloji')).toBe(4);
        expect(recentStudySubjects(5)).toEqual(['Anatomi', 'FİZYOLOJİ']);
    });

    it('counts one course in the analysis and its passes, under the course\'s own spelling', () => {
        const records = [
            { id: 1, source: 'timer' as const, ...session('fizyoloji', T0, 30) },
            { id: 2, source: 'timer' as const, ...session('FİZYOLOJİ', T0 + 60 * MINUTE, 20) },
        ];
        const plan: StudyPlanBlock = {
            id: 'p', title: '', subject: 'Fizyoloji', kind: 'pass', pass: 1, startMinute: 600, durationMinutes: 60,
            fromYmd: '2026-10-01', throughYmd: '2026-10-31', weekdays: [0, 1, 2, 3, 4, 5, 6],
        } as StudyPlanBlock;
        const analysis = analyzeStudyPeriod(records, [plan], { period: 'week', anchorYmd: '2026-10-03', todayYmd: '2026-10-03', subject: 'Fizyoloji', rolloverHour: 4 });
        expect(analysis.subjects).toEqual([{ subject: 'Fizyoloji', studyMs: 50 * MINUTE }]);
        expect(analysis.sessions).toHaveLength(2);
        expect(analysis.plannedMinutes).toBeGreaterThan(0);
        expect(repetitionGroups(records, 4)[0]!.subjects).toEqual([expect.objectContaining({ subject: 'Fizyoloji', studyMs: 50 * MINUTE })]);
    });
});

describe('rounding (A10)', () => {
    it('shares whole minutes so the courses add up to the total shown', () => {
        const parts = [10.7, 20.5, 30.6].map((minutes) => minutes * MINUTE);
        const minutes = apportion(parts, MINUTE).map((ms) => ms / MINUTE);
        // 61.8 minutes in all show as 61: one by one they would read 10 + 20 + 30 = 60.
        expect(minutes).toEqual([11, 20, 30]);
    });

    it('gives percents that add up to 100', () => {
        expect(sharePercents([1, 1, 1], 3)).toEqual([34, 33, 33]);
        expect(sharePercents([1, 1, 1], 3).reduce((a, b) => a + b, 0)).toBe(100);
        expect(sharePercents([1, 2], 10)).toEqual([10, 20]);
        expect(sharePercents([5], 0)).toEqual([0]);
    });

    it('has the analysis\'s courses and groups add up to its total', () => {
        const records = [7.5, 7.5, 7.5].map((minutes, index) => ({
            id: index + 1, source: 'timer' as const, subject: ['Anatomi', 'Pediatri', 'Kendi Dersim'][index]!, kind: 'pass' as const, pass: 1,
            startMs: T0 + index * 60 * MINUTE, endMs: T0 + index * 60 * MINUTE + minutes * MINUTE,
            studyMs: minutes * MINUTE, breakMs: 0, breakCount: 0, note: '',
        }));
        const analysis = analyzeStudyPeriod(records, [], { period: 'week', anchorYmd: '2026-10-03', todayYmd: '2026-10-03', subject: null, rolloverHour: 4 });
        const totalMinutes = Math.floor(analysis.studyMs / MINUTE);
        expect(analysis.subjects.reduce((sum, entry) => sum + entry.studyMs, 0) / MINUTE).toBe(totalMinutes);
        expect(analysis.sciences.reduce((sum, entry) => sum + entry.studyMs, 0) / MINUTE).toBe(totalMinutes);
    });
});

describe('Statistics plan progress counts cards as the Kronometre does', () => {
    it('fills a block with the day\'s card sessions of its subject', () => {
        const nowMs = new Date('2026-10-03T12:00:00').getTime();
        const plan = {
            id: 'p', title: '', subject: 'Anatomi', kind: 'pass', pass: 1, startMinute: 600, durationMinutes: 60,
            fromYmd: '2026-10-01', throughYmd: '2026-10-31', weekdays: [0, 1, 2, 3, 4, 5, 6],
        } as StudyPlanBlock;
        const progress = computeTodayPlanProgress({
            plans: [plan], todaySessions: [], runningStopwatch: null, rolloverHour: 4, nowMs,
            cardSessions: [{ subject: 'ANATOMİ', studyMs: 20 * MINUTE }],
        });
        expect(progress.studiedMs).toBe(20 * MINUTE);
        expect(progress.remainingMs).toBe(40 * MINUTE);
    });
});
