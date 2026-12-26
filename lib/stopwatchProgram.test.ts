import { describe, expect, it } from 'vitest';
import { appendProgramSession, normalizeStopwatchProgram, programPhasePosition, stepProgramMinutes, stopwatchBlockMinutes } from './stopwatchProgram';
import { startStopwatch, pauseStopwatch, resumeStopwatch, parseRunningStopwatch, nextStopwatchAlert, normalizeStopwatchPrefs, stopwatchAlertContent, stopwatchBlockElapsed, stopwatchAlerts } from './stopwatch';
import { stopwatchAlertCopy } from './stopwatchAlertCopy';

const T0 = 1_800_000_000_000;
const MINUTE = 60_000;
const program = { mode: 'sessions' as const, studyMinutes: [30, 45, 60], breakMinutes: [5, 10] };

describe('TUS Buddy stopwatch modes', () => {
    it('normalizes the three modes and rejects unknown or malformed programs', () => {
        expect(normalizeStopwatchProgram(null)).toBeNull();
        expect(normalizeStopwatchProgram({ mode: 'other' })).toBeNull();
        expect(normalizeStopwatchProgram({ mode: 'fixed', studyMinutes: [NaN], breakMinutes: [15] })).toBeNull();
        expect(normalizeStopwatchProgram(program)).toEqual(program);
    });

    it('keeps a free stopwatch unlimited and repeats fixed block lengths', () => {
        const free = startStopwatch('Karışık', 1, T0, 'pass', { mode: 'free', studyMinutes: [60], breakMinutes: [15] });
        expect(stopwatchBlockMinutes(free, { focusMinutes: 50, breakMinutes: 10 })).toBe(0);
        expect(nextStopwatchAlert(free, { focusMinutes: 50, breakMinutes: 10 })).toBeNull();
        const fixed = startStopwatch('Karışık', 1, T0, 'pass', { mode: 'fixed', studyMinutes: [60], breakMinutes: [15] });
        const resumed = resumeStopwatch(pauseStopwatch(fixed, T0 + 30 * MINUTE), T0 + 35 * MINUTE);
        expect(stopwatchBlockMinutes(resumed, { focusMinutes: 50, breakMinutes: 10 })).toBe(60);
        expect(nextStopwatchAlert(resumed, { focusMinutes: 50, breakMinutes: 10 })?.atMs).toBe(T0 + 65 * MINUTE);
    });

    it('uses each session and its following break in order, without moving twice on repeat taps', () => {
        const first = startStopwatch('Anatomi', 2, T0, 'video', program);
        const paused = pauseStopwatch(first, T0 + 30 * MINUTE);
        expect(stopwatchBlockMinutes(paused, { focusMinutes: 50, breakMinutes: 10 })).toBe(5);
        const second = resumeStopwatch(paused, T0 + 35 * MINUTE);
        expect(second.programIndex).toBe(1);
        expect(resumeStopwatch(second, T0 + 36 * MINUTE)).toBe(second);
        expect(stopwatchBlockMinutes(second, { focusMinutes: 50, breakMinutes: 10 })).toBe(45);
        const third = resumeStopwatch(pauseStopwatch(second, T0 + 80 * MINUTE), T0 + 90 * MINUTE);
        expect(third.programIndex).toBe(2);
        expect(stopwatchBlockMinutes(third, { focusMinutes: 50, breakMinutes: 10 })).toBe(60);
    });

    it('keeps the program and current session through a cold relaunch', () => {
        const running = resumeStopwatch(pauseStopwatch(startStopwatch('Anatomi', 1, T0, 'pass', program), T0 + MINUTE), T0 + 2 * MINUTE);
        expect(parseRunningStopwatch(JSON.stringify(running))).toEqual(running);
        expect(normalizeStopwatchPrefs({ program }).program).toEqual(program);
    });

    it('leaves a stopwatch saved before modes on its existing reminder settings', () => {
        const old = startStopwatch('Anatomi', 1, T0);
        expect(stopwatchBlockMinutes(old, { focusMinutes: 50, breakMinutes: 10 })).toBe(50);
        expect(parseRunningStopwatch(JSON.stringify(old))).toEqual(old);
    });
});


it('resumes an early break inside the same planned session with only its remaining study time', () => {
    const first = startStopwatch('Anatomi', 1, T0, 'pass', program);
    const resumed = resumeStopwatch(pauseStopwatch(first, T0 + 10 * MINUTE), T0 + 15 * MINUTE);
    expect(resumed.programIndex).toBe(0);
    expect(nextStopwatchAlert(resumed, { focusMinutes: 50, breakMinutes: 10 })?.atMs).toBe(T0 + 35 * MINUTE);
});


it('advances the live planned study block at its boundary without requiring a break', () => {
    const state = startStopwatch('Anatomi', 1, T0, 'pass', program);
    expect(programPhasePosition(program, 'study', 30 * MINUTE)).toMatchObject({ index: 1, elapsedMs: 0, durationMs: 45 * MINUTE });
    expect(stopwatchBlockElapsed(state, T0 + 35 * MINUTE)).toBe(5 * MINUTE);
    expect(stopwatchBlockMinutes({ ...state, studyMs: 35 * MINUTE }, { focusMinutes: 50, breakMinutes: 10 })).toBe(45);
    expect(state.phase).toBe('study');
});

it('marks every completed block without reassigning or losing measured time', () => {
    expect(programPhasePosition(program, 'study', 140 * MINUTE)).toMatchObject({ index: 2, elapsedMs: 65 * MINUTE, completed: true });
    expect(programPhasePosition(program, 'break', 6 * MINUTE)).toMatchObject({ index: 1, elapsedMs: MINUTE, durationMs: 10 * MINUTE });
});

it('keeps the later planned study reminders available while the screen is closed', () => {
    const state = startStopwatch('Anatomi', 1, T0, 'pass', program);
    expect(stopwatchAlerts(state, { focusMinutes: 50, breakMinutes: 10 }).map((alert) => alert.atMs)).toEqual([30, 75, 135].map((minutes) => T0 + minutes * MINUTE));
});


it('matches the separately observed study and break steps at their exact bounds', () => {
    expect(stepProgramMinutes(15, 'study', -1)).toBe(15);
    expect(stepProgramMinutes(15, 'study', 1)).toBe(20);
    expect(stepProgramMinutes(1, 'break', -1)).toBe(1);
    expect(stepProgramMinutes(1, 'break', 1)).toBe(3);
    expect(stepProgramMinutes(3, 'break', 1)).toBe(5);
    expect(stepProgramMinutes(5, 'break', 1)).toBe(10);
    expect(stepProgramMinutes(5, 'break', -1)).toBe(3);
    expect(stepProgramMinutes(15, 'break', -1)).toBe(10);
    expect(stepProgramMinutes(150, 'break', 1)).toBe(150);
});

it('remembers the selected break length when extending a one-session program with no gap yet', () => {
    const single = { mode: 'sessions' as const, studyMinutes: [30], breakMinutes: [], nextBreakMinutes: 7 };
    const restored = normalizeStopwatchProgram(JSON.parse(JSON.stringify(single)))!;
    expect(appendProgramSession(restored)).toEqual({ mode: 'sessions', studyMinutes: [30, 60], breakMinutes: [7], nextBreakMinutes: 7 });
});

it('shows a break run past its end as that break\'s overrun, not as time in the next break (A4)', () => {
    // 30 min study, a 5 min break run to 8 min.
    const studied = startStopwatch('Anatomi', 1, T0, 'pass', program);
    const onBreak = pauseStopwatch(studied, T0 + 30 * MINUTE);
    const prefs = { focusMinutes: 50, breakMinutes: 10 };
    expect(stopwatchBlockMinutes({ ...onBreak, phase: 'break' }, prefs)).toBe(5);
    expect(stopwatchBlockElapsed(onBreak, T0 + 38 * MINUTE)).toBe(8 * MINUTE);
    // The next break gives the three minutes back, as TUSBuddy's does.
    const back = resumeStopwatch(onBreak, T0 + 38 * MINUTE);
    expect(stopwatchBlockMinutes({ ...back, phase: 'break' }, prefs)).toBe(10);
    expect(stopwatchBlockElapsed(pauseStopwatch(back, T0 + 80 * MINUTE), T0 + 80 * MINUTE)).toBe(3 * MINUTE);
});

it('says the program is done after its last block, and to take a break after the others', () => {
    const state = startStopwatch('Anatomi', 1, T0, 'pass', { mode: 'sessions', studyMinutes: [30, 30], breakMinutes: [10] });
    const alerts = stopwatchAlerts(state, { focusMinutes: 50, breakMinutes: 10 });
    expect(alerts.map((alert) => alert.kind)).toEqual(['focus', 'done']);
    const copy = stopwatchAlertCopy('tr', state);
    expect(stopwatchAlertContent(alerts[1], copy).title).toBe('Çalışma programın tamamlandı');
    expect(stopwatchAlertContent(alerts[0], copy).title).not.toBe(stopwatchAlertContent(alerts[1], copy).title);
});
