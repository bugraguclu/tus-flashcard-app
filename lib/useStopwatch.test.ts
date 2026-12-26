import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import initSqlJs from 'sql.js';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppDb, type SyncDb } from '../test/sqljsHarness';

const mocks = vi.hoisted(() => ({ db: null as any, active: null as null | ((state: string) => void), sync: vi.fn(), cancel: vi.fn(), activity: vi.fn(), flush: vi.fn(), readOnly: vi.fn() }));
vi.mock('./db', () => ({ getDB: () => mocks.db, flushDatabaseWrites: mocks.flush, readOnlyTabMessage: mocks.readOnly }));
vi.mock('react-native', () => ({ AppState: { addEventListener: (_: string, listener: (state: string) => void) => {
    mocks.active = listener;
    return { remove: () => { mocks.active = null; } };
} } }));
vi.mock('expo-router', async () => {
    const { useEffect } = await import('react');
    return { useFocusEffect: (callback: () => void | (() => void)) => useEffect(callback, [callback]) };
});
vi.mock('./stopwatchNotifications', () => ({ syncStopwatchAlert: mocks.sync, cancelStopwatchAlert: mocks.cancel }));
vi.mock('./stopwatchActivitySync', () => ({ syncStopwatchActivity: mocks.activity }));
import { useStopwatch } from '../hooks/useStopwatch';
import { loadRunningStopwatch, loadStopwatchPrefs, readStudySessionsForBackup, saveRunningStopwatch } from './stopwatchStore';
import { startStopwatch, type StopwatchAlertCopy } from './stopwatch';

const T0 = 1_800_000_000_000;
const MINUTE = 60_000;
const copy: StopwatchAlertCopy = { focusTitle: 'study', focusBody: '', breakTitle: 'break', breakBody: '', breakOverTitle: String, breakOverBody: '' };
let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let db: SyncDb;
let renderer: TestRenderer.ReactTestRenderer;
let api: ReturnType<typeof useStopwatch>;
function Harness() { api = useStopwatch(() => copy, 'tr'); return null; }

beforeAll(async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    SQL = await initSqlJs({ locateFile: () => 'node_modules/sql.js/dist/sql-wasm.wasm' });
});
beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    mocks.db = db = createAppDb(SQL);
    mocks.sync.mockReset().mockResolvedValue(undefined);
    mocks.cancel.mockReset().mockResolvedValue(undefined);
    mocks.activity.mockReset().mockResolvedValue(undefined);
    mocks.flush.mockReset().mockResolvedValue(undefined);
    mocks.readOnly.mockReset().mockReturnValue(null);
    act(() => { renderer = TestRenderer.create(React.createElement(Harness)); });
});
afterEach(() => {
    act(() => renderer.unmount());
    db.close();
    vi.useRealTimers();
});

describe('live stopwatch actions', () => {
    it('hands every change to the Live Activity, and its end when the session is finished', async () => {
        await act(async () => { await api.start('Anatomi', 1, 'pass'); });
        expect(mocks.activity.mock.lastCall).toMatchObject([{ subject: 'Anatomi', phase: 'study' }, {}, 'tr']);
        vi.setSystemTime(T0 + 10 * MINUTE);
        await act(async () => { await api.pause(); });
        expect(mocks.activity.mock.lastCall?.[0]).toMatchObject({ phase: 'break' });
        await act(async () => { await api.finish(); });
        expect(mocks.activity.mock.lastCall?.[0]).toBeNull();
    });

    it('uses the latest phase even when the same render starts, pauses, writes a note and resumes', async () => {
        const actions = api;
        await act(async () => { await actions.start('Anatomi', 2, 'video'); });
        vi.setSystemTime(T0 + 30 * MINUTE);
        await act(async () => { await Promise.all([actions.pause(), actions.pause(), actions.setDetails({ subject: 'Anatomi', kind: 'video', pass: 2, note: 'Kemikler' })]); });
        expect(api.running).toMatchObject({ phase: 'break', breakCount: 1, studyMs: 30 * MINUTE, note: 'Kemikler' });
        vi.setSystemTime(T0 + 35 * MINUTE);
        await act(async () => { await actions.resume(); });
        expect(api.running).toMatchObject({ phase: 'study', breakMs: 5 * MINUTE, breakCount: 1, note: 'Kemikler' });
    });

    it('cannot resurrect a finished session through a stale pause or note handler', async () => {
        await act(async () => { await api.start('Anatomi', 1, 'pass'); });
        const actions = api;
        vi.setSystemTime(T0 + 10 * MINUTE);
        await act(async () => { await Promise.all([actions.finish(), actions.pause(), actions.setDetails({ subject: 'Anatomi', kind: 'pass', pass: 1, note: 'late' }), actions.finish()]); });
        expect(api.running).toBeNull();
        expect(loadRunningStopwatch()).toBeNull();
        expect(readStudySessionsForBackup()).toHaveLength(1);
    });

    it('corrects the running session\'s subject and type without touching its time, and offers them next time', async () => {
        await act(async () => { await api.start('Anatomi', 1, 'pass'); });
        vi.setSystemTime(T0 + 20 * MINUTE);
        await act(async () => { await api.setDetails({ subject: ' Fizyoloji ', kind: 'video', pass: 3, note: 'Kalp' }); });
        expect(api.running).toMatchObject({ subject: 'Fizyoloji', kind: 'video', pass: 3, note: 'Kalp', startedAtMs: T0, touchedAtMs: T0 + 20 * MINUTE });
        expect(api.elapsed?.studyMs).toBe(20 * MINUTE);
        expect(loadStopwatchPrefs().plan).toMatchObject({ subject: 'Fizyoloji', kind: 'video', pass: 3 });
        await act(async () => { await api.finish(); });
        expect(readStudySessionsForBackup()[0]).toMatchObject({ subject: 'Fizyoloji', studyMs: 20 * MINUTE });
    });

    it('keeps earlier preference edits made within the same render', async () => {
        const actions = api;
        await act(async () => { await Promise.all([
            actions.updatePrefs({ dailyGoalMinutes: 390 }),
            actions.updatePrefs({ examDate: '2027-03-21' }),
        ]); });
        expect(loadStopwatchPrefs()).toMatchObject({ dailyGoalMinutes: 390, examDate: '2027-03-21' });
    });

    it('reloads a cold running clock and re-arms its reminders on foreground', () => {
        const running = startStopwatch('Patoloji', 1, T0);
        saveRunningStopwatch(running);
        vi.setSystemTime(T0 + 20 * MINUTE);
        act(() => mocks.active?.('active'));
        expect(api.elapsed?.studyMs).toBe(20 * MINUTE);
        expect(mocks.sync).toHaveBeenLastCalledWith(running, loadStopwatchPrefs(), copy);
    });

    it('leaves the visible stopwatch running when a finish cannot commit', async () => {
        await act(async () => { await api.start('Patoloji', 1, 'pass'); });
        vi.setSystemTime(T0 + 20 * MINUTE);
        db.execSync("CREATE TRIGGER reject_clear BEFORE DELETE ON settings BEGIN SELECT RAISE(ABORT, 'disk full'); END;");
        await act(async () => { await expect(api.finish()).rejects.toThrow('disk full'); });
        expect(api.running?.subject).toBe('Patoloji');
        expect(readStudySessionsForBackup()).toEqual([]);
    });
});


it('does not acknowledge a web start until the durable write finishes', async () => {
    let finish!: () => void;
    mocks.flush.mockReturnValueOnce(new Promise<void>((resolve) => { finish = resolve; }));
    let pending!: Promise<unknown>;
    await act(async () => { pending = api.start('Anatomi', 1, 'pass'); });
    expect(api.running).toBeNull();
    await act(async () => { finish(); await pending; });
    expect(api.running?.subject).toBe('Anatomi');
});

it('rolls a failed durable Finish back and retries as one recording', async () => {
    await act(async () => { await api.start('Anatomi', 1, 'pass'); });
    vi.setSystemTime(T0 + 10 * MINUTE);
    mocks.flush.mockRejectedValueOnce(new Error('Quota exceeded'));
    await act(async () => { await expect(api.finish()).rejects.toThrow('Quota exceeded'); });
    expect(api.running?.subject).toBe('Anatomi');
    expect(loadRunningStopwatch()?.subject).toBe('Anatomi');
    expect(readStudySessionsForBackup()).toEqual([]);
    vi.setSystemTime(T0 + 11 * MINUTE);
    await act(async () => { await api.finish(); });
    expect(api.running).toBeNull();
    expect(readStudySessionsForBackup()).toHaveLength(1);
    expect(readStudySessionsForBackup()[0].studyMs).toBe(11 * MINUTE);
});

it('refuses a read-only web tab before starting a stopwatch', async () => {
    mocks.readOnly.mockReturnValue('Read only');
    await act(async () => { await expect(api.start('Anatomi', 1, 'pass')).rejects.toThrow('Read only'); });
    expect(loadRunningStopwatch()).toBeNull();
    expect(api.running).toBeNull();
});
