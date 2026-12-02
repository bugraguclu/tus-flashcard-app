import { stopwatchReminders, type RunningStopwatch, type StopwatchAlert, type StopwatchAlertCopy, type StopwatchPrefs } from './stopwatch';

/** The soonest a reminder is set for: the system drops a notification set for "now". */
export const REMINDER_LEAD_MS = 1000;

/**
 * The reminders still to come, as the notification schedulers set them. One already past is left
 * out, so resyncing a stopwatch never repeats it; one due within the next second (a block resumed
 * with under a second of study left) is moved to a second from now instead of being lost.
 */
export function pendingStopwatchReminders(
    running: RunningStopwatch,
    prefs: Pick<StopwatchPrefs, 'focusMinutes' | 'breakMinutes'>,
    copy: Pick<StopwatchAlertCopy, 'forgottenTitle'>,
    nowMs: number,
): StopwatchAlert[] {
    return stopwatchReminders(running, prefs, copy)
        .filter((alert) => alert.atMs > nowMs)
        .map((alert) => ({ ...alert, atMs: Math.max(alert.atMs, nowMs + REMINDER_LEAD_MS) }));
}
