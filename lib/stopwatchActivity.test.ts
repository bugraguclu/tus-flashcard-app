import { beforeEach, describe, expect, it, vi } from 'vitest';

const native = vi.hoisted(() => ({ module: null as null | Record<string, ReturnType<typeof vi.fn>> }));
vi.mock('../modules/study-widget', () => ({ studyActivities: () => native.module }));

import {
    FORGOTTEN_PHASE_MS,
    pauseStopwatch,
    resumeStopwatch,
    startStopwatch,
    touchStopwatch,
    type RunningStopwatch,
} from './stopwatch';
import {
    stopwatchActivityContent,
    stopwatchActivitySteps,
    stopwatchPhaseKey,
    stopwatchSessionKey,
    type StudyActivityState,
} from './stopwatchActivity';
import { syncStopwatchActivity } from './stopwatchActivitySync';

const MIN = 60_000;
const START = new Date(2026, 11, 26, 9).getTime();
const PREFS = { focusMinutes: 50, breakMinutes: 10 };
const OFF = { focusMinutes: 0, breakMinutes: 0 };
const studying = () => startStopwatch('Farmakoloji', 1, START);
const content = (state: RunningStopwatch, nowMs: number, prefs = PREFS) => stopwatchActivityContent(state, prefs, 'tr', nowMs);
const none = (patch: Partial<StudyActivityState> = {}): StudyActivityState => ({ enabled: true, live: [], ended: [], lastStartedPhaseKey: null, ...patch });

describe('what the Live Activity says', () => {
    it('counts the session up from its start and names the block’s end', () => {
        expect(content(studying(), START)).toMatchObject({
            onBreak: false,
            title: 'Farmakoloji',
            status: 'Çalışma',
            timerStartMs: START,
            detail: null,
            endMs: START + 50 * MIN,
            dueLabel: 'Çalışma süresi doldu',
            staleMs: START + 50 * MIN,
        });
    });

    it('counts a break from its own start and keeps the study time beside it', () => {
        const paused = pauseStopwatch(studying(), START + 25 * MIN);
        expect(content(paused, START + 25 * MIN)).toMatchObject({
            onBreak: true,
            status: 'Mola',
            timerStartMs: START + 25 * MIN,
            detail: 'Çalışma 00:25:00',
            endMs: START + 35 * MIN,
            dueLabel: 'Mola süren bitti',
        });
    });

    it('goes on from the study time so far after a break, not from the break', () => {
        const resumed = resumeStopwatch(pauseStopwatch(studying(), START + 25 * MIN), START + 35 * MIN);
        // 25 minutes were studied, so the clock reads 25:00 at the moment of resuming.
        expect(content(resumed, START + 35 * MIN).timerStartMs).toBe(START + 10 * MIN);
    });

    it('names the end still ahead when a programme is studied straight through', () => {
        const program = { mode: 'sessions' as const, studyMinutes: [50, 40], breakMinutes: [10] };
        const planned = { ...studying(), program };
        expect(content(planned, START).endMs).toBe(START + 50 * MIN);
        expect(content(planned, START + 60 * MIN).endMs).toBe(START + 90 * MIN);
        expect(content(planned, START + 100 * MIN).endMs).toBe(START + 90 * MIN);
    });

    it('asks about a forgotten stopwatch when no block end is ahead', () => {
        expect(content(studying(), START, OFF)).toMatchObject({ endMs: null, staleMs: START + FORGOTTEN_PHASE_MS, staleLabel: 'Kronometre hâlâ açık' });
        // The block is over: the end keeps its words and the next redraw is the forgotten one.
        expect(content(studying(), START + 60 * MIN)).toMatchObject({ endMs: START + 50 * MIN, staleMs: START + FORGOTTEN_PHASE_MS });
    });
});

describe('which activity runs', () => {
    const state = studying();
    const own = { id: 'a', sessionKey: stopwatchSessionKey(state) };

    it('starts one for a new stopwatch and updates it from then on', () => {
        expect(stopwatchActivitySteps(state, none(), START)).toEqual([{ kind: 'start' }]);
        expect(stopwatchActivitySteps(state, none({ live: [own] }), START)).toEqual([{ kind: 'update', id: 'a' }]);
    });

    it('ends whatever is left when nothing runs or another stopwatch does', () => {
        const stale = { id: 'old', sessionKey: '1' };
        expect(stopwatchActivitySteps(null, none({ live: [own, stale] }), START)).toEqual([{ kind: 'end', id: 'a' }, { kind: 'end', id: 'old' }]);
        expect(stopwatchActivitySteps(state, none({ live: [stale] }), START)).toEqual([{ kind: 'end', id: 'old' }, { kind: 'start' }]);
        expect(stopwatchActivitySteps(state, none({ live: [own, { ...own, id: 'b' }] }), START)).toEqual([{ kind: 'end', id: 'b' }, { kind: 'update', id: 'a' }]);
    });

    it('does not bring back one the learner removed until the next phase', () => {
        const removed = none({ lastStartedPhaseKey: stopwatchPhaseKey(state) });
        expect(stopwatchActivitySteps(state, removed, START + MIN)).toEqual([]);
        expect(stopwatchActivitySteps(pauseStopwatch(state, START + MIN), removed, START + MIN)).toEqual([{ kind: 'start' }]);
    });

    it('clears the card of one iOS ended when the stopwatch finishes or a new one takes its place', () => {
        const ended = none({ ended: [own], lastStartedPhaseKey: stopwatchPhaseKey(state) });
        expect(stopwatchActivitySteps(state, ended, START + MIN)).toEqual([]);
        expect(stopwatchActivitySteps(null, ended, START + MIN)).toEqual([{ kind: 'end', id: 'a' }]);
        expect(stopwatchActivitySteps(pauseStopwatch(state, START + MIN), ended, START + MIN)).toEqual([{ kind: 'end', id: 'a' }, { kind: 'start' }]);
        expect(stopwatchActivitySteps(state, none({ live: [own], ended: [{ id: 'old', sessionKey: '1' }] }), START)).toEqual([{ kind: 'end', id: 'old' }, { kind: 'update', id: 'a' }]);
    });

    it('starts none while Live Activities are off, and still ends leftovers', () => {
        expect(stopwatchActivitySteps(state, none({ enabled: false }), START)).toEqual([]);
        expect(stopwatchActivitySteps(null, none({ enabled: false, live: [own] }), START)).toEqual([{ kind: 'end', id: 'a' }]);
    });

    it('starts none for a stopwatch that looks forgotten until the learner confirms it', () => {
        const late = START + FORGOTTEN_PHASE_MS + MIN;
        expect(stopwatchActivitySteps(state, none(), late)).toEqual([]);
        expect(stopwatchActivitySteps(touchStopwatch(state, late), none(), late)).toEqual([{ kind: 'start' }]);
    });
});

describe('carrying it out', () => {
    beforeEach(() => { native.module = null; });

    it('does nothing without the native module', async () => {
        await expect(syncStopwatchActivity(studying(), PREFS, 'tr')).resolves.toBeUndefined();
    });

    it('runs in order and survives a failed call', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const now = Date.now();
        const state = startStopwatch('Patoloji', 1, now);
        const calls: string[] = [];
        let live: { id: string; sessionKey: string }[] = [];
        native.module = {
            activityStateAsync: vi.fn(async () => none({ live })),
            startActivityAsync: vi.fn(async (sessionKey: string) => { calls.push('start'); live = [{ id: 'a', sessionKey }]; return 'a'; }),
            updateActivityAsync: vi.fn(async () => { calls.push('update'); throw new Error('gone'); }),
            endActivityAsync: vi.fn(async () => { calls.push('end'); live = []; }),
        };
        void syncStopwatchActivity(state, PREFS, 'tr');
        void syncStopwatchActivity(pauseStopwatch(state, now + 1000), PREFS, 'tr');
        await syncStopwatchActivity(null, PREFS, 'tr');
        expect(calls).toEqual(['start', 'update', 'end']);
        expect(warn).toHaveBeenCalledTimes(1);
        warn.mockRestore();
    });
});
