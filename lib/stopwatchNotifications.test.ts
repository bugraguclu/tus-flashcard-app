import { beforeEach, expect, it, vi } from 'vitest';
const h = vi.hoisted(() => ({ scheduled: new Map<string, any>(), schedule: vi.fn(), cancel: vi.fn(), permission: vi.fn() }));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('expo-notifications', () => ({
    SchedulableTriggerInputTypes: { DATE: 'date' },
    scheduleNotificationAsync: h.schedule, cancelScheduledNotificationAsync: h.cancel,
}));
vi.mock('./studyNotifications', () => ({ configureStudyNotificationHandler: vi.fn(), getStudyNotificationPermission: h.permission, requestStudyNotificationPermission: vi.fn() }));
import { syncStopwatchAlert, cancelStopwatchAlert } from './stopwatchNotifications';
import { startStopwatch, pauseStopwatch, resumeStopwatch, type StopwatchAlertCopy } from './stopwatch';
const T0 = 1_800_000_000_000;
const MINUTE = 60_000;
const copy: StopwatchAlertCopy = { focusTitle: 'study over', focusBody: 'Anatomi', breakTitle: 'break over', breakBody: 'Anatomi', breakOverTitle: (m) => `over ${m}`, breakOverBody: 'Anatomi' };
const prefs = { alertsEnabled: true, focusMinutes: 50, breakMinutes: 10 };
beforeEach(() => {
    h.scheduled.clear();
    h.schedule.mockReset().mockImplementation(async (entry) => { h.scheduled.set(entry.identifier, entry); });
    h.cancel.mockReset().mockImplementation(async (identifier) => { h.scheduled.delete(identifier); });
    h.permission.mockReset().mockResolvedValue({ state: 'granted' });
});
it('schedules the chosen program length and opens the stopwatch, not the legacy block default', async () => {
    const running = startStopwatch('Anatomi', 1, T0, 'pass', { mode: 'fixed', studyMinutes: [15], breakMinutes: [5] });
    await syncStopwatchAlert(running, prefs, copy, T0);
    expect([...h.scheduled.values()]).toEqual([expect.objectContaining({
        content: expect.objectContaining({ title: 'study over', data: { kind: 'tus-stopwatch-block', route: '/stopwatch' } }),
        trigger: { type: 'date', date: new Date(T0 + 15 * MINUTE) },
    })]);
});
it('re-arms the remaining study time after an early break', async () => {
    const first = startStopwatch('Anatomi', 1, T0, 'pass', { mode: 'sessions', studyMinutes: [30, 45], breakMinutes: [5] });
    const running = resumeStopwatch(pauseStopwatch(first, T0 + 10 * MINUTE), T0 + 15 * MINUTE);
    await syncStopwatchAlert(running, prefs, copy, T0 + 15 * MINUTE);
    expect([...h.scheduled.values()][0].trigger.date).toEqual(new Date(T0 + 35 * MINUTE));
});
it('schedules a break and its one, three and five minute overruns', async () => {
    const running = pauseStopwatch(startStopwatch('Anatomi', 1, T0), T0 + 30 * MINUTE);
    await syncStopwatchAlert(running, prefs, copy, T0 + 30 * MINUTE);
    expect([...h.scheduled.values()].map((value) => value.trigger.date.getTime())).toEqual([40, 41, 43, 45].map((minutes) => T0 + minutes * MINUTE));
});
it('serializes pending reminder work so finishing cannot leave an old alert behind', async () => {
    const running = startStopwatch('Anatomi', 1, T0);
    await Promise.all([syncStopwatchAlert(running, prefs, copy, T0), cancelStopwatchAlert()]);
    expect(h.scheduled.size).toBe(0);
});
it('cancels old alerts while reminders are off or permission is denied', async () => {
    const running = startStopwatch('Anatomi', 1, T0);
    await syncStopwatchAlert(running, prefs, copy, T0);
    await syncStopwatchAlert(running, { ...prefs, alertsEnabled: false }, copy, T0);
    expect(h.scheduled.size).toBe(0);
    h.permission.mockResolvedValue({ state: 'denied' });
    await syncStopwatchAlert(running, prefs, copy, T0);
    expect(h.scheduled.size).toBe(0);
});
