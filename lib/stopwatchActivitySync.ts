import { studyActivities } from '../modules/study-widget';
import type { SupportedLocale } from './i18n';
import type { RunningStopwatch, StopwatchPrefs } from './stopwatch';
import {
    stopwatchActivityContent,
    stopwatchActivitySteps,
    stopwatchPhaseKey,
    stopwatchSessionKey,
} from './stopwatchActivity';

let operations: Promise<void> = Promise.resolve();

/**
 * Make the Live Activity match the stopwatch: none when nothing runs. Calls run one after another,
 * so a pause and a resume in quick succession land in order. Never rejects: the Kronometre works
 * the same without it, in Expo Go, on the web or with Live Activities turned off in iOS Settings.
 */
export function syncStopwatchActivity(
    running: RunningStopwatch | null,
    prefs: Pick<StopwatchPrefs, 'focusMinutes' | 'breakMinutes'>,
    locale: SupportedLocale,
): Promise<void> {
    const activities = studyActivities();
    if (!activities) return Promise.resolve();
    operations = operations.then(async () => {
        const nowMs = Date.now();
        const steps = stopwatchActivitySteps(running, await activities.activityStateAsync(), nowMs);
        for (const step of steps) {
            if (step.kind === 'end') {
                await activities.endActivityAsync(step.id);
                continue;
            }
            if (!running) continue;
            const content = stopwatchActivityContent(running, prefs, locale, nowMs);
            if (step.kind === 'update') await activities.updateActivityAsync(step.id, content);
            else await activities.startActivityAsync(stopwatchSessionKey(running), stopwatchPhaseKey(running), content);
        }
    }).catch((error) => console.warn('[Stopwatch] Live Activity sync failed:', error));
    return operations;
}
