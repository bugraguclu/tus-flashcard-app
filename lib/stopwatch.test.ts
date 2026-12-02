import { describe, expect, it } from 'vitest';
import {
    DEFAULT_STOPWATCH_PREFS,
    MAX_BREAK_COUNT,
    MAX_GOAL_MINUTES,
    MAX_STUDY_NOTE_LENGTH,
    MAX_STUDY_PASS,
    MIN_GOAL_MINUTES,
    TUS_STUDY_SUBJECTS,
    blockProgress,
    draftFromManualEntry,
    examDaysLeft,
    finishStopwatch,
    formatGoalClock,
    formatHeroDuration,
    formatStopwatchClock,
    formatStudyTotal,
    goalProgress,
    isValidStudySessionRecord,
    manualSessionProblem,
    nextStopwatchAlert,
    normalizeStopwatchPrefs,
    overlappingSession,
    normalizeStudyNote,
    normalizeSubjectName,
    parseRunningStopwatch,
    pauseStopwatch,
    resumeStopwatch,
    setStopwatchNote,
    startStopwatch,
    stepBlockMinutes,
    stepDailyGoal,
    stopwatchAlertContent,
    stopwatchAlerts,
    stopwatchElapsed,
    studySubjectKey,
    withStudySessionDefaults,
    type ManualSessionEntry,
    looksForgotten,
    studyDayYmd,
    forgottenAtMs,
    finishForgottenStopwatch,
    touchStopwatch,
} from './stopwatch';

const MINUTE = 60_000;
const T0 = new Date('2026-10-03T14:00:00').getTime();

describe('stopwatch state machine', () => {
    it('counts study time from the start', () => {
        const state = startStopwatch('Fizyoloji', 1, T0);
        expect(stopwatchElapsed(state, T0 + 25 * MINUTE)).toEqual({ studyMs: 25 * MINUTE, breakMs: 0, phaseMs: 25 * MINUTE });
    });

    it('moves time into the break column while paused and back on resume', () => {
        let state = startStopwatch('Fizyoloji', 1, T0);
        state = pauseStopwatch(state, T0 + 50 * MINUTE);
        expect(stopwatchElapsed(state, T0 + 60 * MINUTE)).toEqual({ studyMs: 50 * MINUTE, breakMs: 10 * MINUTE, phaseMs: 10 * MINUTE });
        state = resumeStopwatch(state, T0 + 60 * MINUTE);
        expect(stopwatchElapsed(state, T0 + 90 * MINUTE)).toEqual({ studyMs: 80 * MINUTE, breakMs: 10 * MINUTE, phaseMs: 30 * MINUTE });
    });

    it('ignores a second pause or resume in the same phase', () => {
        const running = startStopwatch('Fizyoloji', 1, T0);
        expect(resumeStopwatch(running, T0 + MINUTE)).toBe(running);
        const paused = pauseStopwatch(running, T0 + MINUTE);
        expect(pauseStopwatch(paused, T0 + 2 * MINUTE)).toBe(paused);
    });

    it('counts each break as it starts', () => {
        let state = startStopwatch('Fizyoloji', 1, T0);
        expect(state.breakCount).toBe(0);
        state = pauseStopwatch(state, T0 + 10 * MINUTE);
        expect(state.breakCount).toBe(1);
        state = pauseStopwatch(state, T0 + 11 * MINUTE);
        expect(state.breakCount).toBe(1);
        state = pauseStopwatch(resumeStopwatch(state, T0 + 15 * MINUTE), T0 + 30 * MINUTE);
        expect(state.breakCount).toBe(2);
    });

    it('turns into a session whose parts fit inside its span', () => {
        let state = startStopwatch('  Fizyoloji  ', 2, T0);
        state = pauseStopwatch(state, T0 + 40 * MINUTE);
        state = resumeStopwatch(state, T0 + 45 * MINUTE);
        const session = finishStopwatch(state, T0 + 65 * MINUTE);
        expect(session).toEqual({
            subject: 'Fizyoloji',
            kind: 'pass',
            pass: 2,
            startMs: T0,
            endMs: T0 + 65 * MINUTE,
            studyMs: 60 * MINUTE,
            breakMs: 5 * MINUTE,
            breakCount: 1,
            note: '',
            breakSpans: [{ startMs: T0 + 40 * MINUTE, endMs: T0 + 45 * MINUTE }],
        });
    });

    it('keeps the type it was started with', () => {
        const state = startStopwatch('Dahiliye', 2, T0, 'mockExam');
        expect(state.kind).toBe('mockExam');
        expect(finishStopwatch(state, T0 + 30 * MINUTE)).toMatchObject({ kind: 'mockExam', pass: 2 });
        expect(startStopwatch('Dahiliye', 1, T0, 'nap' as never).kind).toBe('pass');
    });

    it('never yields negative time or a session ending before its own time when the clock moves back', () => {
        let state = startStopwatch('Anatomi', 1, T0);
        state = pauseStopwatch(state, T0 + 30 * MINUTE);
        // The clock is set back an hour while the break runs.
        const elapsed = stopwatchElapsed(state, T0 - 30 * MINUTE);
        expect(elapsed).toEqual({ studyMs: 30 * MINUTE, breakMs: 0, phaseMs: 0 });
        // Finished then, it is moved back with the clock: it ends now, the 30 minutes counted kept.
        const session = finishStopwatch(state, T0 - 30 * MINUTE);
        expect(session).toMatchObject({ startMs: T0 - 60 * MINUTE, endMs: T0 - 30 * MINUTE, studyMs: 30 * MINUTE });
        expect(isValidStudySessionRecord({ ...session, id: 1, source: 'timer' })).toBe(true);
    });

    it('reads a stored stopwatch back and refuses anything malformed', () => {
        const state = pauseStopwatch(startStopwatch('Patoloji', 3, T0), T0 + MINUTE);
        expect(parseRunningStopwatch(JSON.stringify(state))).toEqual(state);
        expect(parseRunningStopwatch(null)).toBeNull();
        expect(parseRunningStopwatch('{not json')).toBeNull();
        expect(parseRunningStopwatch(JSON.stringify({ ...state, subject: '   ' }))).toBeNull();
        expect(parseRunningStopwatch(JSON.stringify({ ...state, phase: 'nap' }))).toBeNull();
        expect(parseRunningStopwatch(JSON.stringify({ ...state, studyMs: 'a lot' }))).toBeNull();
        expect(parseRunningStopwatch(JSON.stringify({ ...state, pass: 99 }))?.pass).toBe(MAX_STUDY_PASS);
    });

    it('reads a stopwatch saved before types and break counts as "N. Tekrar" with the break it is on', () => {
        const { kind: _kind, breakCount: _breakCount, ...older } = pauseStopwatch(startStopwatch('Patoloji', 3, T0), T0 + MINUTE);
        expect(parseRunningStopwatch(JSON.stringify(older))).toMatchObject({ kind: 'pass', pass: 3, breakCount: 1 });
        expect(parseRunningStopwatch(JSON.stringify({ ...older, phase: 'study' }))?.breakCount).toBe(0);
        expect(parseRunningStopwatch(JSON.stringify({ ...older, kind: 'video', breakCount: 4 }))).toMatchObject({ kind: 'video', breakCount: 4 });
    });

    it('saves the note written while it ran with the session', () => {
        let state = startStopwatch('Biyokimya', 1, T0);
        expect(state.note).toBe('');
        state = setStopwatchNote(state, `  ${'x'.repeat(MAX_STUDY_NOTE_LENGTH + 20)}  `);
        expect(state.note).toBe('x'.repeat(MAX_STUDY_NOTE_LENGTH));
        state = setStopwatchNote(pauseStopwatch(state, T0 + 10 * MINUTE), ' Sayfa 120-140 ');
        expect(parseRunningStopwatch(JSON.stringify(state))?.note).toBe('Sayfa 120-140');
        expect(finishStopwatch(state, T0 + 20 * MINUTE).note).toBe('Sayfa 120-140');
    });

    it('reads a stopwatch saved before notes as one without a note', () => {
        const { note: _note, ...older } = startStopwatch('Patoloji', 3, T0);
        expect(parseRunningStopwatch(JSON.stringify(older))?.note).toBe('');
        expect(parseRunningStopwatch(JSON.stringify({ ...older, note: 42 }))?.note).toBe('');
    });
});

describe('hand entry', () => {
    const NOW = T0 + 3 * 60 * MINUTE;
    const entry: ManualSessionEntry = {
        subject: 'Dahiliye',
        kind: 'pass',
        pass: 2,
        startMs: T0,
        endMs: T0 + 90 * MINUTE,
        breakMs: 15 * MINUTE,
        breakCount: 2,
        note: 'Sayfa 120-140',
    };

    it('saves the span less the breaks as the study time', () => {
        expect(manualSessionProblem(entry, NOW)).toBeNull();
        const draft = draftFromManualEntry(entry);
        expect(draft).toEqual({
            subject: 'Dahiliye', kind: 'pass', pass: 2, startMs: T0, endMs: T0 + 90 * MINUTE,
            studyMs: 75 * MINUTE, breakMs: 15 * MINUTE, breakCount: 2, note: 'Sayfa 120-140',
        });
        expect(isValidStudySessionRecord({ ...draft, id: 1, source: 'manual' })).toBe(true);
    });

    it('refuses an end that is not after the start', () => {
        expect(manualSessionProblem({ ...entry, endMs: entry.startMs }, NOW)).toBe('order');
        expect(manualSessionProblem({ ...entry, endMs: entry.startMs - MINUTE }, NOW)).toBe('order');
    });

    it('refuses an end in the future, allowing the minute that has just begun', () => {
        expect(manualSessionProblem({ ...entry, endMs: NOW + 30_000 }, NOW)).toBeNull();
        expect(manualSessionProblem({ ...entry, endMs: NOW + 2 * MINUTE }, NOW)).toBe('future');
    });

    it('refuses a session longer than a day', () => {
        expect(manualSessionProblem({ ...entry, startMs: NOW - 24 * 60 * MINUTE, endMs: NOW, breakMs: 0 }, NOW)).toBeNull();
        expect(manualSessionProblem({ ...entry, startMs: NOW - 24 * 60 * MINUTE - MINUTE, endMs: NOW, breakMs: 0 }, NOW)).toBe('tooLong');
    });

    it('refuses breaks longer than the span and leaves at least five minutes of study', () => {
        expect(manualSessionProblem({ ...entry, breakMs: 91 * MINUTE }, NOW)).toBe('break');
        expect(manualSessionProblem({ ...entry, breakMs: -MINUTE }, NOW)).toBe('break');
        expect(manualSessionProblem({ ...entry, breakMs: 90 * MINUTE }, NOW)).toBe('tooShort');
        expect(manualSessionProblem({ ...entry, breakMs: 85 * MINUTE + 1 }, NOW)).toBe('tooShort');
        expect(manualSessionProblem({ ...entry, breakMs: 85 * MINUTE }, NOW)).toBeNull();
    });

    it('refuses a total break with no break counted, as TUSBuddy does', () => {
        expect(manualSessionProblem({ ...entry, breakCount: 0 }, NOW)).toBe('breakCount');
        expect(manualSessionProblem({ ...entry, breakCount: 0, breakMs: 0 }, NOW)).toBeNull();
        expect(manualSessionProblem({ ...entry, breakCount: 0, breakMs: 30_000 }, NOW)).toBeNull();
        // Left out, the count is not checked: the form leaves it out for an edited session whose
        // breaks were saved before breaks were counted.
        expect(manualSessionProblem({ startMs: entry.startMs, endMs: entry.endMs, breakMs: entry.breakMs }, NOW)).toBeNull();
    });
});

describe('overlappingSession', () => {
    const sessions = [
        { id: 1, startMs: T0, endMs: T0 + 60 * MINUTE },
        { id: 2, startMs: T0 + 120 * MINUTE, endMs: T0 + 150 * MINUTE },
    ];

    it('finds a session the span overlaps, starts inside or holds', () => {
        expect(overlappingSession({ startMs: T0 + 30 * MINUTE, endMs: T0 + 90 * MINUTE }, sessions, null)?.id).toBe(1);
        expect(overlappingSession({ startMs: T0 + 100 * MINUTE, endMs: T0 + 200 * MINUTE }, sessions, null)?.id).toBe(2);
        expect(overlappingSession({ startMs: T0 + 10 * MINUTE, endMs: T0 + 20 * MINUTE }, sessions, null)?.id).toBe(1);
        expect(overlappingSession({ startMs: T0 - MINUTE, endMs: T0 + 200 * MINUTE }, sessions, null)?.id).toBe(1);
    });

    it('lets sessions that only touch stand side by side', () => {
        expect(overlappingSession({ startMs: T0 + 60 * MINUTE, endMs: T0 + 120 * MINUTE }, sessions, null)).toBeNull();
        expect(overlappingSession({ startMs: T0 - 30 * MINUTE, endMs: T0 }, sessions, null)).toBeNull();
    });

    it('leaves out the session being edited', () => {
        expect(overlappingSession({ startMs: T0 + 10 * MINUTE, endMs: T0 + 50 * MINUTE }, sessions, 1)).toBeNull();
        expect(overlappingSession({ startMs: T0 + 10 * MINUTE, endMs: T0 + 130 * MINUTE }, sessions, 1)?.id).toBe(2);
    });

    it('counts a span without an id, the running stopwatch, as another session', () => {
        const running = { id: null, startMs: T0 - MINUTE, endMs: T0 + 5 * MINUTE };
        expect(overlappingSession({ startMs: T0, endMs: T0 + MINUTE }, [running], 7)).toBe(running);
        expect(overlappingSession({ startMs: T0, endMs: T0 + MINUTE }, [running], null)).toBe(running);
    });
});

describe('isValidStudySessionRecord', () => {
    const valid = {
        id: 5, subject: 'Farmakoloji', kind: 'questions', pass: 1, startMs: T0, endMs: T0 + 70 * MINUTE,
        studyMs: 60 * MINUTE, breakMs: 10 * MINUTE, breakCount: 2, note: 'Sayfa 120-140', source: 'manual',
    };

    it('accepts a well-formed session', () => {
        expect(isValidStudySessionRecord(valid)).toBe(true);
        expect(isValidStudySessionRecord({ ...valid, note: 'x'.repeat(MAX_STUDY_NOTE_LENGTH), breakCount: MAX_BREAK_COUNT })).toBe(true);
    });

    it('accepts a session stored before the type, break count and note, and reads it as "N. Tekrar"', () => {
        const { kind: _kind, breakCount: _breakCount, note: _note, ...older } = valid;
        expect(isValidStudySessionRecord(older)).toBe(true);
        expect(withStudySessionDefaults(older as never)).toEqual({ ...older, kind: 'pass', breakCount: 0, note: '' });
        expect(withStudySessionDefaults(valid as never)).toEqual(valid);
    });

    it.each([
        ['a time total longer than the span', { studyMs: 65 * MINUTE }],
        ['an end before the start', { endMs: T0 - 1 }],
        ['an unknown source', { source: 'cards' }],
        ['an empty subject', { subject: '' }],
        ['a pass of zero', { pass: 0 }],
        ['a fractional id', { id: 1.5 }],
        ['negative break time', { breakMs: -1 }],
        ['an unknown type', { kind: 'nap' }],
        ['a null type', { kind: null }],
        ['a negative break count', { breakCount: -1 }],
        ['a fractional break count', { breakCount: 1.5 }],
        ['too many breaks', { breakCount: MAX_BREAK_COUNT + 1 }],
        ['a note longer than its limit', { note: 'x'.repeat(MAX_STUDY_NOTE_LENGTH + 1) }],
        ['a note that is not text', { note: 42 }],
    ])('rejects %s', (_label, patch) => {
        expect(isValidStudySessionRecord({ ...valid, ...patch })).toBe(false);
    });
});

describe('normalizeStudyNote', () => {
    it('trims a note and keeps nothing for anything that is not text', () => {
        expect(normalizeStudyNote('  Sayfa 120-140 arasını çalıştım.\n ')).toBe('Sayfa 120-140 arasını çalıştım.');
        expect(normalizeStudyNote(undefined)).toBe('');
        expect(normalizeStudyNote(42)).toBe('');
    });

    it('cuts a long note to its limit without splitting an emoji', () => {
        expect(normalizeStudyNote('a'.repeat(150))).toBe('a'.repeat(MAX_STUDY_NOTE_LENGTH));
        const cut = normalizeStudyNote(`${'a'.repeat(MAX_STUDY_NOTE_LENGTH - 1)}😀b`);
        expect(cut).toBe('a'.repeat(MAX_STUDY_NOTE_LENGTH - 1));
        expect(isValidStudySessionRecord({ id: 1, subject: 'A', pass: 1, startMs: 1, endMs: 1, studyMs: 0, breakMs: 0, source: 'manual', note: cut })).toBe(true);
    });
});

describe('TUS_STUDY_SUBJECTS', () => {
    it('appends the two TUS Kartları deck names to the existing subjects', () => {
        expect(TUS_STUDY_SUBJECTS.slice(-2)).toEqual(['FHE', 'Deneme ve Soru']);
        expect(TUS_STUDY_SUBJECTS).toEqual(expect.arrayContaining([
            'Fizyoloji', 'Histoloji ve Embriyoloji', 'Tıbbi Biyoloji ve Genetik',
        ]));
        expect(TUS_STUDY_SUBJECTS).toHaveLength(16);
    });

    it('offers Karışık and keeps question practice and mock exams as distinct study types', () => {
        expect(TUS_STUDY_SUBJECTS).toContain('Karışık');
        // Question practice and mock exams are types; listing them as subjects too would let a
        // session read "Soru Çözümü" twice, or file a mock exam under two different headings.
        expect(TUS_STUDY_SUBJECTS).not.toContain('Soru Çözümü');
        expect(TUS_STUDY_SUBJECTS).not.toContain('Deneme Sınavı');
        expect(new Set(TUS_STUDY_SUBJECTS).size).toBe(TUS_STUDY_SUBJECTS.length);
    });
});

describe('preferences', () => {
    it('fills every missing or broken field with its default', () => {
        expect(normalizeStopwatchPrefs(null)).toEqual(DEFAULT_STOPWATCH_PREFS);
        expect(normalizeStopwatchPrefs({ dailyGoalMinutes: 'x', examDate: '2027-02-30', plan: { subject: '' } })).toEqual(DEFAULT_STOPWATCH_PREFS);
    });

    it('keeps valid values and clamps the rest', () => {
        expect(normalizeStopwatchPrefs({
            dailyGoalMinutes: 99_999,
            examDate: '2027-03-21',
            focusMinutes: 0,
            breakMinutes: 2,
            alertsEnabled: false,
            plan: { subject: ' Biyokimya ', pass: 4 },
        })).toEqual({
            dailyGoalMinutes: MAX_GOAL_MINUTES,
            examDate: '2027-03-21',
            focusMinutes: 0,
            breakMinutes: 5,
            alertsEnabled: false,
            plan: { subject: 'Biyokimya', kind: 'pass', pass: 4 },
            customKinds: [],
            examHidden: false,
        });
    });

    it('keeps the type of the plan', () => {
        expect(normalizeStopwatchPrefs({ plan: { subject: 'Anatomi', kind: 'video', pass: 2 } }).plan)
            .toEqual({ subject: 'Anatomi', kind: 'video', pass: 2 });
        expect(normalizeStopwatchPrefs({ plan: { subject: 'Anatomi', kind: 'nap', pass: 2 } }).plan?.kind).toBe('pass');
    });

    it('steps the daily goal by half an hour and snaps an odd goal onto the grid', () => {
        expect(stepDailyGoal(480, 1)).toBe(510);
        expect(stepDailyGoal(480, -1)).toBe(450);
        expect(stepDailyGoal(475, 1)).toBe(480);
        expect(stepDailyGoal(475, -1)).toBe(450);
        expect(stepDailyGoal(MIN_GOAL_MINUTES, -1)).toBe(MIN_GOAL_MINUTES);
        expect(stepDailyGoal(MAX_GOAL_MINUTES, 1)).toBe(MAX_GOAL_MINUTES);
    });

    it('steps a block length through "off" at the bottom', () => {
        expect(stepBlockMinutes(50, 1, 180)).toBe(55);
        expect(stepBlockMinutes(5, -1, 180)).toBe(0);
        expect(stepBlockMinutes(0, -1, 180)).toBe(0);
        expect(stepBlockMinutes(0, 1, 180)).toBe(5);
        expect(stepBlockMinutes(180, 1, 180)).toBe(180);
        expect(stepBlockMinutes(52, -1, 180)).toBe(50);
    });

    it('folds subject names for comparison, Turkish capitals included', () => {
        expect(studySubjectKey('  FİZYOLOJİ ')).toBe(studySubjectKey('Fizyoloji'));
        expect(studySubjectKey('Kadın   Doğum')).toBe('kadın doğum');
        expect(studySubjectKey(null)).toBe('');
    });

    it('trims subject names', () => {
        expect(normalizeSubjectName('  Kadın   Hastalıkları  ')).toBe('Kadın Hastalıkları');
        expect(normalizeSubjectName(42)).toBe('');
        expect(normalizeSubjectName('x'.repeat(200))).toHaveLength(80);
    });
});

describe('block reminders', () => {
    const prefs = { focusMinutes: 50, breakMinutes: 10 };

    it('falls due a study block after the current study phase began', () => {
        const state = startStopwatch('Anatomi', 1, T0);
        expect(nextStopwatchAlert(state, prefs)).toEqual({ kind: 'focus', atMs: T0 + 50 * MINUTE, overMinutes: 0 });
    });

    it('falls due a break length after the break began', () => {
        const state = pauseStopwatch(startStopwatch('Anatomi', 1, T0), T0 + 50 * MINUTE);
        expect(nextStopwatchAlert(state, prefs)).toEqual({ kind: 'break', atMs: T0 + 60 * MINUTE, overMinutes: 0 });
    });

    it('is off for a phase whose length is zero', () => {
        const state = startStopwatch('Anatomi', 1, T0);
        expect(nextStopwatchAlert(state, { focusMinutes: 0, breakMinutes: 10 })).toBeNull();
        expect(stopwatchAlerts(state, { focusMinutes: 0, breakMinutes: 10 })).toEqual([]);
        expect(stopwatchAlerts(pauseStopwatch(state, T0 + MINUTE), { focusMinutes: 50, breakMinutes: 0 })).toEqual([]);
    });

    it('has one reminder in a study block', () => {
        const state = startStopwatch('Anatomi', 1, T0);
        expect(stopwatchAlerts(state, prefs)).toEqual([{ kind: 'focus', atMs: T0 + 50 * MINUTE, overMinutes: 0 }]);
    });

    it('reminds again one, three and five minutes past the end of a break, as TUSBuddy does', () => {
        const state = pauseStopwatch(startStopwatch('Anatomi', 1, T0), T0 + 50 * MINUTE);
        expect(stopwatchAlerts(state, prefs).map((alert) => [alert.kind, (alert.atMs - T0) / MINUTE, alert.overMinutes])).toEqual([
            ['break', 60, 0],
            ['breakOver', 61, 1],
            ['breakOver', 63, 3],
            ['breakOver', 65, 5],
        ]);
    });

    it('words each reminder from the copy', () => {
        const copy = {
            focusTitle: 'F', focusBody: 'fb', breakTitle: 'B', breakBody: 'bb',
            breakOverTitle: (minutes: number) => `Mola sürenizi ${minutes} dakika aştınız`, breakOverBody: 'ob',
        };
        expect(stopwatchAlertContent({ kind: 'focus', atMs: 0, overMinutes: 0 }, copy)).toEqual({ title: 'F', body: 'fb' });
        expect(stopwatchAlertContent({ kind: 'break', atMs: 0, overMinutes: 0 }, copy)).toEqual({ title: 'B', body: 'bb' });
        expect(stopwatchAlertContent({ kind: 'breakOver', atMs: 0, overMinutes: 3 }, copy))
            .toEqual({ title: 'Mola sürenizi 3 dakika aştınız', body: 'ob' });
    });
});

describe('display', () => {
    it('formats the goal and the stopwatch as clocks', () => {
        expect(formatGoalClock(480)).toBe('08:00');
        expect(formatGoalClock(90)).toBe('01:30');
        expect(formatStopwatchClock(0)).toBe('00:00:00');
        expect(formatStopwatchClock(3_723_400)).toBe('01:02:03');
        expect(formatStopwatchClock(Number.NaN)).toBe('00:00:00');
    });

    it('writes the hero\'s times as every other Kronometre time', () => {
        expect(formatHeroDuration(0, 'tr')).toBe('0 dk');
        expect(formatHeroDuration(45 * MINUTE + 59_000, 'tr')).toBe('45 dk');
        expect(formatHeroDuration(8 * 60 * MINUTE, 'tr')).toBe('8 sa');
        expect(formatHeroDuration(295 * MINUTE, 'tr')).toBe('4 sa 55 dk');
        expect(formatHeroDuration(295 * MINUTE, 'en')).toBe('4 h 55 min');
        expect(formatHeroDuration(120 * MINUTE, 'en')).toBe('2 h');
        expect(formatHeroDuration(-5, 'en')).toBe('0 min');
        expect(formatHeroDuration(Number.NaN, 'tr')).toBe('0 dk');
    });

    it('measures the current block against its length and says how far past it is', () => {
        expect(blockProgress(20 * MINUTE, 50)).toEqual({ share: 0.4, remainingMs: 30 * MINUTE, overMs: 0 });
        expect(blockProgress(50 * MINUTE, 50)).toEqual({ share: 1, remainingMs: 0, overMs: 0 });
        expect(blockProgress(65 * MINUTE, 50)).toEqual({ share: 1, remainingMs: 0, overMs: 15 * MINUTE });
        expect(blockProgress(-MINUTE, 10)).toEqual({ share: 0, remainingMs: 10 * MINUTE, overMs: 0 });
        expect(blockProgress(10 * MINUTE, 0)).toBeNull();
    });

    it('writes totals in whole minutes', () => {
        expect(formatStudyTotal(0, 'tr')).toBe('0 dk');
        expect(formatStudyTotal(45 * MINUTE + 59_000, 'tr')).toBe('45 dk');
        expect(formatStudyTotal(80 * MINUTE, 'tr')).toBe('1 sa 20 dk');
        expect(formatStudyTotal(120 * MINUTE, 'en')).toBe('2 h');
    });

    it('measures progress against the goal, capped at a full ring', () => {
        expect(goalProgress(0, 480)).toBe(0);
        expect(goalProgress(240 * MINUTE, 480)).toBe(0.5);
        expect(goalProgress(600 * MINUTE, 480)).toBe(1);
        expect(goalProgress(60 * MINUTE, 0)).toBe(0);
    });

    it('counts calendar days to the exam', () => {
        const now = new Date('2026-10-03T23:30:00').getTime();
        expect(examDaysLeft('2026-11-17', now)).toBe(45);
        expect(examDaysLeft('2026-10-03', now)).toBe(0);
        expect(examDaysLeft('2026-10-01', now)).toBe(-2);
        expect(examDaysLeft(null, now)).toBeNull();
        expect(examDaysLeft('2026-13-01', now)).toBeNull();
    });

    it('counts the exam days down with the study day, at the same hour as "Bugün"', () => {
        const pastMidnight = new Date('2026-10-04T01:30:00').getTime();
        // Before 04:00 it is still the 3rd's study day: 45 days, as at 23:30.
        expect(examDaysLeft('2026-11-17', pastMidnight, 4)).toBe(45);
        expect(examDaysLeft('2026-11-17', new Date('2026-10-04T04:00:00').getTime(), 4)).toBe(44);
        expect(studyDayYmd(pastMidnight, 4)).toBe('2026-10-03');
    });
});

describe('a stopwatch left running', () => {
    const HOUR = 3_600_000;

    it('is suspected once a phase has run four hours with nothing touched', () => {
        const state = startStopwatch('Anatomi', 1, T0);
        expect(forgottenAtMs(state)).toBe(T0 + 4 * HOUR);
        expect(looksForgotten(state, T0 + 3 * HOUR + 59 * 60_000)).toBe(false);
        expect(looksForgotten(state, T0 + 4 * HOUR)).toBe(true);
        // 22:00 to 07:30 the next morning, never paused.
        expect(looksForgotten(state, T0 + 9.5 * HOUR)).toBe(true);
    });

    it('is not suspected of a long day with breaks', () => {
        // Three hours, a break, three more hours: each phase is one a person sits through.
        const afterBreak = resumeStopwatch(pauseStopwatch(startStopwatch('Anatomi', 1, T0), T0 + 3 * HOUR), T0 + 3.5 * HOUR);
        expect(looksForgotten(afterBreak, T0 + 6.5 * HOUR)).toBe(false);
    });

    it('is suspected on a break left for hours too, as TUSBuddy finishes one', () => {
        const onBreak = pauseStopwatch(startStopwatch('Anatomi', 1, T0), T0 + HOUR);
        expect(looksForgotten(onBreak, T0 + 5 * HOUR)).toBe(true);
    });

    it('counts again from a "not forgotten" answer, a note or a program change', () => {
        const state = touchStopwatch(startStopwatch('Anatomi', 1, T0), T0 + 4 * HOUR + 10 * 60_000);
        expect(looksForgotten(state, T0 + 5 * HOUR)).toBe(false);
        expect(forgottenAtMs(state)).toBe(T0 + 8 * HOUR + 10 * 60_000);
        // The answer is kept with the stopwatch, so a reload does not ask again.
        expect(parseRunningStopwatch(JSON.stringify(state))?.touchedAtMs).toBe(state.touchedAtMs);
    });

    it('ends a forgotten study phase where it started to look forgotten', () => {
        const state = startStopwatch('Anatomi', 1, T0);
        const draft = finishForgottenStopwatch(state);
        expect(draft.endMs).toBe(T0 + 4 * HOUR);
        expect(draft.studyMs).toBe(4 * HOUR);
        expect(draft.breakMs).toBe(0);
    });

    it('ends a stopwatch forgotten on a break when that break began, without the break', () => {
        const studied = resumeStopwatch(pauseStopwatch(startStopwatch('Anatomi', 1, T0), T0 + HOUR), T0 + HOUR + 10 * 60_000);
        const onBreak = pauseStopwatch(studied, T0 + 2 * HOUR);
        const draft = finishForgottenStopwatch(onBreak);
        expect(draft.endMs).toBe(T0 + 2 * HOUR);
        expect(draft.studyMs).toBe(HOUR + 50 * 60_000);
        expect(draft.breakMs).toBe(10 * 60_000);
        expect(draft.breakCount).toBe(1);
    });
});


it('restricts new manual sessions to starts within the last 24 hours without blocking an old note-only edit', () => {
    const entry = { startMs: T0, endMs: T0 + 60 * MINUTE, breakMs: 0 };
    expect(manualSessionProblem(entry, T0 + 24 * 60 * MINUTE)).toBeNull();
    expect(manualSessionProblem(entry, T0 + (24 * 60 + 1) * MINUTE)).toBe('past');
    expect(manualSessionProblem(entry, T0 + 48 * 60 * MINUTE, true)).toBeNull();
});
