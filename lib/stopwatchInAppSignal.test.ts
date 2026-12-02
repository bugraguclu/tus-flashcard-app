import { describe, expect, it, vi } from 'vitest';
vi.mock('react-native', () => ({ AppState: { addEventListener: () => ({ remove: () => undefined }) } }));
vi.mock('expo-router', () => ({ useFocusEffect: () => undefined }));
vi.mock('./stopwatchNotifications', () => ({ getStopwatchAlertPermission: vi.fn(), stopwatchAlertsSupported: () => true }));
import { remindersDueBetween, systemShowsReminders } from '../hooks/useStopwatchInAppSignal';
import { pauseStopwatch, startStopwatch, stopwatchReminders } from './stopwatch';
import { stopwatchAlertCopy } from './stopwatchAlertCopy';

const T0 = 1_800_000_000_000;
const MINUTE = 60_000;
const prefs = { focusMinutes: 50, breakMinutes: 10 };

describe('the Kronometre\'s own reminder signal (L9)', () => {
    it('finds the block reminder that fell due between two ticks, and only that one', () => {
        const state = startStopwatch('Anatomi', 1, T0);
        const copy = stopwatchAlertCopy('tr', state);
        expect(remindersDueBetween(state, prefs, copy, T0 + 49 * MINUTE, T0 + 50 * MINUTE).map((alert) => alert.kind)).toEqual(['focus']);
        expect(remindersDueBetween(state, prefs, copy, T0 + 50 * MINUTE, T0 + 51 * MINUTE)).toEqual([]);
    });

    it('leaves the forgotten-stopwatch question to its own dialog', () => {
        const state = pauseStopwatch(startStopwatch('Anatomi', 1, T0), T0);
        const copy = stopwatchAlertCopy('tr', state);
        const due = remindersDueBetween(state, prefs, copy, T0, T0 + 5 * 60 * MINUTE);
        expect(due.map((alert) => alert.kind)).toEqual(['break', 'breakOver', 'breakOver', 'breakOver']);
    });

    it('says the system shows reminders only when they are allowed', () => {
        expect(systemShowsReminders({ state: 'granted', canAskAgain: false })).toBe(true);
        expect(systemShowsReminders({ state: 'limited', canAskAgain: true })).toBe(true);
        expect(systemShowsReminders({ state: 'denied', canAskAgain: false })).toBe(false);
        expect(systemShowsReminders(null)).toBe(false);
    });

    it('schedules the "still running?" reminder when the stopwatch starts to look forgotten', () => {
        const state = startStopwatch('Anatomi', 1, T0);
        const reminders = stopwatchReminders(state, prefs, stopwatchAlertCopy('tr', state));
        expect(reminders.map((alert) => [alert.kind, (alert.atMs - T0) / MINUTE])).toEqual([['focus', 50], ['forgotten', 240]]);
        // Without words for it (an older caller), nothing extra is scheduled.
        expect(stopwatchReminders(state, prefs, {}).map((alert) => alert.kind)).toEqual(['focus']);
    });
});
